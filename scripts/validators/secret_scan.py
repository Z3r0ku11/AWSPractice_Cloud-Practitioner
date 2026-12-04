"""Secret scan over tracked files and app/dist, plus checks that app/dist carries no private content.
Usage: python scripts/validators/secret_scan.py   (exit 0 when clean; exit 1 with findings)

Findings list file, line and rule name only. Matched values are never printed.
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
DIST = REPO_ROOT / "app" / "dist"
QUARANTINE_ROOT = Path(r"C:\AWSPractice\quarantine")
MAX_BYTES = 25 * 1024 * 1024

RULES: dict[str, re.Pattern[str]] = {
    "aws-access-key-id": re.compile(r"\b(?:AKIA|ASIA|AGPA|AIDA|AROA)[0-9A-Z]{16}\b"),
    "aws-secret-access-key": re.compile(
        r"aws_?secret_?access_?key\"?\s*[:=]\s*[\"']?[A-Za-z0-9/+=]{40}\b", re.IGNORECASE
    ),
    "private-key-block": re.compile(r"-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY"),
    "github-token": re.compile(r"\b(?:ghp|gho|ghu|ghs|ghr|github_pat)_[A-Za-z0-9_]{30,}\b"),
    "slack-token": re.compile(r"\bxox[abprs]-[A-Za-z0-9-]{10,}\b"),
    "hardcoded-credential": re.compile(
        r"\b(?:password|passwd|secret|api[_-]?key|access[_-]?token)\b\"?\s*[:=]\s*[\"'][^\"'\s]{12,}[\"']",
        re.IGNORECASE,
    ),
}

FORBIDDEN_DIST_SUFFIXES = (".pdf", ".pem", ".key")


def scan_text(text: str) -> list[tuple[int, str]]:
    """Return (line number, rule name) for every rule hit."""
    hits: list[tuple[int, str]] = []
    for number, line in enumerate(text.splitlines(), start=1):
        if len(line) > 200_000:  # minified bundles: still scan, but avoid pathological regex cost
            line = line[:200_000]
        for name, pattern in RULES.items():
            if pattern.search(line):
                hits.append((number, name))
    return hits


def scan_file(path: Path) -> list[tuple[int, str]]:
    try:
        if path.stat().st_size > MAX_BYTES:
            return []
        data = path.read_bytes()
    except OSError:
        return []
    if b"\x00" in data[:4096]:  # binary
        return []
    return scan_text(data.decode("utf-8", errors="replace"))


def tracked_files() -> list[Path]:
    out = subprocess.run(
        ["git", "ls-files", "-z"], cwd=REPO_ROOT, capture_output=True, check=True
    ).stdout.decode("utf-8", errors="replace")
    return [REPO_ROOT / p for p in out.split("\0") if p]


def dist_files() -> list[Path]:
    return [p for p in DIST.rglob("*") if p.is_file()] if DIST.exists() else []


def dist_problems(files: list[Path]) -> list[str]:
    """Private or quarantined content must never be in the built site."""
    problems: list[str] = []
    for f in files:
        rel = f.relative_to(DIST).as_posix()
        if f.name == ".env" or f.name.startswith(".env.") or f.name.endswith(FORBIDDEN_DIST_SUFFIXES):
            problems.append(f"dist: forbidden file {rel}")
        if "quarantine" in rel.lower() or "private-docs" in rel.lower():
            problems.append(f"dist: forbidden path {rel}")
    data_files = [f for f in files if f.suffix == ".json" and "data" in f.relative_to(DIST).parts]
    texts = {f: f.read_text(encoding="utf-8", errors="replace") for f in data_files}
    for f, text in texts.items():
        if "awsPractice" in text:
            problems.append(f"dist: awsPractice reference in {f.relative_to(DIST).as_posix()}")
    if QUARANTINE_ROOT.exists():
        for qfile in sorted(QUARANTINE_ROOT.glob("*/quarantine.json")):
            for entry in json.loads(qfile.read_text(encoding="utf-8")):
                qid = entry["record"]["questionId"]
                for f, text in texts.items():
                    if f'"{qid}"' in text:
                        problems.append(f"dist: quarantined questionId {qid} in {f.name}")
    return problems


def main() -> int:
    findings: list[str] = []
    tracked = tracked_files()
    dist = dist_files()
    for path in tracked:
        for line, rule in scan_file(path):
            findings.append(f"{path.relative_to(REPO_ROOT).as_posix()}:{line}: {rule}")
    for path in dist:
        for line, rule in scan_file(path):
            findings.append(f"app/dist/{path.relative_to(DIST).as_posix()}:{line}: {rule}")
    findings.extend(dist_problems(dist))
    print(f"secret_scan: {len(tracked)} tracked files, {len(dist)} app/dist files scanned")
    if not dist:
        print("secret_scan: app/dist not found (run `npm run build` in app/ first); dist checks skipped")
    if QUARANTINE_ROOT.exists() is False:
        print("secret_scan: quarantine directory not found; quarantined-id check skipped")
    for f in findings:
        print(f"FINDING {f}")
    print(f"secret_scan: {len(findings)} finding(s)")
    return 1 if findings else 0


if __name__ == "__main__":
    sys.exit(main())

