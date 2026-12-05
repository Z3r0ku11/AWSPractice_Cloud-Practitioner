"""Reproducible deployable-content check of app/dist.

Verifies that the built site contains only authorized data and no private material:
- dist/data holds exactly the authorized banks plus catalog-counts.json;
- every published question is authorized, from an authorized source, and matches question-bank bank.json;
- no quarantined questionId, no undocumented source reference;
- no PMI documents, PDFs, keys, .env, private-docs or quarantine paths;
- no credentials (secret_scan rules) in any text file.

Prints counts only. Usage: python scripts/validators/check_dist.py   (exit 0 clean, 1 with problems)
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from validators import secret_scan  # noqa: E402

REPO_ROOT = Path(__file__).resolve().parents[2]
DIST = REPO_ROOT / "app" / "dist"
BANK_DIR = REPO_ROOT / "question-bank" / "aws"
QUARANTINE_ROOT = Path(r"C:\AWSPractice\quarantine")
CERTS = ("clf-c02", "aif-c01", "saa-c03")
ALLOWED_DATA = {f"{c}.json" for c in CERTS} | {"catalog-counts.json"}
AUTHORIZED_SOURCES = {"cloudcertprep", "aws-ccp-trainer"}
FORBIDDEN_SUFFIXES = (".pdf", ".pem", ".key", ".p12", ".pfx", ".env", ".docx", ".xlsx", ".zip")
FORBIDDEN_PARTS = {"quarantine", "private-docs", ".git"}


def check(dist: Path, bank_dir: Path, quarantine_root: Path) -> tuple[list[str], dict[str, int]]:
    problems: list[str] = []
    stats = {"files": 0, "questions": 0, "quarantinedIds": 0}
    files = [p for p in dist.rglob("*") if p.is_file()] if dist.exists() else []
    stats["files"] = len(files)
    if not files:
        return ["dist is missing or empty; run the build first"], stats

    for f in files:
        rel = f.relative_to(dist)
        low = rel.as_posix().lower()
        parts = [p.lower() for p in rel.parts]
        if (
            low.endswith(FORBIDDEN_SUFFIXES)
            or any(p in FORBIDDEN_PARTS or p.startswith((".env", "pmi", "eco")) for p in parts)
            or "quarantine" in low
            or "private-docs" in low
        ):
            problems.append(f"forbidden file or path: {rel.as_posix()}")
        if rel.parts[0] == "data" and (len(rel.parts) != 2 or rel.name not in ALLOWED_DATA):
            problems.append(f"unexpected data file: {rel.as_posix()}")
        for line, rule in secret_scan.scan_file(f):
            problems.append(f"credential pattern {rule} at {rel.as_posix()}:{line}")
    present = {f.name for f in files if f.relative_to(dist).parts[0] == "data"}
    for missing in sorted(ALLOWED_DATA - present):
        problems.append(f"missing data file: {missing}")

    quarantined: dict[str, str] = {}
    for cert in CERTS:
        qfile = quarantine_root / cert / "quarantine.json"
        if not qfile.exists():
            problems.append(f"quarantine file missing for {cert}")
            continue
        for entry in json.loads(qfile.read_text(encoding="utf-8")):
            quarantined[entry["record"]["questionId"]] = cert
    stats["quarantinedIds"] = len(quarantined)

    for cert in CERTS:
        pub = dist / "data" / f"{cert}.json"
        src = bank_dir / cert / "bank.json"
        if not pub.exists() or not src.exists():
            continue
        text = pub.read_text(encoding="utf-8")
        compact = text.replace(" ", "")
        for source in ("awsPractice", "original"):
            if f'"source":"{source}"' in compact:
                problems.append(f"{cert}: undocumented source {source} in dist")
        questions = json.loads(text)["questions"]
        stats["questions"] += len(questions)
        authorized_ids = {q["questionId"] for q in json.loads(src.read_text(encoding="utf-8"))["questions"]}
        ids = [q["questionId"] for q in questions]
        if len(ids) != len(set(ids)):
            problems.append(f"{cert}: duplicate questionId in dist")
        if set(ids) != authorized_ids:
            problems.append(
                f"{cert}: dist ids differ from bank.json "
                f"(extra {len(set(ids) - authorized_ids)}, missing {len(authorized_ids - set(ids))})"
            )
        for q in questions:
            if q["questionId"] in quarantined:
                problems.append(f"{cert}: quarantined questionId {q['questionId']} in dist")
            if q.get("publicationStatus") != "authorized":
                problems.append(f"{cert}: {q['questionId']} not authorized")
            for ref in q.get("sourceReferences", []):
                if ref.get("source") not in AUTHORIZED_SOURCES:
                    problems.append(f"{cert}: {q['questionId']} unauthorized source {ref.get('source')}")
    # quarantined ids must not appear anywhere in dist, not only in data files
    blob = "\n".join(f.read_text(encoding="utf-8", errors="ignore") for f in files if f.suffix in {".js", ".json", ".html", ".css"})
    leaked = sum(1 for qid in quarantined if f'"{qid}"' in blob)
    if leaked:
        problems.append(f"{leaked} quarantined questionId(s) found in dist content")
    return problems, stats


def main() -> int:
    problems, stats = check(DIST, BANK_DIR, QUARANTINE_ROOT)
    print(f"check_dist: {stats['files']} files, {stats['questions']} published questions, "
          f"{stats['quarantinedIds']} quarantined ids checked")
    for p in problems:
        print(f"PROBLEM {p}")
    print(f"check_dist: {len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
