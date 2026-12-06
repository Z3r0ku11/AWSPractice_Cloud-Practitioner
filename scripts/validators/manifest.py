"""Publication manifest: question ids plus a SHA-256 of each canonical record. No question text."""
from __future__ import annotations
import hashlib
import json


def record_sha256(record: dict) -> str:
    canonical = json.dumps(record, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def build_manifest(certification_id: str, records: list[dict]) -> dict:
    entries = sorted(({"questionId": r["questionId"], "sha256": record_sha256(r)} for r in records),
                     key=lambda e: e["questionId"])
    return {"certificationId": certification_id, "count": len(entries), "records": entries}
