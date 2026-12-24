"""Build content scan: no quarantined questionId and no undocumented source reference may appear in app/dist.

Reads the quarantine output outside the repo. Prints counts only. Exit 1 on any hit.
Usage: python scripts/scan_dist_quarantine.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from importers.common import QUARANTINE_ROOT, REPO_ROOT  # noqa: E402

DIST = REPO_ROOT / "app" / "dist"
CERTS = ("clf-c02", "aif-c01", "saa-c03")


def main() -> int:
    files = [p for p in DIST.rglob("*") if p.is_file()]
    if not files:
        print("app/dist is empty; run the build first")
        return 1
    blob = "\n".join(p.read_text(encoding="utf-8", errors="ignore") for p in files)
    hits = 0
    total = 0
    for cert in CERTS:
        entries = json.loads((QUARANTINE_ROOT / cert / "quarantine.json").read_text(encoding="utf-8"))
        ids = {e["record"]["questionId"] for e in entries}
        found = [i for i in ids if f'"{i}"' in blob]
        total += len(ids)
        hits += len(found)
        print(f"{cert}: {len(ids)} quarantined ids scanned, {len(found)} found in dist")
    compact = blob.replace(" ", "")
    for source in ("original", "awsPractice"):
        n = compact.count(f'"source":"{source}"')
        hits += n
        print(f'source "{source}" references in dist: {n}')
    print(f"files scanned: {len(files)}; quarantined ids scanned: {total}; hits: {hits}")
    return 1 if hits else 0


if __name__ == "__main__":
    raise SystemExit(main())
