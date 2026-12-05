"""Validate every authorized bank (and its public copy) against the question schema.

Usage: python scripts/validate_bank.py   (exit 0 when all banks are valid)
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from importers.common import REPO_ROOT  # noqa: E402
from validators.validate_schema import schema_errors  # noqa: E402

AWS_BANKS = REPO_ROOT / "question-bank" / "aws"
PUBLIC_DIR = REPO_ROOT / "app" / "public" / "data"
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
    return problems


def main() -> int:
    banks = sorted(AWS_BANKS.glob("*/bank.json"))
    if not banks:
        print("no bank.json found; run scripts/build_bank.py")
        return 1
    problems: list[str] = []
    for path in banks:
        found = check_bank(path)
        n = len(json.loads(path.read_text(encoding="utf-8"))["questions"])
        print(f"{path.parent.name}: {n} records, {len(found)} problems")
        problems.extend(found)
    for path in sorted(PUBLIC_DIR.glob("*-c0*.json")):
        found = check_bank(path)
        print(f"public/{path.name}: {len(found)} problems")
        problems.extend(found)
    for p in problems[:20]:
        print("PROBLEM", p)
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(main())
