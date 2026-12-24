"""Answer-position and option-length distribution checks (counts only, no question text).

Two test-wise giveaways are measured on authorized records:
  position  share of single-answer items whose correct option is A, B, C ... (should be roughly uniform)
  length    share of items whose correct option is strictly the longest one (multi-select items compare the mean
            length of the correct options with the mean length of the distractors)
"""
from __future__ import annotations

from collections import Counter

LETTER_MIN = 0.20
LETTER_MAX = 0.30
DOMAIN_LETTER_MIN = 0.15
DOMAIN_LETTER_MAX = 0.35
DOMAIN_MIN_SINGLES = 40
LONGEST_CORRECT_MAX = 0.40


def _singles(questions: list[dict]) -> list[dict]:
    return [q for q in questions if q.get("questionType") == "single" and len(q.get("correctAnswers", [])) == 1]


def _letter_counts(questions: list[dict]) -> dict[str, int]:
    counts = Counter(q["correctAnswers"][0] for q in _singles(questions))
    return dict(sorted(counts.items()))


def position_report(questions: list[dict]) -> dict:
    """Counts of the correct letter for single-answer items: overall and per domain."""
    by_domain: dict[str, list[dict]] = {}
    for q in questions:
        by_domain.setdefault(q.get("domainId") or "unassigned", []).append(q)
    return {
        "singles": len(_singles(questions)),
        "multiple": sum(1 for q in questions if q.get("questionType") == "multiple"),
        "letters": _letter_counts(questions),
        "byDomain": {d: {"singles": len(_singles(qs)), "letters": _letter_counts(qs)} for d, qs in sorted(by_domain.items())},
    }


def _correct_is_longest(q: dict) -> bool | None:
    correct = set(q.get("correctAnswers", []))
    right = [len(o["text"]) for o in q.get("options", []) if o["id"] in correct]
    wrong = [len(o["text"]) for o in q.get("options", []) if o["id"] not in correct]
    if not right or not wrong:
        return None
    if len(right) == 1:
        return right[0] > max(wrong)
    return sum(right) / len(right) > sum(wrong) / len(wrong)


def length_bias(questions: list[dict]) -> dict:
    """Share of items where the correct option(s) are the longest (the giveaway)."""
    flags = [f for f in (_correct_is_longest(q) for q in questions) if f is not None]
    longest = sum(1 for f in flags if f)
    return {"items": len(flags), "correctLongest": longest, "share": round(longest / len(flags), 4) if flags else None}


def distribution_report(questions: list[dict]) -> dict:
    return {"position": position_report(questions), "length": length_bias(questions)}


def distribution_problems(questions: list[dict]) -> list[str]:
    """Threshold violations for one bank; empty list when the distribution is acceptable."""
    problems: list[str] = []
    report = position_report(questions)
    singles = report["singles"]
    if singles:
        letters = sorted({q["correctAnswers"][0] for q in _singles(questions)} | {"A", "B", "C", "D"})
        for letter in letters:
            share = report["letters"].get(letter, 0) / singles
            if not LETTER_MIN <= share <= LETTER_MAX:
                problems.append(f"correct letter {letter} is {share:.1%} of {singles} single-answer items (allowed {LETTER_MIN:.0%}-{LETTER_MAX:.0%})")
    for domain, info in report["byDomain"].items():
        n = info["singles"]
        if n < DOMAIN_MIN_SINGLES:
            continue
        for letter in ("A", "B", "C", "D"):
            share = info["letters"].get(letter, 0) / n
            if not DOMAIN_LETTER_MIN <= share <= DOMAIN_LETTER_MAX:
                problems.append(f"domain {domain}: correct letter {letter} is {share:.1%} of {n} single-answer items "
                                f"(allowed {DOMAIN_LETTER_MIN:.0%}-{DOMAIN_LETTER_MAX:.0%})")
    bias = length_bias(questions)
    if bias["share"] is not None and bias["share"] > LONGEST_CORRECT_MAX:
        problems.append(f"correct option is the longest in {bias['correctLongest']}/{bias['items']} items "
                        f"({bias['share']:.1%}, allowed <= {LONGEST_CORRECT_MAX:.0%})")
    return problems
