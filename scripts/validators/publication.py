"""Rule-based publication decision. Independent from validation, but validation failures block authorization."""
from __future__ import annotations

import json
from pathlib import Path

RULES_PATH = Path(__file__).with_name("publication_rules.json")


def load_rules(path: Path = RULES_PATH) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def record_source(record: dict) -> str:
    return record["sourceReferences"][0]["source"]


def decide(record: dict, rules: dict) -> tuple[str, str | None]:
    """Return (publicationStatus, reason). reason is None when authorized or pending."""
    status = record["validationStatus"]
    if status["structural"] != "valid":
        return "quarantined", "schema-invalid"
    if status["technical"] == "invalid":
        return "quarantined", "invalid-answer"
    if status["technical"] == "contradiction":
        return "quarantined", "contradiction"
    rule = rules["sources"].get(record_source(record))
    if rule is None:
        return "pending", None
    field = rule.get("unlessRecordHasField")
    if field and any(ref.get(field) for ref in record["sourceReferences"]):
        return "authorized", None
    if rule["decision"] == "authorized":
        return "authorized", None
    return "quarantined", rule.get("reason", "rule-quarantined")
