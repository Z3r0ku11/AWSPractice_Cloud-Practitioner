"""awsPractice importer (YAML, safe_load only). Answers are option text; '##' separates several."""
from __future__ import annotations

import re
from pathlib import Path

import yaml

from .common import SOURCES_ROOT, build_record, clean_line

CERT = "clf-c02"


def convert_entry(entry: dict, file_stem: str, number: int, file_label: str) -> dict:
    options = [str(o) for o in entry.get("options") or []]
    answer = entry.get("answer")
    parts = [clean_line(p) for p in str(answer if answer is not None else "").split("##")]
    parts = [p for p in parts if p]
    texts = [clean_line(o) for o in options]
    letters: list[str] = []
    for part in parts:
        match = next((i for i, t in enumerate(texts) if t == part and chr(ord("A") + i) not in letters), None)
        if match is None:
            letters = []  # an answer that is not an option makes the record invalid; do not guess
            break
        letters.append(chr(ord("A") + match))
    documented = entry.get("source")
    return build_record(
        certification_id=CERT,
        source="awsPractice",
        orig_id=f"{file_stem}-q{number}",
        question=entry.get("question", ""),
        options=options,
        correct_letters=letters,
        question_type="multiple" if len(parts) > 1 else "single",
        explanation=entry.get("info"),
        file=file_label,
        location=f"question {number}",
        documented_source=str(documented).strip() if documented else None,
    )


def import_awspractice(root: Path = SOURCES_ROOT) -> list[dict]:
    folder = root / "awsPractice" / "app" / "config"
    files = sorted(folder.glob("exam_*.y*ml"), key=lambda p: int(re.search(r"(\d+)", p.stem).group(1)))
    records: list[dict] = []
    for path in files:
        data = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
        for n, entry in enumerate(data.get("questions") or [], start=1):
            records.append(convert_entry(entry, path.stem, n, f"app/config/{path.name}"))
    return records
