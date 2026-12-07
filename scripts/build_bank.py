"""Build the consolidated question banks.

import -> normalize -> validate -> contradictions -> publication -> dedup -> write.

Outputs:
  question-bank/aws/<cert>/bank.json        authorized records only
  question-bank/reports/{inventory,quality}.{json,md}   counts only, no question text
  question-bank/pmi/pmp-2026/bank.json      authorized PMP records only (the verified eco-skeleton.json is read, never rewritten)
  C:\\AWSPractice\\quarantine\\<cert>\\          quarantined records (outside the repo)

Usage: python scripts/build_bank.py [--skip-probe]
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from deduplication import dedup  # noqa: E402
from importers import pmp_stub  # noqa: E402
from importers.ai_original import import_ai_original  # noqa: E402
from importers.awspractice_yaml import import_awspractice  # noqa: E402
from importers.cloudcertprep import import_cloudcertprep  # noqa: E402
from importers.common import CONTENT_VERSION, QUARANTINE_ROOT, REPO_ROOT  # noqa: E402
from importers.original_md import import_original  # noqa: E402
from importers.trainer_html import import_trainer  # noqa: E402
from pipeline import process_cert  # noqa: E402
from validators import contradictions  # noqa: E402
from validators.publication import load_rules  # noqa: E402

BANK_DIR = REPO_ROOT / "question-bank"
REPORTS_DIR = BANK_DIR / "reports"
AWS_CERTS = ("clf-c02", "aif-c01", "saa-c03")
PMP_CERT = "pmp-2026"
CERTS = AWS_CERTS + (PMP_CERT,)

LOADERS = {
    "clf-c02": (
        ("original", import_original),
        ("cloudcertprep", lambda: import_cloudcertprep("clf-c02")),
        ("aws-ccp-trainer", import_trainer),
        ("awsPractice", import_awspractice),
    ),
    "aif-c01": (("cloudcertprep", lambda: import_cloudcertprep("aif-c01")),),
    "saa-c03": (("cloudcertprep", lambda: import_cloudcertprep("saa-c03")), ("ai-original", lambda: import_ai_original("saa-c03"))),
    PMP_CERT: (("ai-original", pmp_stub.import_pmp),),
}


def bank_path(cert: str) -> Path:
    folder = BANK_DIR / "pmi" if cert == PMP_CERT else BANK_DIR / "aws"
    return folder / cert / "bank.json"


def write_json(path: Path, obj: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")


def write_bank(path: Path, cert: str, records: list[dict]) -> None:
    """One record per line keeps diffs reviewable and the file compact."""
    path.parent.mkdir(parents=True, exist_ok=True)
    rows = ",\n".join("  " + json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in records)
    head = json.dumps({"certificationId": cert, "contentVersion": CONTENT_VERSION, "count": len(records)}, separators=(",", ":"))
    body = f'{head[:-1]},"questions":[\n{rows}\n]}}\n' if records else f'{head[:-1]},"questions":[]}}\n'
    path.write_text(body, encoding="utf-8", newline="\n")


def _table(headers: list[str], rows: list[list]) -> str:
    out = ["| " + " | ".join(headers) + " |", "|" + "---|" * len(headers)]
    out += ["| " + " | ".join(str(c) for c in row) + " |" for row in rows]
    return "\n".join(out)


def render_inventory_md(inv: dict) -> str:
    rows = []
    for cert, srcs in inv["certifications"].items():
        for src, v in srcs.items():
            rows.append([cert, src, v["files"], v["records_read"]])
    return (
        "# Inventory\n\nCounts only. No question text.\n\n"
        + _table(["Certification", "Source", "Files", "Records read"], rows)
        + "\n"
    )


def render_quality_md(q: dict) -> str:
    parts = ["# Quality report\n\nCounts only. No question text. The percentages in the app are not part of this report.\n"]
    for cert, data in q["certifications"].items():
        c = data["cert"]
        parts.append(f"\n## {cert}\n")
        rows = [
            [
                src,
                v["read"],
                v["structural_valid"],
                v["structural_invalid"],
                v["technical_invalid"],
                v["contradiction"],
                v["exact_duplicates_merged"],
                v["authorized"],
                v["quarantined"],
                v["pending"],
            ]
            for src, v in data["sources"].items()
        ]
        parts.append(
            _table(
                ["Source", "Read", "Valid", "Invalid", "Invalid answer", "Contradiction", "Exact dup merged", "Authorized", "Quarantined", "Pending"],
                rows,
            )
        )
        parts.append(
            "\n\n"
            + _table(
                ["Metric", "Value"],
                [
                    ["Authorized records (bank.json)", c["authorized_records"]],
                    ["Quarantined records", c["quarantined_records"]],
                    ["Exact duplicate groups merged", c["exact_duplicate_groups"]],
                    ["Semantic candidate pairs (reported only)", c["semantic_candidate_pairs"]],
                    ["Records quarantined for exact contradiction", c["exact_contradiction_items"]],
                    ["Records quarantined for semantic contradiction candidate", c["semantic_contradiction_items"]],
                    ["Rule-quarantined records that duplicate an authorized record", c["quarantined_exact_duplicate_of_authorized"]],
                    ["Authorized without domainId", c["classification_authorized"]["unclassified"]],
                    ["Authorized with taskId", c["classification_authorized"]["withTaskId"]],
                ],
            )
            + "\n"
        )
        reasons = {s: v["quarantined_by_reason"] for s, v in data["sources"].items() if v["quarantined_by_reason"]}
        if reasons:
            parts.append("\nQuarantine reasons (input records): `" + json.dumps(reasons, sort_keys=True) + "`\n")
    return "".join(parts)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--skip-probe", action="store_true", help="do not contact api.github.com for PMP candidate metadata")
    args = ap.parse_args(argv)

    rules = load_rules()
    inventory: dict = {"certifications": {}}
    quality: dict = {
        "thresholds": {
            "semanticQuestionJaccard": dedup.QUESTION_JACCARD,
            "semanticOptionJaccard": dedup.OPTION_JACCARD,
            "contradictionQuestionJaccard": contradictions.SEMANTIC_QUESTION_JACCARD,
            "contradictionOptionJaccard": contradictions.SEMANTIC_OPTION_JACCARD,
        },
        "certifications": {},
    }

    for cert in CERTS:
        records: list[dict] = []
        inv: dict = {}
        for source, loader in LOADERS[cert]:
            got = loader()
            inv[source] = {
                "files": len({r["sourceReferences"][0]["file"] for r in got}),
                "records_read": len(got),
            }
            records.extend(got)
        inventory["certifications"][cert] = inv

        result = process_cert(records, rules)
        quality["certifications"][cert] = result["stats"]

        write_bank(bank_path(cert), cert, result["authorized"])
        qdir = QUARANTINE_ROOT / cert
        write_json(qdir / "quarantine.json", result["quarantined"])
        write_json(qdir / "semantic-candidates.json", result["semantic_pairs"])
        print(
            f"{cert}: read={len(records)} authorized={len(result['authorized'])} "
            f"quarantined={len(result['quarantined'])} pending={len(result['pending'])} "
            f"semantic_pairs={len(result['semantic_pairs'])}"
        )

    # PMP candidate repositories: read-only metadata probe. Nothing is imported from them.
    blocker = REPORTS_DIR / "pmp-sources-blocker.md"
    probe_path = REPORTS_DIR / "pmp-sources.json"
    if args.skip_probe:
        print("pmp probe: skipped")
    else:
        probe = pmp_stub.probe_candidates()
        if probe["reachable"]:
            # Keep the authored evaluation (license, provenance, decision); refresh only the probed metadata.
            current = json.loads(probe_path.read_text(encoding="utf-8")) if probe_path.exists() else {"candidates": []}
            by_repo = {c["repository"]: c for c in current.get("candidates", [])}
            for fresh in probe["candidates"]:
                by_repo.setdefault(fresh["repository"], {}).update(fresh)
            current.update({"probed": probe["probed"], "reachable": probe["reachable"], "imported": 0, "candidates": list(by_repo.values())})
            write_json(probe_path, current)
            blocker.unlink(missing_ok=True)
        else:
            probe_path.unlink(missing_ok=True)
            blocker.write_text(
                "# PMP candidate sources: network probe blocked\n\n"
                "A read-only HTTPS GET to api.github.com/repos/<owner>/<repo> failed for all three candidates "
                "(Sviless/pmp-2026-study-hub, Aristote-code/pmp-2026-practice-simulator, "
                "Certilum/free-certification-practice-questions). Existence, license, provenance and currency are "
                "unverified. Nothing was imported. Retry when network access is available.\n",
                encoding="utf-8",
                newline="\n",
            )
        print(f"pmp probe: {probe['reachable']}/{probe['probed']} reachable")

    write_json(REPORTS_DIR / "inventory.json", inventory)
    (REPORTS_DIR / "inventory.md").write_text(render_inventory_md(inventory), encoding="utf-8", newline="\n")
    write_json(REPORTS_DIR / "quality.json", quality)
    (REPORTS_DIR / "quality.md").write_text(render_quality_md(quality), encoding="utf-8", newline="\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
