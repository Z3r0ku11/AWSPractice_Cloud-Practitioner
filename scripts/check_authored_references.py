"""Check that every grounding reference URL of the authored question files answers HTTP 200 (read-only GET).
Usage: python scripts/check_authored_references.py   (exit 1 when any URL fails; network required)
"""
from __future__ import annotations
import json
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from importers.common import REPO_ROOT  # noqa: E402

REFERENCES = REPO_ROOT / "question-bank" / "authored" / "saa-c03" / "references.json"


def check(url: str) -> tuple[str, int | str]:
    req = urllib.request.Request(url, method="GET", headers={"User-Agent": "cph-reference-check"})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return url, resp.status
    except urllib.error.HTTPError as exc:
        return url, exc.code
    except Exception as exc:  # network failure is reported, not hidden
        return url, type(exc).__name__


def main() -> int:
    refs = json.loads(REFERENCES.read_text(encoding="utf-8"))["references"]
    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(check, refs.values()))
    bad = [(u, s) for u, s in results if s != 200]
    print(f"references checked: {len(results)}; not 200: {len(bad)}")
    for url, status in bad:
        print("FAIL", status, url)
    return 1 if bad else 0


if __name__ == "__main__":
    raise SystemExit(main())
