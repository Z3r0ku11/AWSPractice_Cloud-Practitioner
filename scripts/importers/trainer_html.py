"""aws-ccp-trainer importer. The question bank is a JSON blob in index.html.

The blob is located with a regex and parsed with json.loads. No JavaScript is executed.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

from .common import SOURCES_ROOT, build_record

CERT = "clf-c02"
# The source states "difficulty-3 = the domain's toughest"; 1..3 map onto easy/medium/hard.
_DIFFICULTY = {1: "easy", 2: "medium", 3: "hard"}
_BANK_RE = re.compile(r"<script\b[^>]*\bid\s*=\s*[\"']bank[\"'][^>]*>(.*?)</script>", re.S | re.I)


def extract_bank(html: str) -> dict:
    m = _BANK_RE.search(html)
    if not m:
        raise ValueError("bank script element not found")
    return json.loads(m.group(1))


def convert_entry(entry: dict) -> dict:
    choices = [str(c) for c in entry.get("choices") or []]
    idx = entry.get("answer") or []
    letters = [chr(ord("A") + i) if isinstance(i, int) and 0 <= i < len(choices) else str(i) for i in idx]
    qtype = {"single": "single", "multi": "multiple", "multiple": "multiple"}.get(
        entry.get("type"), "multiple" if len(idx) > 1 else "single"
    )
    domain = entry.get("domain")
    task = entry.get("task")
    return build_record(
        certification_id=CERT,
        source="aws-ccp-trainer",
        orig_id=str(entry["id"]) if entry.get("id") is not None else None,
        question=entry.get("stem", ""),
        options=choices,
        correct_letters=letters,
        question_type=qtype,
        explanation=entry.get("explanation"),
        domain_id=f"D{domain}" if domain not in (None, "") else None,
        task_id=str(task).strip() if task not in (None, "") else None,
        difficulty=_DIFFICULTY.get(entry.get("difficulty")),
        services=[str(s) for s in entry.get("services") or []],
        file="index.html",
        location="script#bank",
    )


def import_trainer(root: Path = SOURCES_ROOT) -> list[dict]:
    html = (root / "aws-ccp-trainer" / "index.html").read_text(encoding="utf-8")
    bank = extract_bank(html)
    return [convert_entry(q) for q in bank.get("questions", [])]
