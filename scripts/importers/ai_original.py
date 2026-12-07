"""Importer for original AI-authored questions (question-bank/authored/<cert>/).

Authoring format (one JSON file per domain batch, ``{"domain": "D1", "questions": [...]}``):
  id   batch-unique id, e.g. "d1-001"        t    task statement id, e.g. "1.1"
  q    question text                          o    options, the correct ones FIRST
  m    number of correct options (default 1)  w    one reason per wrong option, same order as o[m:]
  e    why the correct option(s) are right    s    service names     r    reference keys (references.json)
  df   e | m | h (easy, medium, hard)
  a    p | a | h development approach (predictive, adaptive, hybrid), optional
  en   ECO enabler numbers (1-based, within the task) the item addresses, optional
A batch may set "task" once; items then inherit it. When references.json holds an "eco-<taskId>" key (PMP), it is
added to the grounding references automatically.
Option order is shuffled deterministically per id so answer positions are balanced.
When question-bank/reports/pmp-id-positions.json exists for the certification (PMP), the ids listed there keep their
``shuffled_order`` positions forever (learner progress stores option ids). Single-answer items NOT in that file are placed by
``balanced_order``: the correct option goes to the letter with the lowest running count (the frozen letters plus the new items
handled so far, in id order), ties broken by a hash of the id. Adding new items can therefore move the positions of other
NEW items that were never published; it never moves a frozen id.
Review decisions live in reviews.json and are written by a pass separate from the authoring pass.
"""
from __future__ import annotations
import hashlib
import json
import random
import re
from collections import Counter
from pathlib import Path

from .common import REPO_ROOT, build_record, clean_block, clean_line, letter

SOURCE = "ai-original"
AUTHORED_ROOT = REPO_ROOT / "question-bank" / "authored"
GENERATOR = "kiro-agent-authoring-pass"
FROZEN_POSITIONS = REPO_ROOT / "question-bank" / "reports" / "pmp-id-positions.json"
DIFFICULTY = {"e": "easy", "m": "medium", "h": "hard"}
APPROACH = {"p": "predictive", "a": "adaptive", "h": "hybrid"}


def load_references(cert: str, root: Path = AUTHORED_ROOT) -> dict[str, str]:
    return json.loads((root / cert / "references.json").read_text(encoding="utf-8"))["references"]


def load_reviews(cert: str, root: Path = AUTHORED_ROOT) -> dict:
    path = root / cert / "reviews.json"
    if not path.exists():
        return {"reviewer": None, "reviewedAt": None, "decisions": {}}
    return json.loads(path.read_text(encoding="utf-8"))


def shuffled_order(item_id: str, n: int) -> list[int]:
    """Deterministic permutation of range(n), seeded by the item id."""
    rng = random.Random(int(hashlib.sha256(item_id.encode("utf-8")).hexdigest()[:16], 16))
    order = list(range(n))
    rng.shuffle(order)
    return order


def load_frozen_positions(cert: str, path: Path | None = None) -> dict[str, list[str]]:
    """questionId -> correct letters of items whose option positions must never move. Empty when no file exists."""
    path = path or FROZEN_POSITIONS
    if not path.exists():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    if data.get("certificationId") != cert:
        return {}
    return {k: list(v) for k, v in data.get("positions", {}).items()}


def balanced_order(item_id: str, n: int, counts: dict[str, int]) -> list[int]:
    """Permutation of range(n) that puts option 0 (the correct one) on the least used letter among A-D.

    ``counts`` maps letter to how many single-answer items already have it as the correct answer. Ties are
    broken by a hash of the id, so the result is deterministic. The other options keep the order of ``shuffled_order``.
    """
    candidates = [letter(i) for i in range(min(n, 4))]
    low = min(counts.get(c, 0) for c in candidates)
    tied = [c for c in candidates if counts.get(c, 0) == low]
    target_letter = min(tied, key=lambda c: hashlib.sha256(f"{item_id}:{c}".encode("utf-8")).hexdigest())
    target = candidates.index(target_letter)
    rest = [i + 1 for i in shuffled_order(item_id, n - 1)]
    order = rest[:target] + [0] + rest[target:]
    return order


def record_id(cert: str, authoring_id: str) -> str:
    """questionId that ``build_record`` assigns to an authored item."""
    return f"{cert}-{SOURCE}-" + re.sub(r"[^A-Za-z0-9._-]+", "-", authoring_id)


def compose_explanation(item: dict, correct_n: int) -> str:
    wrong = item["o"][correct_n:]
    head = "Correct answer: " if correct_n == 1 else "Correct answers: "
    right = "; ".join(clean_line(o) for o in item["o"][:correct_n])
    lines = [f"{head}{right}", clean_block(item["e"]), "Why the other options are wrong:"]
    lines += [f"- {clean_line(opt)}: {clean_block(why)}" for opt, why in zip(wrong, item["w"])]
    return "\n".join(lines)


def convert_item(cert: str, domain: str, item: dict, file_label: str, refs: dict[str, str], review: dict | None,
                 reviewer: str | None, reviewed_at: str | None, generated_at: str | None,
                 order: list[int] | None = None) -> dict:
    correct_n = int(item.get("m", 1))
    order = order or shuffled_order(f"{cert}-{item['id']}", len(item["o"]))
    options = [item["o"][i] for i in order]
    correct_letters = sorted(letter(pos) for pos, i in enumerate(order) if i < correct_n)
    rec = build_record(
        certification_id=cert,
        source=SOURCE,
        orig_id=item["id"],
        question=item["q"],
        options=options,
        correct_letters=correct_letters,
        question_type="multiple" if correct_n > 1 else "single",
        explanation=compose_explanation(item, correct_n),
        domain_id=domain,
        task_id=item.get("t"),
        difficulty=DIFFICULTY.get(item.get("df")),
        services=item.get("s") or [],
        file=file_label,
        location=None,
        last_verified=None,
    )
    if cert == "pmp-2026":
        rec["license"]["notes"] = ("Original educational question written by an AI authoring pass, grounded in the PMI Examination Content Outline "
                                   "and PMBOK Guide 8th edition (concepts only, no reproduced text). Licence for authored content is pending owner decision.")
    task_id = item.get("t")
    keys = list(item["r"])
    if task_id and f"eco-{task_id}" in refs and f"eco-{task_id}" not in keys:
        keys.insert(0, f"eco-{task_id}")
    rec["developmentApproach"] = APPROACH.get(item.get("a"))
    rec["enablerIds"] = [f"{task_id}-e{int(n):02d}" for n in item.get("en", [])] if task_id else []
    rec["origin"] = {
        "type": "ai-generated",
        "generator": GENERATOR,
        "generatedAt": generated_at,
        "groundingReferences": [refs[k] for k in keys],
    }
    if review and review.get("status") in ("approved", "rejected"):
        rec["technicalReview"] = {
            "status": review["status"],
            "reviewer": reviewer,
            "reviewedAt": reviewed_at,
            "answersChecked": bool(review.get("answersChecked")),
            "distractorsChecked": bool(review.get("distractorsChecked")),
            "notes": review.get("notes"),
        }
        if review["status"] == "approved" and review.get("answersChecked") and review.get("distractorsChecked"):
            rec["validationStatus"]["technical"] = "ai-reviewed"
    else:
        rec["technicalReview"] = {"status": "pending", "reviewer": None, "reviewedAt": None,
                                  "answersChecked": None, "distractorsChecked": None, "notes": None}
    return rec


def import_ai_original(cert: str, root: Path = AUTHORED_ROOT, frozen: dict[str, list[str]] | None = None) -> list[dict]:
    folder = root / cert
    if not folder.exists():
        return []
    refs = load_references(cert, root)
    reviews = load_reviews(cert, root)
    decisions = reviews.get("decisions", {})
    frozen = load_frozen_positions(cert) if frozen is None else frozen
    batches: list[tuple[dict, str, dict]] = []
    for path in sorted(folder.glob("d[0-9]-*.json")):
        batch = json.loads(path.read_text(encoding="utf-8"))
        label = f"question-bank/authored/{cert}/{path.name}"
        for item in batch["questions"]:
            if batch.get("task") and not item.get("t"):
                item = {**item, "t": batch["task"]}
            batches.append((batch, label, item))
    orders: dict[str, list[int]] = {}
    if frozen:
        counts = Counter(letters[0] for letters in frozen.values() if len(letters) == 1)
        new_singles = [item for _, _, item in batches
                       if record_id(cert, item["id"]) not in frozen and int(item.get("m", 1)) == 1]
        for item in sorted(new_singles, key=lambda it: it["id"]):
            order = balanced_order(f"{cert}-{item['id']}", len(item["o"]), counts)
            orders[item["id"]] = order
            counts[letter(order.index(0))] += 1
    records: list[dict] = []
    for batch, label, item in batches:
        records.append(
            convert_item(cert, batch["domain"], item, label, refs, decisions.get(item["id"]),
                         reviews.get("reviewer"), reviews.get("reviewedAt"), batch.get("generatedAt"),
                         order=orders.get(item["id"]))
        )
    return records
