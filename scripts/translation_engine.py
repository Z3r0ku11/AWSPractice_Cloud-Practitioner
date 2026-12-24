"""Automated es-419 translation orchestrator (batches, concurrency, checkpoints, resume, retries, quality gates).
Reuses scripts/i18n_catalog.py (bank loading, entry_ok, sources) and question-bank/i18n/es-419/glossary.md.
No provider is called by `plan`/`dry-run`/`estimate`. `run` needs --provider; Bedrock additionally needs
--authorize-bedrock AND env CPH_BEDROCK_AUTHORIZED=yes, otherwise it refuses before any client is created.
DISABLED since Sprint 03 (Spanish-first): every command needs --enable (or CPH_TRANSLATION_ENABLED=yes), otherwise it exits 2.
Usage (add --enable):
  python scripts/translation_engine.py dry-run  --bank B [--batch-size 25]
  python scripts/translation_engine.py estimate --bank B [--batch-size 25] [--price-in 0 --price-out 0]
  python scripts/translation_engine.py run --bank B --provider bedrock --authorize-bedrock --model-id M [--workers 4]
Reports contain counts only. Output batches: question-bank/i18n/es-419/<bank>/auto-NNNN.json (written only if every gate passes).
"""
from __future__ import annotations
import argparse
import json
import os
import re
import sys
import time
from abc import ABC, abstractmethod
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import i18n_catalog as cat  # noqa: E402

GLOSSARY = cat.SOURCES / "glossary.md"
DEFAULT_STATE = cat.ROOT / ".i18n-engine"


class ProviderError(Exception):
    """Transient or provider-side failure; retried."""


class BedrockNotAuthorized(RuntimeError):
    """Raised when Bedrock is used without explicit authorization."""


class TranslationProvider(ABC):
    @abstractmethod
    def translate(self, items: dict[str, dict], glossary: list[tuple[str, str]]) -> dict[str, dict]:
        """items: {id: {question, options{id:text}, explanation|None}} -> same shape in es-419."""


class BedrockProvider(TranslationProvider):
    ENV = "CPH_BEDROCK_AUTHORIZED"

    def __init__(self, model_id: str, region: str | None = None, authorized: bool = False, client=None):
        if not authorized or os.environ.get(self.ENV) != "yes":
            raise BedrockNotAuthorized(f"Bedrock is billable: pass authorized=True/--authorize-bedrock and set {self.ENV}=yes")
        if not model_id:
            raise ValueError("model_id required")
        self.model_id, self.region, self._client = model_id, region, client

    def _get_client(self):
        if self._client is None:
            import boto3  # lazy: never imported unless authorized
            self._client = boto3.client("bedrock-runtime", region_name=self.region)
        return self._client

    def translate(self, items, glossary):
        terms = "\n".join(f"- {a} => {b}" for a, b in glossary)
        prompt = ("Traduce al español de Latinoamérica (es-419, neutro) pregunta, opciones y explicación. Mantén ids, claves, orden, "
                  "cifras y negaciones; explanation null debe seguir null. Glosario:\n" + terms +
                  "\nResponde SOLO con JSON {id: {question, options, explanation}}.\n" + json.dumps(items, ensure_ascii=False))
        try:
            r = self._get_client().converse(modelId=self.model_id, messages=[{"role": "user", "content": [{"text": prompt}]}],
                                            inferenceConfig={"temperature": 0})
            return json.loads(r["output"]["message"]["content"][0]["text"])
        except (KeyError, IndexError, json.JSONDecodeError) as e:
            raise ProviderError(f"bad response: {type(e).__name__}") from e
        except Exception as e:  # network/throttling
            raise ProviderError(type(e).__name__) from e


def load_glossary(path: Path = GLOSSARY) -> list[tuple[str, str]]:
    rows = []
    for line in path.read_text(encoding="utf-8").splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if line.startswith("|") and len(cells) == 2 and cells[0] not in ("Inglés",) and not set(cells[0]) <= {"-"}:
            rows.append((cells[0], cells[1]))
    return rows


def _nums(s: str) -> list[str]:
    return sorted(re.findall(r"\d+(?:[.,]\d+)?", s or ""))


def quality_gate(q: dict, e: dict | None) -> list[str]:
    """Returns failure codes (empty = pass)."""
    if not isinstance(e, dict):
        return ["not-an-object"]
    f = []
    if not cat.entry_ok(q, e):
        f.append("structure")
    if set((e.get("options") or {}) ) != {o["id"] for o in q["options"]}:
        f.append("option-ids")
    if f:
        return f
    src = {o["id"]: o["text"] for o in q["options"]}
    if _nums(q["question"]) != _nums(e["question"]):
        f.append("numbers-question")
    if any(_nums(src[k]) != _nums(e["options"][k]) for k in src):
        f.append("numbers-options")
    if len(q["question"]) > 30 and e["question"].strip() == q["question"].strip():
        f.append("untranslated")
    return f


def pending(bank_questions: list[dict], sources: dict) -> list[dict]:
    return [q for q in bank_questions if not cat.entry_ok(q, sources.get(q["questionId"]))]


def make_plan(todo: list[dict], batch_size: int) -> list[dict]:
    ids = [q["questionId"] for q in todo]
    return [{"batch": f"auto-{i // batch_size + 1:04d}", "ids": ids[i:i + batch_size], "status": "pending"}
            for i in range(0, len(ids), batch_size)]


def estimate(todo: list[dict], batch_size: int, price_in: float | None = None, price_out: float | None = None,
             glossary_chars: int = 0) -> dict:
    """Heuristic: ~4 chars/token; output ~ input size. Prices are USD per 1M tokens, supplied by the user (null if absent)."""
    plan = make_plan(todo, batch_size)
    chars = sum(len(q["question"]) + len(q["explanation"] or "") + sum(len(o["text"]) for o in q["options"]) for q in todo)
    tin = chars // 4 + len(plan) * (glossary_chars // 4 + 150)
    tout = chars // 4
    cost = None if price_in is None or price_out is None else round(tin / 1e6 * price_in + tout / 1e6 * price_out, 4)
    return {"questions": len(todo), "batches": len(plan), "inputTokensEst": tin, "outputTokensEst": tout, "costUsdEst": cost}


def atomic_write(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(tmp, path)


def _attempt(provider, items, qmap, glossary, retries, backoff, sleep):
    last = "unknown"
    for n in range(retries + 1):
        try:
            out = provider.translate(items, glossary)
            if not isinstance(out, dict):
                raise ProviderError("non-object")
            bad = {k: quality_gate(qmap[k], out.get(k)) for k in items}
            if not any(bad.values()):
                return out, 0
            last = "gate"
        except ProviderError as e:
            last = str(e) or "provider"
        if n < retries:
            sleep(backoff * (2 ** n))
    return None, last


def run(bank: str, questions: list[dict], sources: dict, provider: TranslationProvider, out_dir: Path, state_path: Path,
        batch_size=25, workers=2, retries=2, backoff=1.0, sleep=time.sleep, glossary=None, max_batches=None) -> dict:
    glossary = glossary if glossary is not None else load_glossary()
    qmap = {q["questionId"]: q for q in questions}
    if state_path.exists():  # resume: plan comes from the checkpoint
        state = json.loads(state_path.read_text(encoding="utf-8"))
    else:
        state = {"bank": bank, "batchSize": batch_size, "plan": make_plan(pending(questions, sources), batch_size)}
        atomic_write(state_path, state)
    todo = [b for b in state["plan"] if b["status"] != "done"]
    if max_batches is not None:
        todo = todo[:max_batches]
    skipped = len(state["plan"]) - len([b for b in state["plan"] if b["status"] != "done"])

    def work(b):
        items = {k: {"question": qmap[k]["question"], "options": {o["id"]: o["text"] for o in qmap[k]["options"]},
                     "explanation": qmap[k]["explanation"]} for k in b["ids"] if k in qmap}
        return b, items, *_attempt(provider, items, qmap, glossary, retries, backoff, sleep)

    done = failed = 0
    with ThreadPoolExecutor(max_workers=max(1, workers)) as ex:
        for fut in as_completed([ex.submit(work, b) for b in todo]):
            b, items, out, err = fut.result()
            if out is None:
                b["status"], b["error"] = "failed", err
                failed += 1
            else:
                atomic_write(out_dir / f"{b['batch']}.json", {"questions": {k: {"question": out[k]["question"],
                             "options": out[k]["options"], "explanation": out[k]["explanation"]} for k in items}})
                b["status"] = "done"
                b.pop("error", None)
                done += 1
            atomic_write(state_path, state)  # main thread only
    return {"bank": bank, "batchesPlanned": len(state["plan"]), "batchesDone": done, "batchesFailed": failed,
            "batchesSkippedResume": skipped}


def make_provider(a) -> TranslationProvider:
    if a.provider == "bedrock":
        return BedrockProvider(a.model_id, a.region, authorized=a.authorize_bedrock)
    raise SystemExit("unknown provider")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("cmd", choices=["dry-run", "estimate", "run"])
    ap.add_argument("--bank", required=True, choices=cat.BANKS)
    ap.add_argument("--batch-size", type=int, default=25)
    ap.add_argument("--workers", type=int, default=2)
    ap.add_argument("--retries", type=int, default=2)
    ap.add_argument("--max-batches", type=int)
    ap.add_argument("--price-in", type=float)
    ap.add_argument("--price-out", type=float)
    ap.add_argument("--provider", choices=["bedrock"])
    ap.add_argument("--authorize-bedrock", action="store_true")
    ap.add_argument("--model-id")
    ap.add_argument("--region")
    ap.add_argument("--state-dir", type=Path, default=DEFAULT_STATE)
    ap.add_argument("--enable", action="store_true", help="required: the translation engine is disabled by default")
    if not cat.translation_enabled(sys.argv[1:] if argv is None else argv):
        print(cat.DISABLED_MESSAGE, file=sys.stderr)
        return 2
    a = ap.parse_args(argv)
    qs, src = cat.load_bank(a.bank), cat.load_sources(a.bank)
    todo = pending(qs, src)
    gl = GLOSSARY.read_text(encoding="utf-8") if GLOSSARY.exists() else ""
    if a.cmd in ("dry-run", "estimate"):
        r = estimate(todo, a.batch_size, a.price_in, a.price_out, len(gl))
        if a.cmd == "dry-run":
            r["plan"] = [{"batch": b["batch"], "questions": len(b["ids"])} for b in make_plan(todo, a.batch_size)]
            r["dryRun"] = True
        print(json.dumps(r))
        return 0
    if not a.provider:
        ap.error("run requires --provider")
    try:
        prov = make_provider(a)
    except BedrockNotAuthorized as e:
        print(f"refused: {e}", file=sys.stderr)
        return 2
    print(json.dumps(run(a.bank, qs, src, prov, cat.SOURCES / a.bank, a.state_dir / f"{a.bank}.json", a.batch_size, a.workers,
                         a.retries, max_batches=a.max_batches)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
