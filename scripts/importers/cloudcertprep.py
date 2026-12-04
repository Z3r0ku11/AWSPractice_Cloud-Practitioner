"""cloudcertprep importer. Each certification is imported independently."""
from __future__ import annotations

import json
import re
from pathlib import Path

from .common import SOURCES_ROOT, build_record

CERTS = ("clf-c02", "aif-c01", "saa-c03")


def _domain_number(path: Path) -> int:
    return int(re.search(r"(\d+)", path.stem).group(1))


def convert_entry(cert: str, domain_n: int, entry: dict, file_label: str) -> dict:
    raw_opts = entry.get("options") or {}
    keys = sorted(raw_opts)
    answer = entry.get("answer")
    answer_list = [answer] if isinstance(answer, str) else list(answer or [])
    flag = entry.get("isMultiAnswer")
    if flag is None:
        flag = len(answer_list) > 1
    task = entry.get("taskStatement")
    task = str(task).strip() if task not in (None, "") else None
    services = entry.get("services") or []
    return build_record(
        certification_id=cert,
        source="cloudcertprep",
        orig_id=str(entry["id"]) if entry.get("id") is not None else None,
        question=entry.get("question", ""),
        options=[raw_opts[k] for k in keys],
        # option ids are re-lettered A.. in sorted key order; map source letters accordingly
        correct_letters=[chr(ord("A") + keys.index(a)) if a in keys else str(a) for a in answer_list],
        question_type="multiple" if flag else "single",
        explanation=entry.get("explanation"),
        domain_id=f"D{domain_n}",
        task_id=task,
        services=[str(s) for s in services],
        file=file_label,
        location=f"domain{domain_n}",
        last_verified=entry.get("lastVerified"),
        # ordering/matching items have no correct-answer letters and are not representable as single/multiple
        unsupported_type=entry.get("type") if entry.get("type") not in (None, "single", "multiple") else None,
    )


def import_cloudcertprep(cert: str, root: Path = SOURCES_ROOT) -> list[dict]:
    if cert not in CERTS:
        raise ValueError(f"unsupported cloudcertprep certification: {cert}")
    folder = root / "cloudcertprep" / "src" / "data" / cert
    records: list[dict] = []
    for path in sorted(folder.glob("domain*.json"), key=_domain_number):
        n = _domain_number(path)
        for entry in json.loads(path.read_text(encoding="utf-8")):
            records.append(convert_entry(cert, n, entry, f"src/data/{cert}/{path.name}"))
    return records
