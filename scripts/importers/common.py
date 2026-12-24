"""Shared helpers for the question importers.

Importers only copy what the source states. Anything absent stays ``None``/empty.
"""
from __future__ import annotations

import hashlib
import os
import re
import unicodedata
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
SOURCES_ROOT = Path(os.environ.get("CPH_SOURCES_ROOT", r"C:\AWSPractice\AWSQuestionSources"))
QUARANTINE_ROOT = Path(os.environ.get("CPH_QUARANTINE_DIR", r"C:\AWSPractice\quarantine"))
CONTENT_VERSION = "1.0.0"
LANGUAGE = "en"

# Source metadata mirrors question-bank/licenses/SOURCES.md.
SOURCE_META = {
    "original": {
        "commit": "91ae6cd",
        "spdx": "MIT",
        "holder": "kananinirav",
        "notes": "Repository MIT license (c) 2022. Question provenance is not documented in the repository.",
    },
    "cloudcertprep": {
        "commit": "e206b62",
        "spdx": "MIT",
        "holder": "Alex Santonastaso",
        "notes": "https://github.com/nastaso/cloudcertprep",
    },
    "aws-ccp-trainer": {
        "commit": "222f341",
        "spdx": "MIT",
        "holder": "Sem Aslier",
        "notes": "https://github.com/SemAslier/aws-ccp-trainer. Extracted by static JSON parsing, no JS executed.",
    },
    "ai-original": {
        "commit": "authored-in-repo",
        "spdx": "LicenseRef-CPH-original",
        "holder": "Certification Practice Hub project",
        "notes": "Original educational question written by an AI authoring pass from public AWS documentation. Licence for authored content is pending owner decision.",
    },
    "awsPractice": {
        "commit": "e26870f",
        "spdx": "MIT",
        "holder": "yiannis88",
        "notes": (
            "https://github.com/yiannis88/aws-certified-cloud-practitioner-questions_CLF_C02. "
            "Upstream README declares a mixture of original and adapted third-party questions."
        ),
    },
}

_CHOOSE_RE = re.compile(r"\(?\s*\b(?:choose|select)\s+(?:two|three|four|\d)\b[^)\n]*\)?\.?", re.I)
_NUMBER_WORDS = {"two": 2, "three": 3, "four": 4}


def clean_line(text: object) -> str:
    """Single-line display text: NFC, no-break spaces removed, whitespace collapsed."""
    s = unicodedata.normalize("NFC", str(text)).replace("\u00a0", " ")
    return re.sub(r"\s+", " ", s).strip()


def clean_block(text: object) -> str:
    """Multi-line display text: NFC, trailing spaces trimmed, newlines kept."""
    s = unicodedata.normalize("NFC", str(text)).replace("\u00a0", " ").replace("\r\n", "\n").replace("\r", "\n")
    return "\n".join(line.rstrip() for line in s.split("\n")).strip()


def norm_key(text: object) -> str:
    """Comparison key: NFKC, casefolded, punctuation removed, whitespace collapsed."""
    s = unicodedata.normalize("NFKC", str(text)).casefold()
    s = re.sub(r"[^\w\s]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def strip_choose_clause(text: str) -> str:
    """Remove a '(Choose TWO)' style clause so sources that dropped it still match."""
    return _CHOOSE_RE.sub(" ", text)


def expected_choice_count(question: str) -> int | None:
    m = re.search(r"\b(?:choose|select)\s+(two|three|four|\d)\b", question, re.I)
    if not m:
        return None
    token = m.group(1).lower()
    return _NUMBER_WORDS.get(token) or int(token)


def letter(index: int) -> str:
    return chr(ord("A") + index)


def short_hash(*parts: str, length: int = 12) -> str:
    return hashlib.sha256("\x1f".join(parts).encode("utf-8")).hexdigest()[:length]


def build_record(
    *,
    certification_id: str,
    source: str,
    orig_id: str | None,
    question: str,
    options: list[str],
    correct_letters: list[str],
    question_type: str,
    explanation: str | None = None,
    domain_id: str | None = None,
    task_id: str | None = None,
    difficulty: str | None = None,
    services: list[str] | None = None,
    file: str | None = None,
    location: str | None = None,
    last_verified: str | None = None,
    documented_source: str | None = None,
    unsupported_type: str | None = None,
) -> dict:
    meta = SOURCE_META[source]
    q_text = clean_line(question)
    opts = [{"id": letter(i), "text": clean_line(t)} for i, t in enumerate(options)]
    ident = orig_id if orig_id else short_hash(q_text, *[o["text"] for o in opts])
    ident = re.sub(r"[^A-Za-z0-9._-]+", "-", str(ident))
    ref = {
        "source": source,
        "originalId": orig_id,
        "file": file,
        "location": location,
        "sourceCommit": meta["commit"],
        "license": meta["spdx"],
        "holder": meta["holder"],
    }
    if documented_source:
        ref["documentedSource"] = documented_source
    if unsupported_type:
        ref["sourceQuestionType"] = unsupported_type
    return {
        "questionId": f"{certification_id}-{source}-{ident}",
        "certificationId": certification_id,
        "domainId": domain_id,
        "taskId": task_id,
        "enablerIds": [],
        "question": q_text,
        "options": opts,
        "correctAnswers": list(correct_letters),
        "questionType": question_type,
        "explanation": clean_block(explanation) if explanation and clean_block(explanation) else None,
        "difficulty": difficulty,
        "developmentApproach": None,
        "services": [clean_line(s) for s in (services or []) if clean_line(s)],
        "sourceReferences": [ref],
        "license": {"spdx": meta["spdx"], "holder": meta["holder"], "notes": meta["notes"]},
        "sourceCommit": meta["commit"],
        "sourceLastVerified": last_verified or None,
        "validationStatus": {"structural": "pending", "technical": "unverified"},
        "publicationStatus": "pending",
        "language": LANGUAGE,
        "contentVersion": CONTENT_VERSION,
    }


def ensure_unique_ids(records: list[dict]) -> None:
    """Suffix colliding questionIds (in input order) so ids stay unique and stable."""
    seen: dict[str, int] = {}
    for rec in records:
        qid = rec["questionId"]
        n = seen.get(qid, 0)
        seen[qid] = n + 1
        if n:
            rec["questionId"] = f"{qid}-dup{n}"
