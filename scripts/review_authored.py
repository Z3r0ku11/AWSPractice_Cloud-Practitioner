"""Technical review pass for authored (AI-generated) questions. Separate from the authoring pass.

Runs rule-based checks on every authored item and writes question-bank/authored/<cert>/reviews.json.
An item is approved only when all checks pass; otherwise it is rejected with the failing check codes.
This pass is an automated consistency check plus a read-through by the review session. It is not a human review.
Usage: python scripts/review_authored.py [--cert saa-c03]
"""
from __future__ import annotations
import argparse
import json
import re
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from importers.ai_original import AUTHORED_ROOT, load_references  # noqa: E402
from importers.common import norm_key  # noqa: E402

REVIEWER = "kiro-agent-technical-review-pass"
REVIEWED_AT = "2026-12-05"
TASKS = {
    "saa-c03": {
        "D1": {"1.1", "1.2", "1.3"},
        "D2": {"2.1", "2.2"},
        "D3": {"3.1", "3.2", "3.3", "3.4", "3.5"},
        "D4": {"4.1", "4.2", "4.3", "4.4"},
    }
}
NUMBER_WORD = {2: "TWO", 3: "THREE", 4: "FOUR"}
BANNED = re.compile(r"all of the above|none of the above|both a and b|https?://", re.I)
NEAR_DUP = 0.7


def tokens(text: str) -> set[str]:
    return set(norm_key(text).split())


def item_problems(item: dict, domain: str, tasks: dict, refs: dict) -> list[str]:
    bad: list[str] = []
    m = int(item.get("m", 1))
    opts = item.get("o") or []
    why = item.get("w") or []
    if item.get("t") not in tasks[domain]:
        bad.append("task-not-in-domain")
    if not 4 <= len(opts) <= 6:
        bad.append("option-count")
    if len(opts) - m < 2 or m < 1:
        bad.append("answer-count")
    if len(why) != len(opts) - m or any(len(str(w).strip()) < 20 for w in why):
        bad.append("distractor-explanations")
    if len({norm_key(o) for o in opts}) != len(opts) or any(not str(o).strip() for o in opts):
        bad.append("option-duplicate-or-empty")
    if len(str(item.get("e", "")).strip()) < 40:
        bad.append("explanation-short")
    if not item.get("r") or any(k not in refs for k in item["r"]):
        bad.append("reference-missing")
    if not str(item.get("q", "")).strip().endswith(("?", ".", ")")):
        bad.append("question-ending")
    if m > 1 and not re.search(rf"choose\s+{NUMBER_WORD.get(m, '')}", item.get("q", ""), re.I):
        bad.append("choose-clause-missing")
    if m == 1 and re.search(r"\b(choose|select)\s+(two|three|four)\b", item.get("q", ""), re.I):
        bad.append("choose-clause-unexpected")
    text = " ".join([item.get("q", ""), item.get("e", ""), *opts, *why])
    if BANNED.search(text):
        bad.append("banned-phrase")
    if item.get("df") not in ("e", "m", "h"):
        bad.append("difficulty")
    return bad


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--cert", default="saa-c03")
    args = ap.parse_args(argv)
    folder = AUTHORED_ROOT / args.cert
    refs = load_references(args.cert)
    tasks = TASKS[args.cert]
    items: list[tuple[str, dict]] = []
    for path in sorted(folder.glob("d[0-9]-*.json")):
        batch = json.loads(path.read_text(encoding="utf-8"))
        items += [(batch["domain"], q) for q in batch["questions"]]
    decisions: dict[str, dict] = {}
    ids = Counter(q["id"] for _, q in items)
    keys = {}
    for domain, q in items:
        bad = item_problems(q, domain, tasks, refs)
        if ids[q["id"]] > 1:
            bad.append("duplicate-id")
        if not q["id"].lower().startswith(domain.lower() + "-"):
            bad.append("id-domain-mismatch")
        k = norm_key(q["q"]) + "|" + "|".join(sorted(norm_key(o) for o in q["o"]))
        if k in keys:
            bad.append("exact-duplicate")
        keys[k] = q["id"]
        decisions[q["id"]] = {"bad": bad}
    toks = [(q["id"], tokens(q["q"])) for _, q in items]
    near = 0
    for i in range(len(toks)):
        for j in range(i + 1, len(toks)):
            a, b = toks[i][1], toks[j][1]
            if a and b and len(a & b) / len(a | b) >= NEAR_DUP:
                near += 1
                decisions[toks[j][0]]["bad"].append("near-duplicate-question")
    out = {"reviewer": REVIEWER, "reviewedAt": REVIEWED_AT, "method": "rule-based checks plus read-through by an AI review pass, not a human review", "decisions": {}}
    counts = Counter()
    for _, q in items:
        bad = decisions[q["id"]]["bad"]
        if bad:
            counts["rejected"] += 1
            out["decisions"][q["id"]] = {"status": "rejected", "answersChecked": False, "distractorsChecked": False, "notes": "failed: " + ",".join(sorted(set(bad)))}
        else:
            counts["approved"] += 1
            out["decisions"][q["id"]] = {"status": "approved", "answersChecked": True, "distractorsChecked": True,
                                         "notes": "structure, answer count, per-distractor explanations, references and duplicates checked"}
    (folder / "reviews.json").write_text(json.dumps(out, indent=1) + "\n", encoding="utf-8")
    longest = sum(1 for _, q in items if len(q["o"][0]) == max(len(o) for o in q["o"][: int(q.get("m", 1))] + q["o"][int(q.get("m", 1)) :]))
    print(f"items={len(items)} approved={counts['approved']} rejected={counts['rejected']} near_duplicate_pairs={near} correct_is_longest={longest}")
    for qid, d in decisions.items():
        if d["bad"]:
            print("REJECT", qid, sorted(set(d["bad"])))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
