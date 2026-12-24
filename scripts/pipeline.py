"""Per-certification processing: validate, detect contradictions, decide publication, dedup.

Pure functions (no file or network access) so the whole flow is unit-testable.
"""
from __future__ import annotations

import copy
from collections import Counter, defaultdict

from deduplication.dedup import exact_key, merge_group, priority, semantic_candidates
from importers.common import ensure_unique_ids
from validators.classify import classification_summary
from validators.contradictions import exact_contradiction_keys, is_semantic_contradiction
from validators.invalid_answers import answer_problems
from validators.publication import decide, record_source
from validators.validate_schema import schema_errors


class _Item:
    __slots__ = ("rec", "source", "reasons", "detail", "key", "primary")

    def __init__(self, rec: dict):
        self.rec = rec
        self.source = record_source(rec)
        self.reasons: list[str] = []
        self.detail: list[str] = []
        self.key: str | None = None
        self.primary = True


def _validate(item: _Item) -> None:
    rec = item.rec
    errors = schema_errors(rec)
    problems = answer_problems(rec)
    rec["validationStatus"]["structural"] = "invalid" if errors else "valid"
    # An approved technical review (AI-authored records) sets "ai-reviewed" upstream; answer problems always win.
    kept = rec["validationStatus"]["technical"] if rec["validationStatus"]["technical"] in ("verified", "ai-reviewed") else None
    rec["validationStatus"]["technical"] = "invalid" if problems else (kept or "unverified")
    if any(ref.get("sourceQuestionType") for ref in rec["sourceReferences"]):
        item.reasons.append("unsupported-question-type")
    if errors:
        item.reasons.append("schema-invalid")
        item.detail.extend(f"schema:{e}" for e in errors)
    if problems:
        item.reasons.append("invalid-answer")
        item.detail.extend(f"answer:{p}" for p in problems)


def _flag_contradiction(item: _Item, reason: str) -> None:
    if "contradiction" not in item.reasons:
        item.reasons.append("contradiction")
    item.detail.append(reason)
    item.rec["validationStatus"]["technical"] = "contradiction"


def process_cert(records: list[dict], rules: dict) -> dict:
    """Run the full pipeline for one certification.

    Returns authorized records, quarantine entries ({reasons, detail, record}), pending records,
    semantic candidate pairs and counts-only statistics.
    """
    recs = copy.deepcopy(records)
    ensure_unique_ids(recs)
    items = [_Item(r) for r in recs]
    for it in items:
        _validate(it)
        status = it.rec["validationStatus"]
        it.key = exact_key(it.rec) if status["structural"] == "valid" and status["technical"] != "invalid" else None

    pool = [it for it in items if it.key is not None]

    # Exact contradictions: same exact key, different correct answer texts. Whole group is flagged.
    bad_keys = exact_contradiction_keys([it.rec for it in pool])
    for it in pool:
        if it.key in bad_keys:
            _flag_contradiction(it, "exact-key")
    exact_contradiction_items = sum(1 for it in pool if it.key in bad_keys)

    # Semantic candidates: one representative per exact key. Reported only; never merged.
    by_key: dict[str, list[_Item]] = defaultdict(list)
    for it in pool:
        by_key[it.key].append(it)
    key_order = list(by_key)
    reps = [by_key[k][0].rec for k in key_order]
    pairs = semantic_candidates(reps)
    pair_rows = []
    semantic_flagged_keys: set[str] = set()
    for i, j, qj, oj in pairs:
        ka, kb = key_order[i], key_order[j]
        contradiction = False
        if ka not in bad_keys and kb not in bad_keys:
            contradiction = is_semantic_contradiction(reps[i], reps[j], qj, oj)
        if contradiction:
            semantic_flagged_keys.update((ka, kb))
        pair_rows.append(
            {
                "a": reps[i]["questionId"],
                "b": reps[j]["questionId"],
                "questionJaccard": qj,
                "optionJaccard": oj,
                "contradiction": contradiction,
            }
        )
    for k in semantic_flagged_keys:
        for it in by_key[k]:
            _flag_contradiction(it, "semantic-candidate")
    semantic_contradiction_items = sum(len(by_key[k]) for k in semantic_flagged_keys)

    # Publication decision per record, then exact merge inside each decision class.
    decisions: dict[int, tuple[str, str | None]] = {}
    for n, it in enumerate(items):
        status, reason = decide(it.rec, rules)
        decisions[n] = (status, reason)
        it.rec["publicationStatus"] = status

    authorized: list[dict] = []
    pending: list[dict] = []
    quarantined: list[dict] = []
    merge_buckets: dict[tuple[str, str, str | None], list[_Item]] = defaultdict(list)
    for n, it in enumerate(items):
        status, reason = decisions[n]
        mergeable = it.key is not None and not it.reasons
        if mergeable:
            merge_buckets[(it.key, status, reason)].append(it)
        elif status == "quarantined":
            quarantined.append({"reasons": it.reasons or [reason], "detail": it.detail, "record": it.rec})
        else:
            pending.append(it.rec)
    exact_groups_multi = 0
    authorized_keys: set[str] = set()
    rule_quarantined: list[tuple[str, dict, list[str]]] = []
    for (key, status, reason), group in merge_buckets.items():
        group.sort(key=lambda g: priority(g.rec))  # same order merge_group uses; stable
        if len(group) > 1:
            exact_groups_multi += 1
            for extra in group[1:]:
                extra.primary = False
        merged = merge_group([g.rec for g in group])
        merged["publicationStatus"] = status
        if status == "authorized":
            authorized.append(merged)
            authorized_keys.add(key)
        elif status == "quarantined":
            rule_quarantined.append((key, merged, [reason or "rule-quarantined"]))
        else:
            pending.append(merged)
    dup_of_authorized = 0
    for key, merged, reasons in rule_quarantined:
        if key in authorized_keys:
            dup_of_authorized += 1
        quarantined.append({"reasons": reasons, "detail": [], "record": merged})

    authorized.sort(key=lambda r: r["questionId"])
    quarantined.sort(key=lambda e: e["record"]["questionId"])
    pending.sort(key=lambda r: r["questionId"])

    stats = _stats(items, decisions)
    stats["cert"] = {
        "records_read": len(items),
        "authorized_records": len(authorized),
        "quarantined_records": len(quarantined),
        "pending_records": len(pending),
        "exact_duplicate_groups": exact_groups_multi,
        "exact_contradiction_items": exact_contradiction_items,
        "semantic_candidate_pairs": len(pair_rows),
        "semantic_contradiction_items": semantic_contradiction_items,
        "quarantined_exact_duplicate_of_authorized": dup_of_authorized,
        "classification_authorized": classification_summary(authorized),
    }
    return {
        "authorized": authorized,
        "quarantined": quarantined,
        "pending": pending,
        "semantic_pairs": pair_rows,
        "stats": stats,
    }


def _stats(items: list[_Item], decisions: dict[int, tuple[str, str | None]]) -> dict:
    per: dict[str, Counter] = defaultdict(Counter)
    reasons: dict[str, Counter] = defaultdict(Counter)
    for n, it in enumerate(items):
        c = per[it.source]
        status, reason = decisions[n]
        c["read"] += 1
        c["structural_valid" if it.rec["validationStatus"]["structural"] == "valid" else "structural_invalid"] += 1
        if "invalid-answer" in it.reasons:
            c["technical_invalid"] += 1
        if "contradiction" in it.reasons:
            c["contradiction"] += 1
        if not it.primary:
            c["exact_duplicates_merged"] += 1
        c[status] += 1
        if status == "quarantined":
            reasons[it.source][(it.reasons[0] if it.reasons else reason) or "rule-quarantined"] += 1
    out = {}
    for src, c in sorted(per.items()):
        out[src] = {
            "read": c["read"],
            "structural_valid": c["structural_valid"],
            "structural_invalid": c["structural_invalid"],
            "technical_invalid": c["technical_invalid"],
            "contradiction": c["contradiction"],
            "exact_duplicates_merged": c["exact_duplicates_merged"],
            "authorized": c["authorized"],
            "quarantined": c["quarantined"],
            "pending": c["pending"],
            "quarantined_by_reason": dict(sorted(reasons[src].items())),
        }
    return {"sources": out}
