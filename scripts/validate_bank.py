"""Validate every authorized bank (and its public copy) against the question schema.

Usage: python scripts/validate_bank.py   (exit 0 when all banks are valid)
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from importers.common import REPO_ROOT  # noqa: E402
from validators.answer_distribution import distribution_problems, length_bias  # noqa: E402
from validators.contradictions import contradiction_report, exact_contradiction_keys  # noqa: E402
from validators.coverage import competency_coverage, domain_coverage  # noqa: E402
from validators.manifest import build_manifest  # noqa: E402
from validators.matrix_coverage import matrix_problems  # noqa: E402
from validators.publication import ai_review_gap  # noqa: E402
from validators.semantic_duplicates import semantic_duplicate_report  # noqa: E402
from validators.source_quality import source_quality  # noqa: E402
from validators.validate_schema import schema_errors  # noqa: E402

AWS_BANKS = REPO_ROOT / "question-bank" / "aws"
PMP_DIR = REPO_ROOT / "question-bank" / "pmi" / "pmp-2026"
PUBLIC_DIR = REPO_ROOT / "app" / "public" / "data"
REPORTS_DIR = REPO_ROOT / "question-bank" / "reports"
UNDOCUMENTED_SOURCES = ("awsPractice", "original")


def check_bank(path: Path) -> list[str]:
    problems: list[str] = []
    bank = json.loads(path.read_text(encoding="utf-8"))
    questions = bank.get("questions")
    if not isinstance(questions, list):
        return [f"{path}: 'questions' is not a list"]
    if bank.get("count") != len(questions):
        problems.append(f"{path}: count {bank.get('count')} != {len(questions)}")
    seen: set[str] = set()
    for q in questions:
        qid = q.get("questionId", "?")
        errs = schema_errors(q)
        if errs:
            problems.append(f"{path}: {qid}: schema {errs[:3]}")
        if qid in seen:
            problems.append(f"{path}: duplicate questionId {qid}")
        seen.add(qid)
        if q.get("publicationStatus") != "authorized":
            problems.append(f"{path}: {qid}: publicationStatus is not authorized")
        if q.get("validationStatus", {}).get("structural") != "valid":
            problems.append(f"{path}: {qid}: structural status is not valid")
        if q.get("certificationId") != bank.get("certificationId"):
            problems.append(f"{path}: {qid}: certificationId mismatch")
        for ref in q.get("sourceReferences", []):
            if ref.get("source") in UNDOCUMENTED_SOURCES and not ref.get("documentedSource"):
                problems.append(f"{path}: {qid}: undocumented {ref.get('source')} reference in authorized bank")
        if (q.get("origin") or {}).get("type") == "ai-generated":
            gap = ai_review_gap(q)
            if gap:
                problems.append(f"{path}: {qid}: AI-origin record authorized without review ({gap})")
    if exact_contradiction_keys(questions):
        problems.append(f"{path}: authorized bank contains contradictory exact duplicates")
    return problems


def write_reports(path: Path, questions: list[dict]) -> None:
    """Counts-only quality report plus a manifest of ids and sha256 per bank."""
    cert = path.parent.name
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    report = {
        "certificationId": cert,
        "domainCoverage": domain_coverage(questions),
        "competencyCoverage": competency_coverage(questions),
        "contradictions": contradiction_report(questions),
        "semanticDuplicates": semantic_duplicate_report(questions),
        "sourceQuality": source_quality(questions),
    }
    (REPORTS_DIR / f"bank-quality-{cert}.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    (REPORTS_DIR / f"manifest-{cert}.json").write_text(json.dumps(build_manifest(cert, questions), indent=2) + "\n", encoding="utf-8")


def main() -> int:
    write = "--report" in sys.argv[1:]
    banks = sorted(AWS_BANKS.glob("*/bank.json"))
    if (PMP_DIR / "bank.json").exists():
        banks.append(PMP_DIR / "bank.json")
    if not banks:
        print("no bank.json found; run scripts/build_bank.py")
        return 1
    problems: list[str] = []
    for path in banks:
        found = check_bank(path)
        questions = json.loads(path.read_text(encoding="utf-8"))["questions"]
        n = len(questions)
        if write:
            write_reports(path, questions)
        cert = path.parent.name
        if cert == "pmp-2026":
            found.extend(f"{path}: {p}" for p in distribution_problems(questions))
        else:
            dist = distribution_problems(questions)
            share = length_bias(questions)["share"]
            print(f"{cert}: distribution report-only: {len(dist)} findings, correct-longest share {share}")
        print(f"{cert}: {n} records, {len(found)} problems")
        problems.extend(found)
    for path in sorted(PUBLIC_DIR.glob("*-c0*.json")) + sorted(PUBLIC_DIR.glob("pmp-2026.json")):
        found = check_bank(path)
        print(f"public/{path.name}: {len(found)} problems")
        problems.extend(found)
    matrix_path = PMP_DIR / "traceability-matrix.json"
    if matrix_path.exists():
        matrix = json.loads(matrix_path.read_text(encoding="utf-8"))
        records = json.loads((PMP_DIR / "bank.json").read_text(encoding="utf-8"))["questions"]
        found = matrix_problems(matrix, records)
        counts = matrix["counts"]
        print(f"pmp traceability matrix: {counts['tasks']} tasks, {counts['enablers']} enablers, {len(found)} problems")
        problems.extend(found)
    for p in problems[:20]:
        print("PROBLEM", p)
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(main())
