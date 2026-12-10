"""Normalize newly authorized Spanish questions (Sprint 03 Spanish-first). No translation, no generated content.

Intake file (JSON, kept outside the repo by default in CPH_INTAKE_DIR or C:\\AWSPractice\\intake):
  {"sourceId", "bankVersion", "sourceCommit"?, "sourceLastVerified"?, "sourceUrl"?, "examVersion"?,
   "records": [{"id", "question", "options": [str | {"id","text"}], "correctAnswers": ["A"], "explanation"?,
                "domainId"?, "difficulty"?, "examVersion"?, "sourceUrl"?, "license": {"spdx","holder","notes"?},
                "language": "es"}]}
Incorporation processes only records of sources the registry (question-bank/governance/sources.json) authorizes
(documented license and reuse); the rest are counted and dropped. Text fields are copied verbatim; absent fields become null. Non-es records are rejected.
A stale or missing examVersion sets validationStatus.technical to needs-review (never auto-fixed) and the record is not
written. Output goes only to question-bank/<aws|pmi>/<cert>/es/<bankVersion>/bank.json when at least one record is
authorized; otherwise nothing is written. Reports contain counts only.
Research is separate from incorporation: `--evaluate` runs the same technical checks (answers, duplicates,
contradictions, currency) on any registered source, whatever its license state, and writes nothing.
Usage: python scripts/normalize_new.py [intake.json ...] [--dry-run] [--evaluate]
"""
from __future__ import annotations

import json
import os
import re
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from deduplication.dedup import exact_key, merge_group, semantic_candidates  # noqa: E402
from importers.common import REPO_ROOT, letter, norm_key  # noqa: E402
from validators import lifecycle, source_registry  # noqa: E402
from validators.contradictions import exact_contradiction_keys  # noqa: E402
from validators.invalid_answers import answer_problems  # noqa: E402
from validators.publication import decide, load_rules  # noqa: E402
from validators.validate_schema import schema_errors  # noqa: E402

INTAKE_DIR = Path(os.environ.get("CPH_INTAKE_DIR", r"C:\AWSPractice\intake"))
PMI_CERTS = {"pmp-2026"}
DIFFICULTIES = {"easy", "medium", "hard"}
SUPPORTED_LANGUAGE = "es"


def bank_path(certification_id: str, bank_version: str, root: Path = REPO_ROOT) -> Path:
    area = "pmi" if certification_id in PMI_CERTS else "aws"
    return root / "question-bank" / area / certification_id / "es" / bank_version / "bank.json"


def is_current_exam_version(certification_id: str, exam_version: str | None) -> bool:
    """The exam version is current when it names the certification (for example CLF-C02 or PMP 2026)."""
    return exam_version is not None and norm_key(exam_version) == norm_key(certification_id)


def _option_list(raw: list) -> list[dict] | None:
    out = []
    for i, o in enumerate(raw):
        if isinstance(o, str):
            out.append({"id": letter(i), "text": o})
        elif isinstance(o, dict) and isinstance(o.get("text"), str) and isinstance(o.get("id"), str):
            out.append({"id": o["id"], "text": o["text"]})
        else:
            return None
    return out


def build(raw: dict, batch: dict, certification_id: str, entry: dict, evaluate: bool = False) -> tuple[dict | None, str | None]:
    """One normalized record, or (None, rejection code). Statement, options, answers and explanation are verbatim."""
    if (raw.get("language") or batch.get("language")) != SUPPORTED_LANGUAGE:
        return None, "language-not-es"
    if not isinstance(raw.get("id"), (str, int)) or not isinstance(raw.get("question"), str):
        return None, "malformed"
    if not isinstance(raw.get("options"), list) or not isinstance(raw.get("correctAnswers"), list):
        return None, "malformed"
    options = _option_list(raw["options"])
    if options is None:
        return None, "malformed"
    lic = raw.get("license")
    if not isinstance(lic, dict) or not lic.get("spdx") or not lic.get("holder"):
        if not evaluate:
            return None, "license-missing"
        lic = {"spdx": "unknown", "holder": "unknown"}  # evaluation only, never written
    difficulty = raw.get("difficulty")
    if difficulty is not None and difficulty not in DIFFICULTIES:
        return None, "malformed"
    exam_version = raw.get("examVersion", batch.get("examVersion"))
    source_url = raw.get("sourceUrl", batch.get("sourceUrl", entry.get("url")))
    ident = re.sub(r"[^A-Za-z0-9._-]+", "-", str(raw["id"]))
    correct = list(raw["correctAnswers"])
    record = {
        "questionId": f"{certification_id}-{entry['sourceId']}-{ident}",
        "certificationId": certification_id,
        "domainId": raw.get("domainId"),
        "taskId": raw.get("taskId"),
        "enablerIds": [],
        "question": raw["question"],
        "options": options,
        "correctAnswers": correct,
        "questionType": "multiple" if len(correct) > 1 else "single",
        "explanation": raw.get("explanation"),
        "difficulty": difficulty,
        "developmentApproach": None,
        "services": [],
        "sourceReferences": [{"source": entry["sourceId"], "originalId": str(raw["id"]), "file": None, "location": None}],
        "license": {"spdx": lic["spdx"], "holder": lic["holder"], "notes": lic.get("notes")},
        "sourceCommit": batch.get("sourceCommit") or "not-provided",
        "sourceLastVerified": batch.get("sourceLastVerified"),
        "validationStatus": {"structural": "pending", "technical": "unverified"},
        "publicationStatus": "pending",
        "language": SUPPORTED_LANGUAGE,
        "contentVersion": batch["bankVersion"],
        "examVersion": exam_version,
        "bankVersion": batch["bankVersion"],
        "sourceUrl": source_url,
        "lifecycle": "ACTIVE",
    }
    return record, None


def _validate(rec: dict) -> None:
    """Structural and technical statuses stay separate. A stale or unknown examVersion is flagged, never fixed."""
    rec["validationStatus"]["structural"] = "invalid" if schema_errors(rec) else "valid"
    if answer_problems(rec):
        rec["validationStatus"]["technical"] = "invalid"
    elif not is_current_exam_version(rec["certificationId"], rec["examVersion"]):
        rec["validationStatus"]["technical"] = "needs-review"


def normalize_batch(batch: dict, registry: list[dict], existing: list[dict] | None = None, rules: dict | None = None, evaluate: bool = False) -> dict:
    """Return {"records": authorized records, "counts": counts}. `existing` are records of other authorized banks."""
    rules = load_rules() if rules is None else rules
    existing = existing or []
    raws = batch.get("records") if isinstance(batch.get("records"), list) else []
    counts: Counter = Counter(received=len(raws))
    entry = source_registry.find(registry, str(batch.get("sourceId")))
    if evaluate and not source_registry.researchable(entry):
        counts["rejectedSourceNotRegistered"] = len(raws)
        return {"records": [], "counts": dict(counts)}
    if not evaluate and source_registry.gate(entry) != "authorized":
        counts["rejectedSourceNotAuthorized"] = len(raws)
        return {"records": [], "counts": dict(counts)}
    certification_id = entry["certificationId"]
    if not isinstance(batch.get("bankVersion"), str) or not batch["bankVersion"].strip():
        counts["rejectedMalformed"] = len(raws)
        return {"records": [], "counts": dict(counts)}

    built: list[dict] = []
    for raw in raws:
        rec, rejected = build(raw if isinstance(raw, dict) else {}, batch, certification_id, entry, evaluate)
        if rec is None:
            counts[{"language-not-es": "rejectedNotSpanish", "license-missing": "rejectedLicenseMissing"}.get(rejected, "rejectedMalformed")] += 1
            continue
        _validate(rec)
        built.append(rec)

    # Contradictions (same question, different answers) are never merged and never written.
    bad_keys = exact_contradiction_keys(existing + built)
    contradictory = [r for r in built if exact_key(r) in bad_keys]
    counts["contradictions"] = len(contradictory)
    built = [r for r in built if exact_key(r) not in bad_keys]

    existing_keys = {exact_key(r) for r in existing if r.get("options")}
    groups: dict[str, list[dict]] = {}
    for r in built:
        groups.setdefault(exact_key(r), []).append(r)
    counts["exactDuplicatesInBatch"] = len(built) - len(groups)
    merged = []
    for key, group in groups.items():
        if key in existing_keys:
            counts["exactDuplicatesAcrossBanks"] += len(group)
        else:
            merged.append(merge_group(group))
    old = [r for r in existing if r.get("options")]
    pairs = semantic_candidates(old + merged) if merged else []
    counts["semanticDuplicateCandidates"] = sum(1 for _, j, _, _ in pairs if j >= len(old))  # report only, never merged

    out = []
    for r in merged:
        if r["validationStatus"]["structural"] != "valid":
            counts["rejectedStructural"] += 1
        elif r["validationStatus"]["technical"] == "invalid":
            counts["rejectedInvalidAnswer"] += 1
        elif r["validationStatus"]["technical"] == "needs-review":
            counts["needsReview"] += 1
        elif evaluate:
            counts["evaluatedClean"] += 1
        else:
            status, _ = decide(r, rules, registry)
            r["publicationStatus"] = status
            if status == "authorized":
                out.append(r)
            else:
                counts["notAuthorized"] += 1
    counts["authorized"] = len(out)
    return {"records": out, "counts": dict(counts)}


def write_bank(certification_id: str, bank_version: str, records: list[dict], root: Path = REPO_ROOT) -> Path | None:
    """Write bank.json only when there is something authorized; nothing is written otherwise."""
    if not records:
        return None
    path = bank_path(certification_id, bank_version, root)
    path.parent.mkdir(parents=True, exist_ok=True)
    bank = {"certificationId": certification_id, "contentVersion": bank_version, "language": SUPPORTED_LANGUAGE,
            "count": len(records), "questions": sorted(records, key=lambda r: r["questionId"])}
    path.write_text(json.dumps(bank, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    return path


def authorized_records(root: Path = REPO_ROOT) -> list[dict]:
    """Records of the ACTIVE banks, used for cross-bank duplicate detection."""
    out: list[dict] = []
    for e in lifecycle.active_banks():
        p = root / e["path"]
        if p.is_file():
            out += json.loads(p.read_text(encoding="utf-8"))["questions"]
    return out


def main(argv: list[str] | None = None) -> int:
    args = sys.argv[1:] if argv is None else argv
    evaluate = "--evaluate" in args
    dry = "--dry-run" in args or evaluate
    files = [Path(a) for a in args if not a.startswith("--")]
    if not files and INTAKE_DIR.is_dir():
        files = sorted(INTAKE_DIR.glob("*.json"))
    registry = source_registry.load_registry()
    existing = authorized_records()
    total: Counter = Counter()
    written = 0
    for f in files:
        batch = json.loads(f.read_text(encoding="utf-8"))
        result = normalize_batch(batch, registry, existing, evaluate=evaluate)
        total.update(result["counts"])
        existing = existing + result["records"]
        entry = source_registry.find(registry, str(batch.get("sourceId")))
        if result["records"] and not dry:
            if write_bank(entry["certificationId"], batch["bankVersion"], result["records"]):
                written += len(result["records"])
    report = {"sources": len(registry), "researchableSources": len(registry), "authorizedSources": len(source_registry.authorized_sources(registry)),
              "intakeFiles": len(files), "recordsWritten": written, **{k: total[k] for k in sorted(total)}}
    print(json.dumps(report))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
