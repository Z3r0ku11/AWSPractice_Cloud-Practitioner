"""PMP 2026 data: authored questions, the verified ECO structure and a metadata probe of candidate repositories.

The ECO structure (domains, tasks, enabler counts) lives in question-bank/pmi/pmp-2026/eco-skeleton.json. It was
counted from PMI's public ECO document, so this module only loads it. Task titles and enabler summaries are
own-wording paraphrases. No question is imported from third-party repositories (see
question-bank/reports/pmp-sources.json); PMP questions are original authored items.
"""
from __future__ import annotations
import json
import urllib.error
import urllib.request
from .ai_original import import_ai_original
from .common import REPO_ROOT
CERT = "pmp-2026"
SKELETON_PATH = REPO_ROOT / "question-bank" / "pmi" / "pmp-2026" / "eco-skeleton.json"
CANDIDATES = (
    "Sviless/pmp-2026-study-hub",
    "Aristote-code/pmp-2026-practice-simulator",
    "Certilum/free-certification-practice-questions",
)
def import_pmp() -> list[dict]:
    """Original authored PMP records (question-bank/authored/pmp-2026). Third-party candidates are not imported."""
    return import_ai_original(CERT)
def build_skeleton() -> dict:
    """The verified ECO structure, read from the repository (never regenerated from the brief)."""
    return json.loads(SKELETON_PATH.read_text(encoding="utf-8"))
def probe_candidates(timeout: float = 10.0) -> dict:
    """Read-only HTTPS GET of repository metadata. Returns counts/metadata only, never question text."""
    results = []
    reachable = 0
    for full_name in CANDIDATES:
        url = f"https://api.github.com/repos/{full_name}"
        req = urllib.request.Request(url, headers={"User-Agent": "cph-probe", "Accept": "application/vnd.github+json"})
        entry: dict = {"repository": full_name}
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:  # noqa: S310 (fixed https URL)
                meta = json.loads(resp.read().decode("utf-8"))
            lic = meta.get("license") or {}
            entry.update(
                {
                    "reachable": True,
                    "licenseSpdx": lic.get("spdx_id"),
                    "pushedAt": meta.get("pushed_at"),
                    "archived": meta.get("archived"),
                    "defaultBranch": meta.get("default_branch"),
                }
            )
            reachable += 1
        except (urllib.error.URLError, TimeoutError, OSError, ValueError) as exc:
            entry.update({"reachable": False, "error": type(exc).__name__})
        results.append(entry)
    return {"probed": len(results), "reachable": reachable, "imported": 0, "candidates": results}
