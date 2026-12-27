"""Structural validation against question-bank/schema/question.schema.json."""
from __future__ import annotations

import json
from functools import lru_cache

from jsonschema import Draft202012Validator

from importers.common import REPO_ROOT

SCHEMA_PATH = REPO_ROOT / "question-bank" / "schema" / "question.schema.json"


@lru_cache(maxsize=1)
def get_validator() -> Draft202012Validator:
    return Draft202012Validator(json.loads(SCHEMA_PATH.read_text(encoding="utf-8")))


def schema_errors(record: dict) -> list[str]:
    """Return error locations with the failing validator keyword. No instance values are included."""
    errors = sorted(get_validator().iter_errors(record), key=lambda e: list(map(str, e.absolute_path)))
    return ["/".join(map(str, e.absolute_path)) + f":{e.validator}" for e in errors]
