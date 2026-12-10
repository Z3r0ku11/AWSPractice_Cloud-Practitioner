"""es-419 catalog tooling. Counts only in reports; never writes question text outside the translation sources.
Sources of truth: question-bank/i18n/es-419/<bank>/*.json  ({"questions": {id: {"question", "options": {optId: text}, "explanation"}}}).
DISABLED since Sprint 03 (Spanish-first): every command needs --enable (or CPH_TRANSLATION_ENABLED=yes), otherwise it exits 2.
Usage (add --enable):
  python scripts/i18n_catalog.py status [--bank pmp-2026]          coverage per bank (counts)
  python scripts/i18n_catalog.py export --bank B --limit N [--out F]  next N untranslated originals (work file for the translator)
  python scripts/i18n_catalog.py build [--bank B]                  merge sources into app/public/data/i18n/es-419/<bank>.json
The built catalog contains only entries that match a published question (same option ids, explanation null iff null).
The app enables es-419 for a bank only when the catalog covers every question, so a partial build is safe.
"""
from __future__ import annotations
import argparse
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from validators import lifecycle  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "app" / "public" / "data"
SOURCES = ROOT / "question-bank" / "i18n" / "es-419"
BANKS = ["pmp-2026", "aif-c01", "clf-c02", "saa-c03"]


ENABLE_ENV = "CPH_TRANSLATION_ENABLED"
DISABLED_MESSAGE = ("translation tooling is disabled (Sprint 03 Spanish-first): pass --enable or set "
                    f"{ENABLE_ENV}=yes to run it")
def translation_enabled(argv: list[str]) -> bool:
    """Legacy es-419 translation tooling runs only with an explicit --enable flag or CPH_TRANSLATION_ENABLED=yes."""
    return "--enable" in argv or os.environ.get(ENABLE_ENV) == "yes"
def load_bank(bank: str) -> list[dict]:
    """Questions of the legacy bank, read from question-bank/ through the lifecycle manifest (public copies are gone)."""
    entry = next(e for e in lifecycle.load_lifecycle() if e["bankId"] == bank)
    return json.loads((ROOT / entry["path"]).read_text(encoding="utf-8"))["questions"]


def load_sources(bank: str) -> dict[str, dict]:
    merged: dict[str, dict] = {}
    for path in sorted((SOURCES / bank).glob("*.json")):
        merged.update(json.loads(path.read_text(encoding="utf-8")).get("questions", {}))
    return merged


def entry_ok(q: dict, e: dict | None) -> bool:
    if not isinstance(e, dict) or not str(e.get("question", "")).strip():
        return False
    if (q["explanation"] is None) != (e.get("explanation") is None):
        return False
    if q["explanation"] is not None and not str(e["explanation"]).strip():
        return False
    opts = e.get("options") or {}
    return all(str(opts.get(o["id"], "")).strip() for o in q["options"])


def coverage(bank: str) -> dict:
    qs, src = load_bank(bank), load_sources(bank)
    done = sum(1 for q in qs if entry_ok(q, src.get(q["questionId"])))
    stale = sum(1 for k in src if k not in {q["questionId"] for q in qs})
    return {"bank": bank, "questions": len(qs), "translated": done, "missing": len(qs) - done, "staleSourceEntries": stale,
            "complete": done == len(qs) and len(qs) > 0}


def cmd_status(banks: list[str]) -> None:
    for b in banks:
        print(json.dumps(coverage(b)))


def cmd_export(bank: str, limit: int, out: Path | None) -> None:
    src = load_sources(bank)
    todo = [q for q in load_bank(bank) if not entry_ok(q, src.get(q["questionId"]))][:limit]
    work = {"bank": bank, "language": "es-419", "questions": {
        q["questionId"]: {"question": q["question"], "options": {o["id"]: o["text"] for o in q["options"]},
                          "explanation": q["explanation"]} for q in todo}}
    text = json.dumps(work, ensure_ascii=False, indent=1)
    if out:
        out.write_text(text, encoding="utf-8")
        print(f"{len(todo)} entries written to {out}")
    else:
        print(text)


def cmd_build(banks: list[str]) -> None:
    target = PUBLIC / "i18n" / "es-419"
    for b in banks:
        qs, src = load_bank(b), load_sources(b)
        good = {q["questionId"]: src[q["questionId"]] for q in qs if entry_ok(q, src.get(q["questionId"]))}
        cov = coverage(b)
        if not good:
            (target / f"{b}.json").unlink(missing_ok=True)
            print(f"{b}: 0 entries, no catalog written")
            continue
        target.mkdir(parents=True, exist_ok=True)
        data = {"certificationId": b, "language": "es-419", "questions": {
            k: {"question": v["question"], "options": v["options"], "explanation": v["explanation"]} for k, v in good.items()}}
        (target / f"{b}.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"{b}: {len(good)}/{cov['questions']} entries, complete={cov['complete']}")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("cmd", choices=["status", "export", "build"])
    ap.add_argument("--bank", choices=BANKS)
    ap.add_argument("--limit", type=int, default=20)
    ap.add_argument("--out", type=Path)
    ap.add_argument("--enable", action="store_true", help="required: the translation tooling is disabled by default")
    if not translation_enabled(sys.argv[1:]):
        print(DISABLED_MESSAGE, file=sys.stderr)
        return 2
    a = ap.parse_args()
    banks = [a.bank] if a.bank else BANKS
    if a.cmd == "status":
        cmd_status(banks)
    elif a.cmd == "build":
        cmd_build(banks)
    else:
        if not a.bank:
            ap.error("--bank is required for export")
        cmd_export(a.bank, a.limit, a.out)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
