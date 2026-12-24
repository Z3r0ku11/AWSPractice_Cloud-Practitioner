"""Registry of owner-identified Spanish sources. Research and incorporation are separate.

question-bank/governance/sources.json lists each source per certification.
Research (inspect public files, count, evaluate technically) needs no approval and no license: any registered source
is researchable. Incorporation and publication need documented reuse: a source is `authorized` when it records a
license, a reuse authorization and an evidence reference. Missing or uncertain permissions leave the source
`registered` (not blocked, not published); other sources keep going. `quarantined` is only an explicit decision
that a source cannot be reused. Nothing is inferred: absent fields stay null.
"""
from __future__ import annotations

import json
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
REGISTRY_PATH = REPO_ROOT / "question-bank" / "governance" / "sources.json"
STATUSES = ("registered", "authorized", "quarantined")
REQUIRED_FIELDS = ("sourceId", "certificationId", "name", "url", "language", "license", "reuseAuthorization", "status", "evidenceRef")
EVIDENCE_FIELDS = ("license", "reuseAuthorization", "evidenceRef")


class RegistryError(ValueError):
    """The source registry is invalid."""


def _present(value: object) -> bool:
    return value is not None and str(value).strip() != ""


def validate_registry(data: object) -> list[str]:
    """Problems without values. Empty list means valid."""
    if not isinstance(data, dict) or not isinstance(data.get("sources"), list):
        return ["sources:not-a-list"]
    problems, seen = [], set()
    for i, s in enumerate(data["sources"]):
        if not isinstance(s, dict):
            problems.append(f"sources/{i}:not-an-object")
            continue
        problems += [f"sources/{i}:missing-{f}" for f in REQUIRED_FIELDS if f not in s]
        if s.get("status") not in STATUSES:
            problems.append(f"sources/{i}:unknown-status")
        if s.get("language") != "es":
            problems.append(f"sources/{i}:language-not-es")
        if s.get("sourceId") in seen:
            problems.append(f"sources/{i}:duplicate-sourceId")
        seen.add(s.get("sourceId"))
    return problems


def load_registry(path: Path = REGISTRY_PATH) -> list[dict]:
    if not path.exists():
        raise RegistryError(f"source registry missing: {path.name}")
    data = json.loads(path.read_text(encoding="utf-8"))
    problems = validate_registry(data)
    if problems:
        raise RegistryError("source registry invalid: " + "; ".join(problems))
    return data["sources"]


def gate(entry: dict | None) -> str:
    """Incorporation status: 'authorized' when license, reuse authorization and evidence are all recorded;
    'quarantined' for an unregistered source, an unknown status or an explicit quarantine decision;
    otherwise 'registered' (researchable, not publishable, no manual approval needed to keep researching)."""
    if entry is None or entry.get("status") not in STATUSES or entry.get("status") == "quarantined":
        return "quarantined"
    return "authorized" if all(_present(entry.get(f)) for f in EVIDENCE_FIELDS) else "registered"


def researchable(entry: dict | None) -> bool:
    """Any registered source may be inspected, counted and evaluated, whatever its license state."""
    return entry is not None


def find(sources: list[dict], source_id: str) -> dict | None:
    return next((s for s in sources if s["sourceId"] == source_id), None)


def source_status(source_id: str, sources: list[dict] | None = None) -> str:
    return gate(find(load_registry() if sources is None else sources, source_id))


def authorized_sources(sources: list[dict] | None = None) -> set[str]:
    return {s["sourceId"] for s in (load_registry() if sources is None else sources) if gate(s) == "authorized"}


def sources_for(certification_id: str, sources: list[dict] | None = None) -> list[dict]:
    return [s for s in (load_registry() if sources is None else sources) if s["certificationId"] == certification_id]
