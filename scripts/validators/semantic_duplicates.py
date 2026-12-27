"""Semantic duplicate candidates across one bank. Report only: candidates are never merged."""
from __future__ import annotations
from deduplication.dedup import group_exact, semantic_candidates


def semantic_duplicate_report(records: list[dict]) -> dict:
    reps = [group[0] for group in group_exact(records).values()]
    pairs = semantic_candidates(reps)
    return {
        "records": len(records),
        "exactDuplicateExtras": len(records) - len(reps),
        "semanticCandidatePairs": len(pairs),
    }
