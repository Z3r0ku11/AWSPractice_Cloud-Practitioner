"""Write question-bank/reports/governance.json from the lifecycle manifest and the source registry. Counts only.
Usage: python scripts/build_governance_report.py
"""
from __future__ import annotations

import json
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from validators import lifecycle, source_registry  # noqa: E402

REPORT_PATH = lifecycle.REPO_ROOT / "question-bank" / "reports" / "governance.json"


def build_report(entries: list[dict], sources: list[dict]) -> dict:
    per_state = {s: {"banks": 0, "questions": 0} for s in lifecycle.STATES}
    for e in entries:
        per_state[e["lifecycle"]]["banks"] += 1
        per_state[e["lifecycle"]]["questions"] += e["questionCount"]
    legacy = [e for e in entries if e["lifecycle"] == "INACTIVE"]
    source_status = Counter(source_registry.gate(s) for s in sources)
    return {
        "lifecycle": per_state,
        # The four deactivated original banks (CLF-C02, AIF-C01, SAA-C03, PMP 2026). The archived es-419 catalog holds
        # machine translations of PMP originals and is counted separately, never added to this total.
        "legacyOriginalQuestionsDeactivated": sum(e["questionCount"] for e in legacy),
        "legacyOriginalBanks": {e["certificationId"]: e["questionCount"] for e in legacy},
        "archivedTranslatedCatalogEntries": sum(e["questionCount"] for e in entries if e["lifecycle"] == "ARCHIVED"),
        "activeQuestions": per_state["ACTIVE"]["questions"],
        "sources": {s: source_status.get(s, 0) for s in source_registry.STATUSES},
        "sourcesByCertification": dict(sorted(Counter(s["certificationId"] for s in sources).items())),
        "certificationsWithoutSources": sorted({e["certificationId"] for e in entries} - {s["certificationId"] for s in sources}),
    }


def main() -> int:
    report = build_report(lifecycle.load_lifecycle(), source_registry.load_registry())
    REPORT_PATH.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(f"governance report written: {report['legacyOriginalQuestionsDeactivated']} legacy questions deactivated, "
          f"{report['activeQuestions']} active")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
