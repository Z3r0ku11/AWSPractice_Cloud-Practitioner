"""Reproducible deployable-content check of app/dist.

Verifies that the built site contains only authorized data and no private material:
- dist/data holds catalog-counts.json plus exactly the ACTIVE banks of question-bank/governance/lifecycle.json;
- no INACTIVE, ARCHIVED or QUARANTINE bank file, no legacy file name and no es-419 catalog in dist/data;
- every published question is authorized, from an authorized source, matches its bank.json and is not a legacy question;
- no quarantined questionId, no undocumented source reference;
- no PMI documents, PDFs, keys, .env, private-docs or quarantine paths;
- no credentials (secret_scan rules) in any text file.

Prints counts only. Usage: python scripts/validators/check_dist.py   (exit 0 clean, 1 with problems)
"""
from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from validators import lifecycle, secret_scan, source_registry  # noqa: E402

REPO_ROOT = Path(__file__).resolve().parents[2]
DIST = REPO_ROOT / "app" / "dist"
QUARANTINE_ROOT = Path(r"C:\AWSPractice\quarantine")
COUNTS_FILE = "catalog-counts.json"
# Legacy sources whose records the publication rules can authorize. Spanish-first sources are added from the
# registry only when it marks them authorized.
LEGACY_AUTHORIZED_SOURCES = {"cloudcertprep", "aws-ccp-trainer", "ai-original"}
FORBIDDEN_SUFFIXES = (".pdf", ".pem", ".key", ".p12", ".pfx", ".env", ".docx", ".xlsx", ".zip")
FORBIDDEN_PARTS = {"quarantine", "private-docs", ".git"}


MANIFEST_NAME = "manifest.json"
MANIFEST_EXCLUDED = {MANIFEST_NAME, "version.json"}  # version.json is stamped with the commit SHA after the check


def _digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def build_manifest(dist: Path) -> dict[str, str]:
    """SHA-256 of every file in dist (posix relative path -> hex digest), excluding the manifest itself."""
    return {
        p.relative_to(dist).as_posix(): _digest(p)
        for p in sorted(dist.rglob("*"))
        if p.is_file() and p.relative_to(dist).as_posix() not in MANIFEST_EXCLUDED
    }


def write_manifest(dist: Path) -> int:
    manifest = build_manifest(dist)
    (dist / MANIFEST_NAME).write_text(json.dumps({"algorithm": "sha256", "files": manifest}, indent=1) + "\n", encoding="utf-8")
    return len(manifest)


def verify_manifest(dist: Path) -> list[str]:
    """Problems when dist differs from its manifest (changed, missing or extra files)."""
    mfile = dist / MANIFEST_NAME
    if not mfile.exists():
        return [f"{MANIFEST_NAME} is missing from dist"]
    expected = json.loads(mfile.read_text(encoding="utf-8")).get("files", {})
    actual = build_manifest(dist)
    problems = [f"manifest: hash mismatch {n}" for n in sorted(expected) if n in actual and actual[n] != expected[n]]
    problems += [f"manifest: missing file {n}" for n in sorted(set(expected) - set(actual))]
    problems += [f"manifest: file not in manifest {n}" for n in sorted(set(actual) - set(expected))]
    return problems


def check(
    dist: Path,
    repo_root: Path,
    quarantine_root: Path,
    require_quarantine: bool = True,
    entries: list[dict] | None = None,
    sources: list[dict] | None = None,
) -> tuple[list[str], dict[str, int]]:
    """`entries` (lifecycle banks) and `sources` (registry) default to the repository manifests."""
    entries = lifecycle.load_lifecycle() if entries is None else entries
    sources = source_registry.load_registry() if sources is None else sources
    active = lifecycle.active_banks(entries)
    allowed_sources = LEGACY_AUTHORIZED_SOURCES | source_registry.authorized_sources(sources)
    required_data = {COUNTS_FILE} | {f"{e['bankId']}.json" for e in active}
    inactive_files = {f"{e['bankId']}.json": e["lifecycle"] for e in entries if e["lifecycle"] != "ACTIVE"}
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
        if rel.parts[0] == "data":
            if len(rel.parts) >= 3 and rel.parts[1] == "i18n":
                problems.append(f"es-419 or translated catalog in dist: {rel.as_posix()}")
            elif len(rel.parts) == 2 and rel.name in inactive_files:
                problems.append(f"{inactive_files[rel.name]} bank in dist: {rel.as_posix()}")
            elif len(rel.parts) != 2 or rel.name not in required_data:
                problems.append(f"unexpected data file: {rel.as_posix()}")
        for line, rule in secret_scan.scan_file(f):
            problems.append(f"credential pattern {rule} at {rel.as_posix()}:{line}")
    present = {f.name for f in files if f.relative_to(dist).parts[0] == "data" and len(f.relative_to(dist).parts) == 2}
    for missing in sorted(required_data - present):
        problems.append(f"missing data file: {missing}")

    # Questions of non-active banks must not be offered through an active bank either.
    legacy_ids: set[str] = set()
    for e in entries:
        src = repo_root / e["path"]
        if e["lifecycle"] != "ACTIVE" and src.is_file():
            legacy_ids |= {q["questionId"] for q in json.loads(src.read_text(encoding="utf-8"))["questions"]}

    quarantined: dict[str, str] = {}
    for cert in sorted({e["certificationId"] for e in entries}):
        qfile = quarantine_root / cert / "quarantine.json"
        if not qfile.exists():
            if require_quarantine:
                problems.append(f"quarantine file missing for {cert}")
            continue
        for entry in json.loads(qfile.read_text(encoding="utf-8")):
            quarantined[entry["record"]["questionId"]] = cert
    stats["quarantinedIds"] = len(quarantined)

    for e in active:
        cert = e["bankId"]
        pub = dist / "data" / f"{cert}.json"
        src = repo_root / e["path"]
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
            if q["questionId"] in legacy_ids:
                problems.append(f"{cert}: legacy questionId {q['questionId']} in dist")
            if q.get("publicationStatus") != "authorized":
                problems.append(f"{cert}: {q['questionId']} not authorized")
            for ref in q.get("sourceReferences", []):
                if ref.get("source") not in allowed_sources:
                    problems.append(f"{cert}: {q['questionId']} unauthorized source {ref.get('source')}")
    # quarantined ids must not appear anywhere in dist, not only in data files
    blob = "\n".join(f.read_text(encoding="utf-8", errors="ignore") for f in files if f.suffix in {".js", ".json", ".html", ".css"})
    leaked = sum(1 for qid in quarantined if f'"{qid}"' in blob)
    if leaked:
        problems.append(f"{leaked} quarantined questionId(s) found in dist content")
    return problems, stats


def main(argv: list[str] | None = None) -> int:
    """Options: --ci (private quarantine folder not required), --write-manifest, --verify-manifest."""
    args = set(sys.argv[1:] if argv is None else argv)
    unknown = args - {"--ci", "--write-manifest", "--verify-manifest"}
    if unknown:
        print(f"unknown option(s): {sorted(unknown)}")
        return 2
    problems, stats = check(DIST, REPO_ROOT, QUARANTINE_ROOT, require_quarantine="--ci" not in args)
    if "--ci" in args and not QUARANTINE_ROOT.exists():
        print("check_dist: quarantine folder not available (CI); quarantined-id checks are covered locally")
    if "--verify-manifest" in args:
        problems += verify_manifest(DIST)
    print(f"check_dist: {stats['files']} files, {stats['questions']} published questions, "
          f"{stats['quarantinedIds']} quarantined ids checked")
    for p in problems:
        print(f"PROBLEM {p}")
    print(f"check_dist: {len(problems)} problem(s)")
    if "--write-manifest" in args and not problems:
        print(f"check_dist: manifest written with {write_manifest(DIST)} files")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
