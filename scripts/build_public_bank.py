"""Check the ACTIVE banks and write their counts to app/public/data.

Questions are paid content: the courses API serves them after a purchase and the site only publishes how many there are.
Only banks whose lifecycle in question-bank/governance/lifecycle.json is ACTIVE are counted. Any bank file left in
app/public/data by an earlier version is deleted; the sources stay under question-bank/.
Certifications without an active bank get an empty count (total 0, byDomain {}).
Asserts that no active bank holds quarantined content. Run after scripts/build_bank.py.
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
from validators import lifecycle  # noqa: E402

PMP_CERT = "pmp-2026"
PUBLIC_DIR = REPO_ROOT / "app" / "public" / "data"
COUNTS_FILE = "catalog-counts.json"


RULE_REASONS = {"provenance-not-documented", "not-imported-sprint-01"}


def assert_no_quarantined_content(cert: str, bank_text: str, authorized: list[dict], quarantine_dir: Path) -> int:
    """Return how many quarantined records were checked. Raises AssertionError on any leak.

    Content identity is the exact key (normalized question plus option texts). A record quarantined only by a
    source rule (for example awsPractice) may share its key with an authorized record from another source;
    that text is published through the authorized source. Any other quarantined record must not share a key
    with a published one, and no quarantined questionId or awsPractice reference may appear.
    """
    compact = bank_text.replace(" ", "")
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
        if f'"{rec["questionId"]}"' in bank_text:
            raise AssertionError(f"{cert}: quarantined questionId {rec['questionId']} present in public data")
        rule_only = set(entry["reasons"]) <= RULE_REASONS
        if not rule_only and rec["options"] and exact_key(rec) in authorized_keys:
            raise AssertionError(f"{cert}: quarantined content published ({rec['questionId']}, {entry['reasons']})")
    return checked


def remove_stale_public(public_dir: Path, entries: list[dict]) -> int:
    """Delete public copies of every bank and the es-419 catalog folder. Sources stay in question-bank/."""
    removed = 0
    for e in entries:
        target = public_dir / f"{e['bankId']}.json"
        if target.exists():
            target.unlink()
            removed += 1
    i18n = public_dir / "i18n"
    if i18n.exists():
        shutil.rmtree(i18n)
        removed += 1
    return removed


def build_counts(entries: list[dict], repo_root: Path, quarantine_root: Path) -> dict:
    """Check the ACTIVE banks and return the catalog counts (active banks only)."""
    certs = sorted({e["certificationId"] for e in entries} | {PMP_CERT})
    questions: dict[str, list[dict]] = {c: [] for c in certs}
    banks: dict[str, list[dict]] = {c: [] for c in certs}
    for e in lifecycle.active_banks(entries):
        text = (repo_root / e["path"]).read_text(encoding="utf-8")
        qs = json.loads(text)["questions"]
        if any(q.get("publicationStatus") != "authorized" for q in qs):
            raise AssertionError(f"{e['bankId']}: non-authorized record in an active bank")
        # New Spanish-first certifications may have no quarantine file yet; then there is nothing to compare against.
        checked = assert_no_quarantined_content(e["certificationId"], text, qs, quarantine_root) \
            if (quarantine_root / e["certificationId"] / "quarantine.json").exists() else 0
        # The API may hold back questions under review: the site announces what the learner gets.
        served = e.get("servedCount", len(qs))
        if served > len(qs):
            raise AssertionError(f"{e['bankId']}: servedCount is larger than the bank")
        questions[e["certificationId"]] += qs
        banks[e["certificationId"]].append({
            "bankId": e["bankId"], "language": e["language"], "version": e["version"],
            "lifecycle": e["lifecycle"], "total": served,
        })
        print(f"{e['bankId']}: {len(qs)} questions counted; {checked} quarantined records checked, no leak")
    counts: dict = {"certifications": {}}
    for cert in certs:
        qs = questions[cert]
        total = sum(b["total"] for b in banks[cert])
        by_domain = Counter(q["domainId"] or "null" for q in qs)
        counts["certifications"][cert] = {
            "total": total,
            # Which questions are held back is not recorded here, so the split is left out instead of being wrong.
            "byDomain": dict(sorted(by_domain.items())) if total == len(qs) else {},
            "byType": dict(sorted(Counter(q["questionType"] for q in qs).items())) if total == len(qs) else {},
            "banks": banks[cert],
        }
        if cert == PMP_CERT:
            counts["certifications"][cert]["byApproach"] = dict(sorted(Counter(q["developmentApproach"] or "null" for q in qs).items()))
    return counts


def main() -> int:
    entries = lifecycle.load_lifecycle()
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    removed = remove_stale_public(PUBLIC_DIR, entries)
    counts = build_counts(entries, REPO_ROOT, QUARANTINE_ROOT)
    (PUBLIC_DIR / COUNTS_FILE).write_text(json.dumps(counts, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    active = sum(c["total"] for c in counts["certifications"].values())
    print(f"public data: {len(lifecycle.active_banks(entries))} active bank(s), {active} questions, {removed} stale public item(s) removed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
