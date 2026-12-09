import json

import normalize_new as nn
from validators.validate_schema import schema_errors

AUTH = {"sourceId": "s-1", "certificationId": "clf-c02", "name": "S", "url": "https://example.test/s", "language": "es",
        "license": "CC-BY-4.0", "reuseAuthorization": "owner-email", "status": "authorized", "evidenceRef": "evidence-1"}
PENDING = {**AUTH, "license": None, "reuseAuthorization": None, "evidenceRef": None, "status": "registered"}
LIC = {"spdx": "CC-BY-4.0", "holder": "Autor", "notes": None}


def raw(i, question="¿Qué servicio almacena objetos?", options=("EC2", "S3", "VPC"), correct=("B",), **kw):
    return {"id": i, "question": question, "options": list(options), "correctAnswers": list(correct), "explanation": "Porque sí.",
            "domainId": "d1", "difficulty": "easy", "examVersion": "CLF-C02", "license": LIC, "language": "es", **kw}


def batch(*records, source="s-1"):
    return {"sourceId": source, "bankVersion": "2026.1", "sourceCommit": "abc123", "records": list(records)}


def run(b, registry=(AUTH,), existing=None):
    return nn.normalize_batch(b, list(registry), existing)


def test_nothing_is_imported_when_no_source_is_authorized(tmp_path):
    result = run(batch(raw(1), raw(2)), registry=(PENDING,))
    assert result["records"] == [] and result["counts"] == {"received": 2, "rejectedSourceNotAuthorized": 2}
    assert nn.write_bank("clf-c02", "2026.1", result["records"], tmp_path) is None
    assert list(tmp_path.rglob("*")) == []
    assert run(batch(raw(1), source="unregistered"))["records"] == []


def test_cli_with_default_registry_writes_nothing_and_reports_counts(tmp_path, capsys, monkeypatch):
    monkeypatch.setattr(nn, "INTAKE_DIR", tmp_path / "missing")
    before = sorted(p for p in nn.REPO_ROOT.joinpath("question-bank").rglob("bank.json"))
    assert nn.main([]) == 0
    report = json.loads(capsys.readouterr().out)
    assert report["authorizedSources"] == 0 and report["recordsWritten"] == 0 and report["sources"] == 12
    assert sorted(p for p in nn.REPO_ROOT.joinpath("question-bank").rglob("bank.json")) == before


def test_authorized_spanish_record_is_preserved_verbatim_with_null_for_absent_fields():
    r = raw(7, explanation=None, difficulty=None, domainId=None, sourceUrl="https://example.test/q/7")
    out = run(batch(r))["records"]
    assert len(out) == 1
    rec = out[0]
    assert rec["question"] == r["question"] and [o["text"] for o in rec["options"]] == ["EC2", "S3", "VPC"]
    assert rec["correctAnswers"] == ["B"] and rec["explanation"] is None and rec["difficulty"] is None and rec["domainId"] is None
    assert rec["language"] == "es" and rec["bankVersion"] == "2026.1" and rec["examVersion"] == "CLF-C02"
    assert rec["sourceUrl"] == "https://example.test/q/7" and rec["license"] == LIC and rec["sourceCommit"] == "abc123"
    assert rec["questionId"] == "clf-c02-s-1-7" and rec["lifecycle"] == "ACTIVE"
    assert rec["validationStatus"] == {"structural": "valid", "technical": "unverified"}
    assert rec["publicationStatus"] == "authorized" and schema_errors(rec) == []


def test_non_spanish_and_incomplete_records_are_rejected():
    out = run(batch(raw(1, language="en"), raw(2, language=None), raw(3, license=None), raw(4, difficulty="extreme"),
                    {"id": 5, "language": "es"}, raw(6)))
    assert [r["questionId"] for r in out["records"]] == ["clf-c02-s-1-6"]
    c = out["counts"]
    assert c["rejectedNotSpanish"] == 2 and c["rejectedLicenseMissing"] == 1 and c["rejectedMalformed"] == 2


def test_batch_language_is_used_only_when_the_record_has_none():
    r = raw(1)
    del r["language"]
    b = batch(r)
    assert run(b)["records"] == []
    b["language"] = "es"
    assert len(run(b)["records"]) == 1


def test_exact_duplicates_merge_keep_all_references_and_cross_bank_duplicates_are_dropped():
    out = run(batch(raw(1), raw(2)))
    assert len(out["records"]) == 1 and out["counts"]["exactDuplicatesInBatch"] == 1
    assert [r["originalId"] for r in out["records"][0]["sourceReferences"]] == ["1", "2"]
    existing = [raw(9)]
    existing = [nn.build(raw(9), batch(), "clf-c02", {"sourceId": "other"})[0]]
    out = run(batch(raw(1)), existing=existing)
    assert out["records"] == [] and out["counts"]["exactDuplicatesAcrossBanks"] == 1


def test_contradictory_answers_are_never_merged_or_written():
    out = run(batch(raw(1, correct=("A",)), raw(2, correct=("B",)), raw(3, question="Otra pregunta distinta")))
    assert [r["questionId"] for r in out["records"]] == ["clf-c02-s-1-3"]
    assert out["counts"]["contradictions"] == 2


def test_semantic_duplicates_are_reported_not_merged():
    q1 = "¿Qué servicio de AWS almacena objetos de forma duradera en la nube hoy?"
    q2 = "¿Qué servicio de AWS almacena objetos de forma duradera en la nube ahora?"
    out = run(batch(raw(1, question=q1), raw(2, question=q2)))
    assert len(out["records"]) == 2 and out["counts"]["semanticDuplicateCandidates"] == 1


def test_stale_or_missing_exam_version_needs_review_and_is_not_written():
    out = run(batch(raw(1, examVersion="CLF-C01"), raw(2, examVersion=None, question="Otra"), raw(3, question="Una más")))
    assert [r["questionId"] for r in out["records"]] == ["clf-c02-s-1-3"]
    assert out["counts"]["needsReview"] == 2
    rec = nn.build(raw(1, examVersion="CLF-C01"), batch(), "clf-c02", AUTH)[0]
    nn._validate(rec)
    assert rec["validationStatus"] == {"structural": "valid", "technical": "needs-review"}  # flagged, never fixed
    assert rec["examVersion"] == "CLF-C01"


def test_invalid_answer_data_is_rejected():
    out = run(batch(raw(1, correct=("Z",))))
    assert out["records"] == [] and out["counts"]["rejectedInvalidAnswer"] == 1


def test_write_bank_layout_for_authorized_records(tmp_path):
    recs = run(batch(raw(1)))["records"]
    path = nn.write_bank("clf-c02", "2026.1", recs, tmp_path)
    assert path == tmp_path / "question-bank" / "aws" / "clf-c02" / "es" / "2026.1" / "bank.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    assert data["count"] == 1 and data["language"] == "es" and data["contentVersion"] == "2026.1"
    assert nn.bank_path("pmp-2026", "v1", tmp_path).parts[-5:] == ("pmi", "pmp-2026", "es", "v1", "bank.json")


def test_evaluate_mode_inspects_unlicensed_sources_and_writes_nothing(tmp_path):
    no_license = raw(1)
    no_license.pop("license")
    bad = raw(2, question="Pregunta con respuesta inválida", correct=("Z",))
    result = nn.normalize_batch(batch(no_license, bad, raw(3, question="Otra pregunta distinta")), [PENDING], None, evaluate=True)
    assert result["records"] == []
    assert result["counts"]["received"] == 3 and result["counts"]["evaluatedClean"] == 2
    assert result["counts"]["rejectedInvalidAnswer"] == 1
    assert "rejectedLicenseMissing" not in result["counts"] and "rejectedSourceNotAuthorized" not in result["counts"]
    assert nn.normalize_batch(batch(raw(1), source="unregistered"), [PENDING], None, evaluate=True)["counts"]["rejectedSourceNotRegistered"] == 1
    # incorporation is still gated by documented reuse
    assert nn.normalize_batch(batch(raw(1)), [PENDING], None)["counts"] == {"received": 1, "rejectedSourceNotAuthorized": 1}
