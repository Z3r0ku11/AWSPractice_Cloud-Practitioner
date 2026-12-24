"""Bank lifecycle manifest (ACTIVE | INACTIVE | ARCHIVED | QUARANTINE).

question-bank/governance/lifecycle.json lists every bank with its lifecycle state. Files are never moved or
deleted when a bank is deactivated; only ACTIVE banks reach the public artifact. An unknown or missing state
is an error. Counts come from the real bank files (verify_counts), not from the manifest alone.
"""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

from jsonschema import Draft202012Validator

REPO_ROOT = Path(__file__).resolve().parents[2]
MANIFEST_PATH = REPO_ROOT / "question-bank" / "governance" / "lifecycle.json"
SCHEMA_PATH = REPO_ROOT / "question-bank" / "schema" / "lifecycle.schema.json"
STATES = ("ACTIVE", "INACTIVE", "ARCHIVED", "QUARANTINE")


class LifecycleError(ValueError):
    """The lifecycle manifest is invalid."""


@lru_cache(maxsize=1)
def _validator() -> Draft202012Validator:
    return Draft202012Validator(json.loads(SCHEMA_PATH.read_text(encoding="utf-8")))


def validate_manifest(data: object) -> list[str]:
    """Problems (error locations and keywords only, no values). Empty list means valid."""
    problems = [
        "/".join(map(str, e.absolute_path)) + f":{e.validator}"
        for e in sorted(_validator().iter_errors(data), key=lambda e: list(map(str, e.absolute_path)))
    ]
    if problems or not isinstance(data, dict):
        return problems
    seen: set[str] = set()
    for entry in data["banks"]:
        if entry["bankId"] in seen:
            problems.append(f"banks/{entry['bankId']}:duplicate-bankId")
        seen.add(entry["bankId"])
    return problems


def load_lifecycle(path: Path = MANIFEST_PATH) -> list[dict]:
    """Return the validated bank entries. Raises LifecycleError when the manifest is missing or invalid."""
    if not path.exists():
        raise LifecycleError(f"lifecycle manifest missing: {path.name}")
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        raise LifecycleError(f"lifecycle manifest is not valid JSON: {e.msg}") from e
    problems = validate_manifest(data)
    if problems:
        raise LifecycleError("lifecycle manifest invalid: " + "; ".join(problems))
    return data["banks"]


def by_state(entries: list[dict], state: str) -> list[dict]:
    if state not in STATES:
        raise LifecycleError(f"unknown lifecycle state: {state}")
    return [e for e in entries if e["lifecycle"] == state]


def active_banks(entries: list[dict] | None = None) -> list[dict]:
    """Only ACTIVE banks may be published or offered to learners."""
    return by_state(load_lifecycle() if entries is None else entries, "ACTIVE")


def count_questions(entry: dict, repo_root: Path = REPO_ROOT) -> int | None:
    """Questions in the real files: a bank.json counts its questions, a catalog folder sums its batch files.
    None when the path does not exist."""
    target = repo_root / entry["path"]
    if target.is_file():
        return len(json.loads(target.read_text(encoding="utf-8"))["questions"])
    if target.is_dir():
        return sum(len(json.loads(p.read_text(encoding="utf-8")).get("questions", {})) for p in sorted(target.glob("*.json")))
    return None


def verify_counts(entries: list[dict], repo_root: Path = REPO_ROOT) -> list[str]:
    """Problems when a listed path is missing or its real count differs from questionCount."""
    problems = []
    for e in entries:
        real = count_questions(e, repo_root)
        if real is None:
            problems.append(f"{e['bankId']}: path missing")
        elif real != e["questionCount"]:
            problems.append(f"{e['bankId']}: manifest count differs from files")
    return problems


def total_questions(entries: list[dict], states: tuple[str, ...] = STATES) -> int:
    return sum(e["questionCount"] for e in entries if e["lifecycle"] in states)
