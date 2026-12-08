"""PMP ids and correct letters of the first 292 authorized items must never move (learner progress stores option ids)."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from importers.ai_original import FROZEN_POSITIONS, import_ai_original  # noqa: E402
from importers.common import REPO_ROOT  # noqa: E402

BANK = REPO_ROOT / "question-bank" / "pmi" / "pmp-2026" / "bank.json"


def _frozen() -> dict[str, list[str]]:
    data = json.loads(FROZEN_POSITIONS.read_text(encoding="utf-8"))
    assert data["certificationId"] == "pmp-2026" and data["count"] == len(data["positions"]) == 292
    return data["positions"]


def _letters(path: Path) -> dict[str, list[str]]:
    return {q["questionId"]: q["correctAnswers"] for q in json.loads(path.read_text(encoding="utf-8"))["questions"]}


def test_importer_keeps_ids_and_correct_letters():
    frozen = _frozen()
    imported = {r["questionId"]: r["correctAnswers"] for r in import_ai_original("pmp-2026")}
    assert {k: imported.get(k) for k in frozen} == frozen


def test_built_bank_and_public_copy_keep_frozen_ids_and_letters():
    frozen = _frozen()
    # The public copy is no longer published (legacy PMP bank is INACTIVE); the source bank keeps ids and letters.
    letters = _letters(BANK)
    assert {k: letters.get(k) for k in frozen} == frozen, BANK.name
