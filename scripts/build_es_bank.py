"""Build a Spanish bank from original questions written for this project (source `ai-original`, language es).
No translation, no third-party text. Input per certification, under question-bank/authored-es/<cert>/:
  items-*.json    {"questions": [{"id", "d": domainId, "q", "o": [correct options first, then wrong ones],
                                  "m": number of correct options, "e": explanation, "w": [why each wrong option is wrong],
                                  "df": e|m|h, "r": [reference keys]}]}
  references.json {"references": {key: public official URL}}
  reviews.json    {"reviewer", "reviewedAt", "decisions": {id: {"status": approved|rejected, "answersChecked",
                                                              "distractorsChecked", "notes"}}}
Records are authorized by the existing `ai-original` publication rule: origin ai-generated, grounding references,
a technical review by a reviewer different from the generator. Duplicates and contradictions are checked with the
normalization utilities. The bank is written, and registered ACTIVE in the lifecycle manifest, only when at least
one record is authorized. Counts only are printed.
Usage: python scripts/build_es_bank.py <cert> <bankVersion>
"""
from __future__ import annotations
import json
import sys
from collections import Counter
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import normalize_new as nn  # noqa: E402
from deduplication.dedup import exact_key, merge_group  # noqa: E402
from importers.ai_original import DIFFICULTY, SOURCE, shuffled_order  # noqa: E402
from importers.common import REPO_ROOT, build_record, letter  # noqa: E402
from validators import lifecycle  # noqa: E402
from validators.contradictions import exact_contradiction_keys  # noqa: E402
from validators.publication import decide, load_rules  # noqa: E402
APPROACH = {"p": "predictive", "a": "adaptive", "h": "hybrid"}
GENERATOR = "kiro-agent-authoring-pass"
AUTHORED_ES = REPO_ROOT / "question-bank" / "authored-es"
EXAM = {"clf-c02": "CLF-C02", "aif-c01": "AIF-C01", "saa-c03": "SAA-C03", "pmp-2026": "PMP 2026"}
def explanation(item: dict, m: int) -> str:
    right = "; ".join(item["o"][:m])
    head = "Respuesta correcta: " if m == 1 else "Respuestas correctas: "
    lines = [f"{head}{right}", item["e"], "Por qué las otras opciones son incorrectas:"]
    lines += [f"- {opt}: {why}" for opt, why in zip(item["o"][m:], item["w"])]
    return "\n".join(lines)
def convert(cert: str, item: dict, refs: dict, review: dict | None, reviewer: str | None, reviewed_at: str | None,
            generated_at: str, version: str, file_label: str) -> dict:
    m = int(item.get("m", 1))
    order = shuffled_order(f"{cert}-es-{item['id']}", len(item["o"]))
    options = [item["o"][i] for i in order]
    correct = sorted(letter(pos) for pos, i in enumerate(order) if i < m)
    rec = build_record(certification_id=cert, source=SOURCE, orig_id=f"es-{item['id']}", question=item["q"], options=options,
                       correct_letters=correct, question_type="multiple" if m > 1 else "single",
                       explanation=explanation(item, m), domain_id=item["d"], task_id=item.get("t"), difficulty=DIFFICULTY.get(item.get("df")),
                       services=item.get("s") or [], file=file_label)
    rec["license"]["notes"] = ("Pregunta original en español redactada para este proyecto a partir de documentación oficial pública "
                               "(solo conceptos, sin texto reproducido). Licencia del contenido propio pendiente de decisión del propietario.")
    rec["developmentApproach"] = APPROACH.get(item.get("a"))
    rec.update({"language": "es", "examVersion": EXAM[cert], "bankVersion": version, "contentVersion": version,
                "sourceUrl": refs[item["r"][0]], "lifecycle": "ACTIVE"})
    rec["origin"] = {"type": "ai-generated", "generator": GENERATOR, "generatedAt": generated_at,
                     "groundingReferences": [refs[k] for k in item["r"]]}
    if review and review.get("status") in ("approved", "rejected"):
        rec["technicalReview"] = {"status": review["status"], "reviewer": review.get("reviewer", reviewer), "reviewedAt": review.get("reviewedAt", reviewed_at),
                                  "answersChecked": bool(review.get("answersChecked")),
                                  "distractorsChecked": bool(review.get("distractorsChecked")), "notes": review.get("notes")}
        if review["status"] == "approved" and review.get("answersChecked") and review.get("distractorsChecked"):
            rec["validationStatus"]["technical"] = "ai-reviewed"
    else:
        rec["technicalReview"] = {"status": "pending", "reviewer": None, "reviewedAt": None,
                                  "answersChecked": None, "distractorsChecked": None, "notes": None}
    return rec
def register_active(cert: str, version: str, count: int, path: Path) -> None:
    """Add or update the ACTIVE entry of the bank in the lifecycle manifest."""
    manifest = json.loads(lifecycle.MANIFEST_PATH.read_text(encoding="utf-8"))
    bank_id = f"{cert}-es-{version}"
    entry = {"bankId": bank_id, "certificationId": cert, "language": "es", "version": version, "lifecycle": "ACTIVE",
             "reason": "spanish-first-original-bank", "deactivatedAt": None, "questionCount": count,
             "path": path.relative_to(REPO_ROOT).as_posix()}
    manifest["banks"] = [b for b in manifest["banks"] if b["bankId"] != bank_id] + [entry]
    lifecycle.MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
def main(argv: list[str]) -> int:
    cert, version = argv[0], argv[1]
    folder = AUTHORED_ES / cert
    refs = json.loads((folder / "references.json").read_text(encoding="utf-8"))["references"]
    reviews = json.loads((folder / "reviews.json").read_text(encoding="utf-8")) if (folder / "reviews.json").exists() else {}
    decisions = reviews.get("decisions", {})
    generated_at = reviews.get("generatedAt") or "2026-12-08"
    counts: Counter = Counter()
    built = []
    for path in sorted(folder.glob("items-*.json")):
        for item in json.loads(path.read_text(encoding="utf-8"))["questions"]:
            counts["written"] += 1
            rec = convert(cert, item, refs, decisions.get(item["id"]), reviews.get("reviewer"), reviews.get("reviewedAt"),
                          generated_at, version, f"question-bank/authored-es/{cert}/{path.name}")
            nn._validate(rec)
            built.append(rec)
    bad = exact_contradiction_keys(built)
    counts["contradictions"] = sum(1 for r in built if exact_key(r) in bad)
    built = [r for r in built if exact_key(r) not in bad]
    groups: dict[str, list[dict]] = {}
    for r in built:
        groups.setdefault(exact_key(r), []).append(r)
    counts["exactDuplicates"] = len(built) - len(groups)
    rules, out, byd = load_rules(), [], Counter()
    for r in (merge_group(g) for g in groups.values()):
        if r["validationStatus"]["structural"] != "valid":
            counts["rejectedStructural"] += 1
            continue
        status, reason = decide(r, rules, [])
        r["publicationStatus"] = status
        if status == "authorized":
            out.append(r)
            byd[r["domainId"]] += 1
        else:
            counts["notAuthorized:" + str(reason or r["validationStatus"]["technical"])] += 1
    path = nn.write_bank(cert, version, out)
    if path:
        register_active(cert, version, len(out), path)
    print(json.dumps({"cert": cert, "bankVersion": version, **dict(counts), "authorized": len(out), "byDomain": dict(sorted(byd.items()))}))
    return 0
if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
