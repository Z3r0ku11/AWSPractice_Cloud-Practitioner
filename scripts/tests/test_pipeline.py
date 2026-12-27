import copy

import pytest

from deduplication.dedup import exact_key, merge_group, semantic_candidates
from importers.common import build_record
from pipeline import process_cert
from validators.invalid_answers import answer_problems
from validators.publication import decide, load_rules
from validators.validate_schema import schema_errors

RULES = load_rules()


def rec(source="cloudcertprep", oid="1", question="Which service stores objects?", options=("EC2", "S3", "VPC"),
        correct=("B",), qtype=None, **kw):
    return build_record(
        certification_id="clf-c02", source=source, orig_id=oid, question=question, options=list(options),
        correct_letters=list(correct), question_type=qtype or ("multiple" if len(correct) > 1 else "single"), **kw,
    )


def test_built_record_matches_schema_after_validation_fields():
    r = rec()
    r["validationStatus"]["structural"] = "valid"
    assert schema_errors(r) == []


def test_invalid_answers_detected():
    assert "answer-not-in-options" in answer_problems(rec(correct=("D",)))
    assert "no-correct-answer" in answer_problems(rec(correct=()))
    assert "type-answer-count-mismatch" in answer_problems(rec(correct=("A", "B"), qtype="single"))
    assert "type-answer-count-mismatch" in answer_problems(rec(correct=("A",), qtype="multiple"))
    assert "choose-count-mismatch" in answer_problems(rec(question="Pick (Choose TWO)", correct=("A",)))
    assert "too-few-options" in answer_problems(rec(options=("only",)))
    assert "empty-option" in answer_problems(rec(options=("a", " ")))
    assert answer_problems(rec(question="Pick (Choose TWO)", correct=("A", "B"))) == []


def test_exact_duplicates_merge_and_keep_all_source_references():
    a = rec("aws-ccp-trainer", "e1", "Which service stores objects?", ("EC2.", "S3.", "VPC."))
    b = rec("cloudcertprep", "q9", "which service stores objects", ("VPC", "EC2", "S3"), correct=("C",))
    out = process_cert([a, b], RULES)
    assert len(out["authorized"]) == 1
    merged = out["authorized"][0]
    assert {r["source"] for r in merged["sourceReferences"]} == {"aws-ccp-trainer", "cloudcertprep"}
    assert merged["sourceReferences"][0]["source"] == "cloudcertprep"  # richest source is the primary
    assert out["stats"]["sources"]["aws-ccp-trainer"]["exact_duplicates_merged"] == 1
    assert out["stats"]["sources"]["cloudcertprep"]["exact_duplicates_merged"] == 0
    assert out["stats"]["sources"]["aws-ccp-trainer"]["authorized"] == 1


def test_merge_group_does_not_mutate_inputs():
    a, b = rec("original", "e1"), rec("cloudcertprep", "q9")
    before = copy.deepcopy([a, b])
    merge_group([a, b])
    assert [a, b] == before


def test_contradiction_is_never_merged_and_goes_to_quarantine():
    a = rec("cloudcertprep", "q1", correct=("B",))
    b = rec("original", "e1", correct=("A",))
    c = rec("aws-ccp-trainer", "t1", correct=("B",))
    out = process_cert([a, b, c], RULES)
    assert out["authorized"] == []
    assert len(out["quarantined"]) == 3
    assert all(e["reasons"] == ["contradiction"] for e in out["quarantined"])
    assert all(e["record"]["validationStatus"]["technical"] == "contradiction" for e in out["quarantined"])
    assert out["stats"]["cert"]["exact_contradiction_items"] == 3


def test_semantic_duplicates_are_reported_not_merged():
    q1 = "Which AWS service provides scalable object storage for backups and archives in the cloud today?"
    q2 = "Which AWS service provides scalable object storage for backups and archives in the cloud?"
    a = rec("cloudcertprep", "1", q1, ("EC2", "S3", "VPC"))
    b = rec("cloudcertprep", "2", q2, ("EC2", "S3", "VPC"))
    out = process_cert([a, b], RULES)
    assert len(out["authorized"]) == 2
    assert out["stats"]["cert"]["semantic_candidate_pairs"] == 1
    assert out["semantic_pairs"][0]["contradiction"] is False
    assert semantic_candidates([a, b])[0][:2] == (0, 1)


def test_near_identical_semantic_pair_with_different_answers_is_quarantined():
    q1 = "Which AWS service provides scalable object storage for backups and archives in the cloud today?"
    q2 = "Which AWS service provides scalable object storage for backups and archives in the cloud?"
    a = rec("cloudcertprep", "1", q1, ("EC2", "S3", "VPC"), correct=("B",))
    b = rec("original", "2", q2, ("EC2", "S3", "VPC"), correct=("A",))
    out = process_cert([a, b], RULES)
    assert out["authorized"] == []
    assert {e["reasons"][0] for e in out["quarantined"]} == {"contradiction"}
    assert out["stats"]["cert"]["semantic_contradiction_items"] == 2


def test_invalid_records_are_quarantined_not_published():
    bad = rec("cloudcertprep", "bad", correct=("D",))
    ok = rec("cloudcertprep", "ok", question="A different question entirely about billing?", options=("x", "y"), correct=("A",))
    out = process_cert([bad, ok], RULES)
    assert [r["questionId"] for r in out["authorized"]] == ["clf-c02-cloudcertprep-ok"]
    assert out["quarantined"][0]["reasons"] == ["invalid-answer"]
    assert out["quarantined"][0]["record"]["validationStatus"]["technical"] == "invalid"
    assert out["quarantined"][0]["record"]["publicationStatus"] == "quarantined"


def test_unsupported_question_type_is_quarantined_with_its_own_reason():
    r = rec("cloudcertprep", "ord", correct=(), unsupported_type="ordering")
    out = process_cert([r], RULES)
    assert out["authorized"] == []
    assert out["quarantined"][0]["reasons"][0] == "unsupported-question-type"


def test_awspractice_is_quarantined_unless_source_documented():
    plain = rec("awsPractice", "a1")
    documented = rec("awsPractice", "a2", question="Another question about IAM roles?", options=("p", "q"), correct=("A",),
                     documented_source="AWS docs")
    out = process_cert([plain, documented], RULES)
    assert [e["reasons"] for e in out["quarantined"]] == [["provenance-not-documented"]]
    assert [r["questionId"] for r in out["authorized"]] == ["clf-c02-awsPractice-a2"]


def test_awspractice_duplicate_of_authorized_stays_quarantined_and_is_counted():
    a = rec("cloudcertprep", "q1")
    b = rec("awsPractice", "a1")
    out = process_cert([a, b], RULES)
    assert len(out["authorized"]) == 1 and len(out["quarantined"]) == 1
    assert "awsPractice" not in str(out["authorized"][0])
    assert out["stats"]["cert"]["quarantined_exact_duplicate_of_authorized"] == 1


def test_publication_and_validation_are_separate_fields():
    out = process_cert([rec("awsPractice", "a1")], RULES)
    r = out["quarantined"][0]["record"]
    assert r["validationStatus"] == {"structural": "valid", "technical": "unverified"}
    assert r["publicationStatus"] == "quarantined"


def test_publication_rules_pending_for_unknown_source():
    r = rec()
    r["validationStatus"]["structural"] = "valid"
    r["sourceReferences"][0]["source"] = "someone-else"
    assert decide(r, RULES) == ("pending", None)


def test_exact_key_ignores_option_order_punctuation_and_choose_clause():
    a = rec(question="Pick the best (Choose TWO)", options=("A.", "B."), correct=("A",))
    b = rec(question="Pick the best", options=("b", "a"), correct=("B",))
    assert exact_key(a) == exact_key(b)


@pytest.mark.parametrize("n", [3])
def test_questionids_are_unique_and_stable(n):
    recs = [rec("cloudcertprep", "same", question=f"Question number {i} about topic {i * 7}?", options=(f"o{i}", f"p{i}")) for i in range(n)]
    one = process_cert(recs, RULES)
    two = process_cert(recs, RULES)
    ids = [r["questionId"] for r in one["authorized"]]
    assert len(set(ids)) == n
    assert ids == [r["questionId"] for r in two["authorized"]]


def test_original_exams_without_documented_source_are_quarantined():
    plain = rec("original", "e1")
    documented = rec("original", "e2", question="Another question about IAM roles?", options=("p", "q"), correct=("A",),
                     documented_source="AWS docs")
    out = process_cert([plain, documented], RULES)
    assert [e["reasons"] for e in out["quarantined"]] == [["provenance-not-documented"]]
    assert [r["questionId"] for r in out["authorized"]] == ["clf-c02-original-e2"]


def test_original_duplicate_of_authorized_never_adds_original_reference():
    out = process_cert([rec("cloudcertprep", "q1"), rec("original", "e1")], RULES)
    assert len(out["authorized"]) == 1 and len(out["quarantined"]) == 1
    assert "original" not in {r["source"] for r in out["authorized"][0]["sourceReferences"]}
