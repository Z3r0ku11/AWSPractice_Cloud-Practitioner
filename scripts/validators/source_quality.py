"""Per-source quality report. Counts only; no question text."""
from __future__ import annotations
from collections import Counter, defaultdict


def source_quality(records: list[dict]) -> dict:
    out: dict[str, Counter] = defaultdict(Counter)
    for r in records:
        c = out[r["sourceReferences"][0]["source"]]
        c["total"] += 1
        c[f"structural:{r['validationStatus']['structural']}"] += 1
        c[f"technical:{r['validationStatus']['technical']}"] += 1
        c[f"publication:{r['publicationStatus']}"] += 1
        if not r.get("explanation"):
            c["withoutExplanation"] += 1
        if r.get("domainId") is None:
            c["withoutDomain"] += 1
        if r.get("taskId") is None:
            c["withoutTask"] += 1
        if (r.get("origin") or {}).get("type") == "ai-generated":
            c["aiGenerated"] += 1
    return {src: dict(sorted(c.items())) for src, c in sorted(out.items())}
