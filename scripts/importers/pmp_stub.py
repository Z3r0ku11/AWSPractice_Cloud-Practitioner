"""PMP 2026 stub: no question import in Sprint 01.

Provides the ECO skeleton (ids only, titles/enablers NOT copied) and a read-only
metadata probe of the candidate repositories. The ECO/PMBOK documents are not
available locally, so enabler counts and task titles stay unverified.
"""
from __future__ import annotations

import json
import urllib.error
import urllib.request

CERT = "pmp-2026"

# Domain weights and task counts come from the product brief and are NOT verified against the ECO.
_DOMAINS = (
    ("people", "People", 33, 8),
    ("process", "Process", 41, 10),
    ("business-environment", "Business Environment", 26, 8),
)

CANDIDATES = (
    "Sviless/pmp-2026-study-hub",
    "Aristote-code/pmp-2026-practice-simulator",
    "Certilum/free-certification-practice-questions",
)


def import_pmp() -> list[dict]:
    """No PMP records are imported in Sprint 01."""
    return []


def build_skeleton() -> dict:
    domains = []
    for domain_id, name, weight, tasks in _DOMAINS:
        domains.append(
            {
                "domainId": domain_id,
                "name": name,
                "weightPercent": weight,
                "taskCount": tasks,
                "tasks": [
                    {"taskId": f"{domain_id}-t{n:02d}", "title": None, "enablerIds": [], "enablersVerified": False}
                    for n in range(1, tasks + 1)
                ],
            }
        )
    return {
        "certificationId": CERT,
        "ecoVersion": None,
        "source": "Weights and task counts from the product brief; not verified against the ECO (document not available locally).",
        "enablersVerified": False,
        "totalTasks": sum(d["taskCount"] for d in domains),
        "domains": domains,
    }


def probe_candidates(timeout: float = 10.0) -> dict:
    """Read-only HTTPS GET of repository metadata. Returns counts/metadata only, never question text."""
    results = []
    reachable = 0
    for full_name in CANDIDATES:
        url = f"https://api.github.com/repos/{full_name}"
        req = urllib.request.Request(url, headers={"User-Agent": "cph-probe", "Accept": "application/vnd.github+json"})
        entry: dict = {"repository": full_name}
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:  # noqa: S310 (fixed https URL)
                meta = json.loads(resp.read().decode("utf-8"))
            lic = meta.get("license") or {}
            entry.update(
                {
                    "reachable": True,
                    "licenseSpdx": lic.get("spdx_id"),
                    "pushedAt": meta.get("pushed_at"),
                    "archived": meta.get("archived"),
                    "defaultBranch": meta.get("default_branch"),
                }
            )
            reachable += 1
        except (urllib.error.URLError, TimeoutError, OSError, ValueError) as exc:
            entry.update({"reachable": False, "error": type(exc).__name__})
        results.append(entry)
    return {"probed": len(results), "reachable": reachable, "imported": 0, "candidates": results}
