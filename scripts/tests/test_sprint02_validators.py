import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import json

from importers.common import REPO_ROOT, build_record
from validate_bank import check_bank
from validators.contradictions import contradiction_report
from validators.coverage import competency_coverage, domain_coverage
from validators.manifest import build_manifest, record_sha256
from validators.publication import ai_review_gap, decide, load_rules
from validators.semantic_duplicates import semantic_duplicate_report
from validators.source_quality import source_quality
from validators.validate_schema import schema_errors

RULES = load_rules()


def rec(oid="1", question="Which service stores objects?", options=("EC2", "S3", "VPC"), correct=("B",),
        source="cloudcertprep", **kw):
    r = build_record(certification_id="saa-c03", source=source, orig_id=oid, question=question,
                     options=list(options), correct_letters=list(correct), question_type="single", **kw)
    r["validationStatus"]["structural"] = "valid"
    return r


def ai_rec(**over):
    r = rec(source="cloudcertprep", oid="ai1")
    r["sourceReferences"][0]["source"] = "ai-original"
    r["origin"] = {"type": "ai-generated", "generator": "model-x", "generatedAt": None,
                   "groundingReferences": ["https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html"]}
    r["technicalReview"] = {"status": "approved", "reviewer": "human-1", "reviewedAt": None,
                            "answersChecked": True, "distractorsChecked": True, "notes": None}
    r["validationStatus"]["technical"] = "ai-reviewed"
    r.update(over)
    return r


def test_schema_accepts_records_without_new_optional_fields_and_with_them():
    assert schema_errors(rec()) == []
    assert schema_errors(ai_rec()) == []
    bad = ai_rec()
    bad["origin"]["type"] = "unknown"
    assert schema_errors(bad)


def test_domain_and_competency_coverage_use_null_not_zero_for_unmapped():
    rs = [rec("1", domain_id="D1", task_id="T1"), rec("2", question="Other q?", domain_id="D2"),
          rec("3", question="Third q?")]
    d = domain_coverage(rs, ["D1", "D2", "D3"])
    assert d["byDomain"] == {"D1": 1, "D2": 1} and d["unassignedDomain"] == 1 and d["missingDomains"] == ["D3"]
    assert domain_coverage(rs)["missingDomains"] is None
    c = competency_coverage(rs, ["T1", "T2"])
    assert c["byTask"] == {"T1": 1} and c["unassignedTask"] == 2 and c["missingTasks"] == ["T2"]


def test_contradiction_report_counts_exact_contradictions():
    a = rec("1")
    b = rec("2", correct=("A",))
    rep = contradiction_report([a, b])
    assert rep["exactContradictionKeys"] == 1
    assert contradiction_report([a, rec("3")])["exactContradictionKeys"] == 0


def test_semantic_duplicate_report_counts_only():
    a = rec("1", question="Which AWS service provides durable object storage for backups today?")
    b = rec("2", question="Which AWS service provides durable object storage for backups now?")
    rep = semantic_duplicate_report([a, b, rec("3", question="Completely different networking topic here")])
    assert rep["semanticCandidatePairs"] == 1 and set(rep) == {"records", "exactDuplicateExtras", "semanticCandidatePairs"}


def test_manifest_has_ids_and_stable_sha256_without_text():
    a, b = rec("2"), rec("1", question="Another one?")
    m = build_manifest("saa-c03", [a, b])
    assert m["count"] == 2 and [e["questionId"] for e in m["records"]] == sorted([a["questionId"], b["questionId"]])
    assert m["records"][0]["sha256"] == record_sha256(b if b["questionId"] < a["questionId"] else a)
    assert "question" not in json.dumps(m["records"][0]).replace("questionId", "")


def test_source_quality_counts_only():
    rs = [rec("1"), rec("2", question="Q2?", domain_id="D1")]
    q = source_quality(rs)["cloudcertprep"]
    assert q["total"] == 2 and q["withoutDomain"] == 1 and q["withoutTask"] == 2


def test_ai_origin_authorized_only_with_separate_technical_review():
    assert decide(ai_rec(), RULES) == ("authorized", None)
    r = ai_rec()
    r["validationStatus"]["technical"] = "unverified"
    assert decide(r, RULES) == ("pending", "technical-review-required")
    r = ai_rec(technicalReview={"status": "pending", "reviewer": None})
    assert decide(r, RULES)[0] == "pending"
    r = ai_rec()
    r["technicalReview"]["reviewer"] = "model-x"
    assert decide(r, RULES) == ("pending", "reviewer-same-as-generator")
    r = ai_rec()
    r["origin"]["groundingReferences"] = []
    assert decide(r, RULES) == ("pending", "grounding-references-missing")
    r = ai_rec()
    r["technicalReview"]["distractorsChecked"] = False
    assert ai_review_gap(r) == "answers-distractors-review-missing"
    r = ai_rec()
    del r["origin"]
    assert decide(r, RULES) == ("pending", "ai-origin-not-declared")


def test_ai_source_never_bypasses_structural_or_contradiction_checks():
    r = ai_rec()
    r["validationStatus"]["structural"] = "invalid"
    assert decide(r, RULES) == ("quarantined", "schema-invalid")


def test_awspractice_and_original_stay_quarantined_without_documented_source():
    for src in ("awsPractice", "original"):
        r = rec("1", source=src)
        assert decide(r, RULES) == ("quarantined", "provenance-not-documented")


def test_check_bank_flags_unreviewed_ai_record_and_contradictions(tmp_path):
    good = rec("1")
    good["publicationStatus"] = "authorized"
    ai = ai_rec()
    ai["publicationStatus"] = "authorized"
    ai["technicalReview"] = {"status": "pending", "reviewer": None}
    contra = rec("9", correct=("A",))
    contra["publicationStatus"] = "authorized"
    bank = {"certificationId": "saa-c03", "contentVersion": "x", "count": 3, "questions": [good, ai, contra]}
    p = tmp_path / "bank.json"
    p.write_text(json.dumps(bank), encoding="utf-8")
    problems = check_bank(p)
    assert any("AI-origin record authorized without review" in x for x in problems)
    assert any("contradictory exact duplicates" in x for x in problems)


def test_existing_banks_keep_their_ids_and_have_no_contradictions():
    for cert, expected in (("clf-c02", 1438), ("aif-c01", 409), ("saa-c03", 520)):
        bank = json.loads((REPO_ROOT / "question-bank" / "aws" / cert / "bank.json").read_text(encoding="utf-8"))
        ids = [q["questionId"] for q in bank["questions"]]
        assert len(ids) == len(set(ids)) == expected
        assert all(i.startswith(f"{cert}-") for i in ids)
        assert contradiction_report(bank["questions"])["exactContradictionKeys"] == 0
