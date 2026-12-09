"""Rule-based publication decision. Independent from validation, but validation failures block authorization."""
from __future__ import annotations

import json
from pathlib import Path

from validators import source_registry

RULES_PATH = Path(__file__).with_name("publication_rules.json")


def load_rules(path: Path = RULES_PATH) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def record_source(record: dict) -> str:
    return record["sourceReferences"][0]["source"]


def ai_review_gap(record: dict) -> str | None:
    """Reason an AI-origin record is not publishable yet, or None. Structural and technical review stay separate."""
    origin = record.get("origin") or {}
    if origin.get("type") != "ai-generated":
        return "ai-origin-not-declared"
    if not origin.get("groundingReferences"):
        return "grounding-references-missing"
    if record["validationStatus"]["technical"] not in ("verified", "ai-reviewed"):
        return "technical-review-required"
    review = record.get("technicalReview") or {}
    if review.get("status") != "approved" or not review.get("reviewer"):
        return "technical-review-required"
    if review.get("reviewer") == origin.get("generator"):
        return "reviewer-same-as-generator"
    if not (review.get("answersChecked") and review.get("distractorsChecked")):
        return "answers-distractors-review-missing"
    return None


def decide(record: dict, rules: dict, registry: list[dict] | None = None) -> tuple[str, str | None]:
    """Return (publicationStatus, reason). reason is None when authorized or pending.

    Sources listed in the source registry (Spanish-first sources) are published only when the registry gate says
    authorized; the rule decision never overrides the registry. validationStatus is read, never changed.
    """
    status = record["validationStatus"]
    if status["structural"] != "valid":
        return "quarantined", "schema-invalid"
    if status["technical"] == "invalid":
        return "quarantined", "invalid-answer"
    if status["technical"] == "contradiction":
        return "quarantined", "contradiction"
    if status["technical"] == "needs-review":
        return "pending", "technical-review-required"
    source = record_source(record)
    rule = rules["sources"].get(source)
    entry = source_registry.find(source_registry.load_registry() if registry is None else registry, source)
    if entry is not None or (rule or {}).get("registryGoverned"):
        gated = source_registry.gate(entry)
        if gated == "authorized":
            return "authorized", None
        if gated == "registered":
            return "pending", "reuse-not-documented"
        return "quarantined", (rule or {}).get("reason", "source-quarantined")
    if rule is None:
        return "pending", None
    if rule.get("requiresTechnicalReview") or (record.get("origin") or {}).get("type") == "ai-generated":
        reason = ai_review_gap(record)
        if reason:
            return "pending", reason
    field = rule.get("unlessRecordHasField")
    if field and any(ref.get(field) for ref in record["sourceReferences"]):
        return "authorized", None
    if rule["decision"] == "authorized":
        return "authorized", None
    return "quarantined", rule.get("reason", "rule-quarantined")
