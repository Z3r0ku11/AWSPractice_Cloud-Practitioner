"""Domain and competency (task) coverage. Counts only; no question text."""
from __future__ import annotations
from collections import Counter


def domain_coverage(records: list[dict], expected_domains: list[str] | None = None) -> dict:
    """Per-domain counts. Records without a domain are counted under unassignedDomain (never invented)."""
    counts = Counter(r.get("domainId") for r in records)
    unassigned = counts.pop(None, 0)
    missing = sorted(set(expected_domains or []) - set(counts))
    return {
        "total": len(records),
        "byDomain": dict(sorted(counts.items())),
        "unassignedDomain": unassigned,
        "missingDomains": missing if expected_domains is not None else None,
    }


def competency_coverage(records: list[dict], expected_tasks: list[str] | None = None) -> dict:
    """Per-task counts. taskId null means no competency mapping is documented."""
    counts = Counter(r.get("taskId") for r in records)
    unassigned = counts.pop(None, 0)
    missing = sorted(set(expected_tasks or []) - set(counts))
    return {
        "total": len(records),
        "byTask": dict(sorted(counts.items())),
        "unassignedTask": unassigned,
        "missingTasks": missing if expected_tasks is not None else None,
    }
