"""Exact deduplication (merge) and semantic duplicate candidates (report only)."""
from __future__ import annotations

import hashlib
import math
from collections import Counter, defaultdict

from importers.common import norm_key, strip_choose_clause

# Candidate semantic duplicate: token-set Jaccard on the question text plus option overlap.
QUESTION_JACCARD = 0.8
OPTION_JACCARD = 0.5

# When several sources hold the same question, the richest metadata source is the primary.
SOURCE_PRIORITY = ("cloudcertprep", "aws-ccp-trainer", "original", "awsPractice")


def question_norm(record: dict) -> str:
    return norm_key(strip_choose_clause(record["question"]))


def option_norms(record: dict) -> list[str]:
    return [norm_key(o["text"]) for o in record["options"]]


def exact_key(record: dict) -> str:
    """SHA-256 of the normalized question text plus the sorted normalized option texts."""
    payload = question_norm(record) + "\x1e" + "\x1f".join(sorted(option_norms(record)))
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def answer_texts(record: dict) -> frozenset[str]:
    by_id = {o["id"]: norm_key(o["text"]) for o in record["options"]}
    return frozenset(by_id.get(a, f"?{a}") for a in record["correctAnswers"])


def group_exact(records: list[dict]) -> dict[str, list[dict]]:
    groups: dict[str, list[dict]] = defaultdict(list)
    for rec in records:
        groups[exact_key(rec)].append(rec)
    return groups


def priority(record: dict) -> int:
    src = record["sourceReferences"][0]["source"]
    return SOURCE_PRIORITY.index(src) if src in SOURCE_PRIORITY else len(SOURCE_PRIORITY)


def merge_group(records: list[dict]) -> dict:
    """Merge exact duplicates into one record that keeps ALL sourceReferences. Inputs are not mutated."""
    ordered = sorted(records, key=priority)  # stable: input order breaks ties
    primary = {**ordered[0]}
    refs: list[dict] = []
    for rec in ordered:
        for ref in rec["sourceReferences"]:
            if ref not in refs:
                refs.append(ref)
    primary["sourceReferences"] = refs
    return primary


def _tokens(record: dict) -> frozenset[str]:
    return frozenset(question_norm(record).split())


def _jaccard(a: frozenset, b: frozenset) -> float:
    if not a and not b:
        return 1.0
    return len(a & b) / len(a | b)


def semantic_candidates(
    records: list[dict], q_threshold: float = QUESTION_JACCARD, o_threshold: float = OPTION_JACCARD
) -> list[tuple[int, int, float, float]]:
    """Candidate pairs (i, j, questionJaccard, optionJaccard) with i < j, using prefix filtering.

    Pairs are reported only and are never merged. Callers pass one record per exact key.
    """
    toks = [_tokens(r) for r in records]
    opts = [frozenset(option_norms(r)) for r in records]
    freq = Counter(t for ts in toks for t in ts)
    ordered = [sorted(ts, key=lambda t: (freq[t], t)) for ts in toks]
    index: dict[str, list[int]] = defaultdict(list)
    pairs: list[tuple[int, int, float, float]] = []
    for i, seq in enumerate(ordered):
        n = len(seq)
        if not n:
            continue
        prefix = n - math.ceil(q_threshold * n) + 1
        cands: set[int] = set()
        for t in seq[:prefix]:
            cands.update(index[t])
        for j in cands:
            m = len(toks[j])
            if min(n, m) / max(n, m) < q_threshold:
                continue
            qj = _jaccard(toks[i], toks[j])
            if qj < q_threshold:
                continue
            oj = _jaccard(opts[i], opts[j])
            if oj < o_threshold:
                continue
            a, b = (j, i) if j < i else (i, j)
            pairs.append((a, b, round(qj, 4), round(oj, 4)))
        for t in seq[:prefix]:
            index[t].append(i)
    pairs.sort()
    return pairs
