"""Thematic classification.

domainId, taskId and services always come from the source. Keyword topics are only
a labeled suggestion for records without a domain; they never overwrite source data
and are never written into a record.
"""
from __future__ import annotations

from importers.common import norm_key

# Suggestion labels follow the CLF-C02 exam guide domain names. Keywords are deliberately few.
_TOPIC_KEYWORDS = {
    "cloud-concepts": ("cloud computing", "elasticity", "scalab", "high availability", "well architected", "economies of scale"),
    "security-compliance": ("iam", "encrypt", "compliance", "shared responsibility", "mfa", "guardduty", "kms", "inspector", "waf"),
    "technology-services": ("ec2", "s3", "lambda", "vpc", "rds", "dynamodb", "cloudfront", "region", "availability zone", "ebs"),
    "billing-pricing-support": ("pricing", "billing", "cost", "reserved", "savings plan", "support plan", "budgets", "trusted advisor"),
}


def service_tags(record: dict) -> list[str]:
    return list(record.get("services") or [])


def suggest_topic(record: dict) -> str | None:
    """Best keyword match for a record, labeled as a suggestion by the caller. None when no keyword hits."""
    text = " " + norm_key(record.get("question", "") + " " + " ".join(o["text"] for o in record.get("options", []))) + " "
    best, best_hits = None, 0
    for topic, words in _TOPIC_KEYWORDS.items():
        hits = sum(1 for w in words if f" {w} " in text or (len(w) > 6 and w in text))
        if hits > best_hits:
            best, best_hits = topic, hits
    return best


def classification_summary(records: list[dict]) -> dict:
    """Counts only: how many records carry a source domain/task and how suggestions distribute for the rest."""
    unclassified = [r for r in records if not r.get("domainId")]
    suggestions: dict[str, int] = {}
    for r in unclassified:
        topic = suggest_topic(r) or "no-suggestion"
        suggestions[topic] = suggestions.get(topic, 0) + 1
    return {
        "records": len(records),
        "withDomainId": len(records) - len(unclassified),
        "withTaskId": sum(1 for r in records if r.get("taskId")),
        "withServices": sum(1 for r in records if r.get("services")),
        "unclassified": len(unclassified),
        "suggestedTopicsForUnclassified": dict(sorted(suggestions.items())),
    }
