"""Contradiction detection: same question, different correct answer texts. Never merged."""
from __future__ import annotations

import re

from deduplication.dedup import answer_texts, group_exact, question_norm, semantic_candidates

# A semantic pair is a contradiction candidate only when both the question and the options are
# almost identical, to avoid flagging template questions that merely share most of their words.
SEMANTIC_QUESTION_JACCARD = 0.9
SEMANTIC_OPTION_JACCARD = 0.8
_NEGATION = re.compile(r"\b(not|except|least|never|incorrect|false)\b")


def exact_contradiction_keys(records: list[dict]) -> set[str]:
    """Exact keys whose records disagree on the correct answer texts."""
    keys = set()
    for key, group in group_exact(records).items():
        if len({answer_texts(r) for r in group}) > 1:
            keys.add(key)
    return keys


def _has_negation(record: dict) -> bool:
    return bool(_NEGATION.search(question_norm(record)))


def is_semantic_contradiction(a: dict, b: dict, q_jaccard: float, o_jaccard: float) -> bool:
    if q_jaccard < SEMANTIC_QUESTION_JACCARD or o_jaccard < SEMANTIC_OPTION_JACCARD:
        return False
    if _has_negation(a) != _has_negation(b):
        return False
    return answer_texts(a) != answer_texts(b)


def contradiction_report(records: list[dict]) -> dict:
    """Counts of exact and semantic contradictions. Contradictory records are never merged."""

    exact = exact_contradiction_keys(records)
    reps = [group[0] for group in group_exact(records).values()]
    semantic = 0
    for i, j, qj, oj in semantic_candidates(reps):
        if is_semantic_contradiction(reps[i], reps[j], qj, oj):
            semantic += 1
    return {"exactContradictionKeys": len(exact), "semanticContradictionPairs": semantic}
