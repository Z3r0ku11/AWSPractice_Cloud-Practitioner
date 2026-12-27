"""Build question-bank/pmi/pmp-2026/traceability-matrix.json from the ECO skeleton, the hand-authored mapping and the bank.

Inputs:  eco-skeleton.json (ECO structure, counted from PMI's public document), matrix-mapping.json (enabler >
         competency > concept > PMBOK 8 section), bank.json (authorized PMP records).
Outputs: traceability-matrix.json and question-bank/reports/pmp-matrix-coverage.json (counts only).
Usage:   python scripts/build_pmp_matrix.py   (run after scripts/build_bank.py)
"""
from __future__ import annotations
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from importers.common import REPO_ROOT  # noqa: E402
from validators.matrix_coverage import coverage_report, matrix_problems, reference_problems, structure_problems  # noqa: E402

PMP_DIR = REPO_ROOT / "question-bank" / "pmi" / "pmp-2026"
REPORTS_DIR = REPO_ROOT / "question-bank" / "reports"


def build_matrix(skeleton: dict, mapping: dict, records: list[dict]) -> dict:
    by_enabler: dict[str, list[str]] = {}
    for r in sorted(records, key=lambda x: x["questionId"]):
        for eid in r.get("enablerIds", []):
            by_enabler.setdefault(eid, []).append(r["questionId"])
    domains = []
    for d in skeleton["domains"]:
        tasks = []
        for t in d["tasks"]:
            enablers = []
            for e in t["enablers"]:
                link = mapping["enablerMap"][e["enablerId"]]
                enablers.append({
                    "enablerId": e["enablerId"], "ecoOrder": e["ecoOrder"], "summaryEs": e["summaryEs"],
                    "competencyId": link["competencyId"], "conceptIds": link["conceptIds"],
                    "questionIds": by_enabler.get(e["enablerId"], []),
                })
            tasks.append({"taskId": t["taskId"], "ecoTaskNumber": t["ecoTaskNumber"], "titleEs": t["titleEs"], "enablers": enablers,
                          "enablerCount": len(enablers)})
        domains.append({"domainId": d["domainId"], "name": d["name"], "weightPercent": d["weightPercent"],
                        "taskCount": len(tasks), "tasks": tasks})
    return {
        "certificationId": skeleton["certificationId"],
        "chain": "ECO > domain > task > enabler > competency > PMBOK 8 reference > concept > question > explanation",
        "ecoVersion": skeleton["ecoVersion"],
        "ecoSource": skeleton["ecoSource"],
        "enablersVerified": skeleton["enablersVerified"],
        "pmbokEdition": "PMBOK Guide, Eighth Edition (2025)",
        "reviewNote": mapping["note"],
        "distinction": "ECO domains (People, Process, Business Environment) are not the PMBOK performance domains (Governance, Scope, Schedule, Finance, Stakeholders, Resources, Risk).",
        "counts": {
            "domains": len(domains), "tasks": sum(len(d["tasks"]) for d in domains),
            "enablers": sum(t["enablerCount"] for d in domains for t in d["tasks"]),
            "competencies": len(mapping["competencies"]), "concepts": len(mapping["concepts"]),
            "pmbokReferences": len(mapping["pmbokReferences"]), "questions": len(records),
        },
        "pmbokReferences": mapping["pmbokReferences"],
        "competencies": mapping["competencies"],
        "concepts": mapping["concepts"],
        "domains": domains,
    }


def load_inputs() -> tuple[dict, dict, list[dict]]:
    skeleton = json.loads((PMP_DIR / "eco-skeleton.json").read_text(encoding="utf-8"))
    mapping = json.loads((PMP_DIR / "matrix-mapping.json").read_text(encoding="utf-8"))
    bank = json.loads((PMP_DIR / "bank.json").read_text(encoding="utf-8"))
    return skeleton, mapping, bank["questions"]


def main() -> int:
    skeleton, mapping, records = load_inputs()
    problems = structure_problems(skeleton) + reference_problems(mapping["pmbokReferences"], mapping["concepts"])
    matrix = build_matrix(skeleton, mapping, records)
    problems += matrix_problems(matrix, records)
    (PMP_DIR / "traceability-matrix.json").write_text(json.dumps(matrix, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    report = coverage_report(matrix, records)
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    (REPORTS_DIR / "pmp-matrix-coverage.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(f"matrix: {matrix['counts']['tasks']} tasks, {matrix['counts']['enablers']} enablers, {report['authorizedQuestions']} questions, "
          f"{report['enablers']['withQuestions']} enablers covered, {len(problems)} problems")
    for p in problems[:20]:
        print("PROBLEM", p)
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(main())
