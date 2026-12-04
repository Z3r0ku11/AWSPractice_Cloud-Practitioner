"""Detection of invalid answer data (technical validation)."""
from __future__ import annotations

from importers.common import expected_choice_count


def answer_problems(record: dict) -> list[str]:
    """Return problem codes; an empty list means the answer data is internally consistent."""
    problems: list[str] = []
    options = record.get("options") or []
    ids = [o.get("id") for o in options]
    correct = record.get("correctAnswers") or []
    if not str(record.get("question", "")).strip():
        problems.append("empty-question")
    if any(not str(o.get("text", "")).strip() for o in options):
        problems.append("empty-option")
    if len(options) < 2:
        problems.append("too-few-options")
    if not correct:
        problems.append("no-correct-answer")
    if any(c not in ids for c in correct):
        problems.append("answer-not-in-options")
    if len(set(correct)) != len(correct):
        problems.append("duplicate-answer")
    qtype = record.get("questionType")
    if (qtype == "single" and len(correct) != 1) or (qtype == "multiple" and len(correct) < 2):
        problems.append("type-answer-count-mismatch")
    expected = expected_choice_count(str(record.get("question", "")))
    if expected is not None and expected != len(correct):
        problems.append("choose-count-mismatch")
    return problems
