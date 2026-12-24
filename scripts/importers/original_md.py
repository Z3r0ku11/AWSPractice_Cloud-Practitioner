"""Adapter for the original Jekyll practice exams (practice-exam/practice-exam-N.md)."""
from __future__ import annotations

import re
from pathlib import Path

from .common import REPO_ROOT, build_record, clean_line

CERT = "clf-c02"
_Q_RE = re.compile(r"^\s*(\d+)\.\s+(\S.*?)\s*$")
_OPT_RE = re.compile(r"^\s*-\s+([A-H])\.\s+(\S.*?)\s*$")
_ANS_RE = re.compile(r"^\s*correct\s+answers?\s*:\s*(.*?)\s*$", re.I)
_EXPL_LABEL_RE = re.compile(r"^\s*explanation\s*:\s*", re.I)


def parse_answer_letters(raw: str) -> list[str]:
    """'D', 'B, E', 'AC', 'A and C', 'B,E' -> list of uppercase letters; [] when unparseable."""
    s = re.sub(r"\band\b", ",", raw.strip(), flags=re.I)
    s = re.sub(r"[\s,&/]+", "", s)
    if not s or not re.fullmatch(r"[A-Ha-h]+", s):
        return []
    return list(s.upper())


def _finish(cur: dict | None, out: list[dict], file_label: str) -> None:
    if cur is None:
        return
    letters = cur["answer"]
    out.append(
        build_record(
            certification_id=CERT,
            source="original",
            orig_id=f"exam{cur['exam']}-q{cur['number']}",
            question=cur["question"],
            options=cur["options"],
            correct_letters=letters,
            question_type="multiple" if len(letters) > 1 else "single",
            explanation="\n".join(cur["explanation"]) or None,
            file=file_label,
            location=f"question {cur['number']}",
        )
    )


def parse_exam_text(text: str, exam_number: int, file_label: str) -> list[dict]:
    out: list[dict] = []
    cur: dict | None = None
    in_block = False
    for line in text.splitlines():
        if in_block:
            if "</details" in line:
                in_block = False
                continue
            m = _ANS_RE.match(line)
            if m and cur is not None and not cur["answer"]:
                cur["answer"] = parse_answer_letters(m.group(1))
                continue
            body = _EXPL_LABEL_RE.sub("", line).strip()
            if body and cur is not None:
                cur["explanation"].append(clean_line(body) if not body.startswith("-") else body)
            continue
        if re.match(r"^\s*<details", line):
            in_block = True
            continue
        m = _Q_RE.match(line)
        if m:
            _finish(cur, out, file_label)
            cur = {
                "exam": exam_number,
                "number": int(m.group(1)),
                "question": m.group(2),
                "options": [],
                "answer": [],
                "explanation": [],
            }
            continue
        if cur is None or not line.strip():
            continue
        m = _OPT_RE.match(line)
        if m:
            cur["options"].append(m.group(2))
            continue
        extra = re.sub(r"<br\s*/?>", " ", line).strip()
        if extra:
            if cur["options"]:
                cur["options"][-1] += " " + extra
            else:
                cur["question"] += " " + extra
    _finish(cur, out, file_label)
    return out


def import_original(repo_root: Path = REPO_ROOT) -> list[dict]:
    files = sorted(
        (repo_root / "practice-exam").glob("practice-exam-*.md"),
        key=lambda p: int(re.search(r"(\d+)", p.stem.split("exam-")[-1]).group(1)),
    )
    records: list[dict] = []
    for path in files:
        n = int(path.stem.rsplit("-", 1)[-1])
        records.extend(parse_exam_text(path.read_text(encoding="utf-8"), n, f"practice-exam/{path.name}"))
    return records
