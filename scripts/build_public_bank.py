"""Copy authorized banks to app/public/data and write catalog counts.

Asserts that no quarantined content reaches app/public/data. Run after scripts/build_bank.py.
Usage: python scripts/build_public_bank.py
"""
from __future__ import annotations

import json
import shutil
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from deduplication.dedup import exact_key  # noqa: E402
from importers.common import QUARANTINE_ROOT, REPO_ROOT  # noqa: E402

AWS_CERTS = ("clf-c02", "aif-c01", "saa-c03")
PMP_CERT = "pmp-2026"
BANK_DIR = REPO_ROOT / "question-bank" / "aws"
PMP_BANK = REPO_ROOT / "question-bank" / "pmi" / PMP_CERT / "bank.json"
PUBLIC_DIR = REPO_ROOT / "app" / "public" / "data"


RULE_REASONS = {"provenance-not-documented", "not-imported-sprint-01"}


def assert_no_quarantined_content(cert: str, public_text: str, authorized: list[dict], quarantine_dir: Path) -> int:
    """Return how many quarantined records were checked. Raises AssertionError on any leak.

    Content identity is the exact key (normalized question plus option texts). A record quarantined only by a
    source rule (for example awsPractice) may share its key with an authorized record from another source;
    that text is published through the authorized source. Any other quarantined record must not share a key
    with a published one, and no quarantined questionId or awsPractice reference may appear.
    """
    compact = public_text.replace(" ", "")
    for source in ("awsPractice", "original"):
        if f'"source":"{source}"' in compact:
            raise AssertionError(f"{cert}: undocumented {source} reference found in public data")
    qfile = quarantine_dir / cert / "quarantine.json"
    if not qfile.exists():
        raise AssertionError(f"{cert}: quarantine file missing at {qfile}; run scripts/build_bank.py first")
    authorized_keys = {exact_key(r) for r in authorized}
    checked = 0
    for entry in json.loads(qfile.read_text(encoding="utf-8")):
        rec = entry["record"]
        checked += 1
        if f'"{rec["questionId"]}"' in public_text:
            raise AssertionError(f"{cert}: quarantined questionId {rec['questionId']} present in public data")
        rule_only = set(entry["reasons"]) <= RULE_REASONS
        if not rule_only and rec["options"] and exact_key(rec) in authorized_keys:
            raise AssertionError(f"{cert}: quarantined content published ({rec['questionId']}, {entry['reasons']})")
    return checked

def main() -> int:
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    counts: dict = {"certifications": {}}
    for cert in AWS_CERTS + (PMP_CERT,):
        src = PMP_BANK if cert == PMP_CERT else BANK_DIR / cert / "bank.json"
        dst = PUBLIC_DIR / f"{cert}.json"
        shutil.copyfile(src, dst)
        bank = json.loads(src.read_text(encoding="utf-8"))
        questions = bank["questions"]
        text = dst.read_text(encoding="utf-8")
        checked = assert_no_quarantined_content(cert, text, questions, QUARANTINE_ROOT)
        by_domain = Counter(q["domainId"] or "null" for q in questions)
        counts["certifications"][cert] = {
            "total": len(questions),
            "byDomain": dict(sorted(by_domain.items())),
            "byType": dict(sorted(Counter(q["questionType"] for q in questions).items())),
        }
        if cert == PMP_CERT:
            counts["certifications"][cert]["byApproach"] = dict(sorted(Counter(q["developmentApproach"] or "null" for q in questions).items()))
        print(f"{cert}: {len(questions)} questions copied; {checked} quarantined records checked, no leak")
    (PUBLIC_DIR / "catalog-counts.json").write_text(
        json.dumps(counts, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
