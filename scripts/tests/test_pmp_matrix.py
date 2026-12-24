import copy
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from build_pmp_matrix import build_matrix  # noqa: E402
from importers.ai_original import import_ai_original  # noqa: E402
from importers.common import REPO_ROOT  # noqa: E402
from review_authored import pmp_problems  # noqa: E402
from validators.matrix_coverage import coverage_report, matrix_problems, reference_problems, structure_problems  # noqa: E402

PMP_DIR = REPO_ROOT / "question-bank" / "pmi" / "pmp-2026"


def _load(name):
    return json.loads((PMP_DIR / name).read_text(encoding="utf-8"))


def _rec(qid, task, enablers, approach="predictive"):
    return {"questionId": qid, "taskId": task, "enablerIds": enablers, "developmentApproach": approach,
            "explanation": "x", "domainId": task.rsplit("-t", 1)[0], "difficulty": "medium", "questionType": "single"}


def test_eco_structure_is_26_tasks_with_verified_enabler_count():
    sk = _load("eco-skeleton.json")
    assert structure_problems(sk) == []
    assert [(d["weightPercent"], d["taskCount"]) for d in sk["domains"]] == [(33, 8), (41, 10), (26, 8)]
    # Counted from the public ECO document (July 2026): 39 + 64 + 35.
    assert [sum(t["enablerCount"] for t in d["tasks"]) for d in sk["domains"]] == [39, 64, 35]
    assert sk["totalEnablers"] == 138 and sk["enablersVerified"] is True


def test_structure_check_flags_wrong_counts():
    sk = copy.deepcopy(_load("eco-skeleton.json"))
    sk["domains"][0]["tasks"].pop()
    assert structure_problems(sk)
    sk = copy.deepcopy(_load("eco-skeleton.json"))
    sk["totalEnablers"] = 140
    assert any("verified enabler count" in p for p in structure_problems(sk))


def test_mapping_covers_every_enabler_and_concept_and_has_no_invented_pages():
    sk, mp = _load("eco-skeleton.json"), _load("matrix-mapping.json")
    enabler_ids = {e["enablerId"] for d in sk["domains"] for t in d["tasks"] for e in t["enablers"]}
    assert set(mp["enablerMap"]) == enabler_ids
    assert {c for v in mp["enablerMap"].values() for c in v["conceptIds"]} == {c["conceptId"] for c in mp["concepts"]}
    assert reference_problems(mp["pmbokReferences"], mp["concepts"]) == []
    assert all(r["page"] is None for r in mp["pmbokReferences"])
    comp_ids = {c["competencyId"] for c in mp["competencies"]}
    assert all(v["competencyId"] in comp_ids for v in mp["enablerMap"].values())


def test_page_number_without_verification_is_rejected():
    mp = copy.deepcopy(_load("matrix-mapping.json"))
    mp["pmbokReferences"][0]["page"] = 42
    assert any("page numbers must not be invented" in p for p in reference_problems(mp["pmbokReferences"], mp["concepts"]))
    mp["pmbokReferences"][0]["pageVerifiedAgainst"] = "PMBOK Guide 8th edition, printed page 42"
    assert reference_problems(mp["pmbokReferences"], mp["concepts"]) == []


def test_reference_check_flags_bad_relation_and_missing_reference():
    mp = copy.deepcopy(_load("matrix-mapping.json"))
    mp["concepts"][0]["pmbokReferences"][0]["relationType"] = "guess"
    mp["concepts"][1]["pmbokReferences"] = []
    problems = "\n".join(reference_problems(mp["pmbokReferences"], mp["concepts"]))
    assert "invalid relationType" in problems and "no PMBOK reference" in problems


def test_build_matrix_links_questions_and_reports_counts_only():
    sk, mp = _load("eco-skeleton.json"), _load("matrix-mapping.json")
    recs = [_rec("q1", "people-t01", ["people-t01-e01", "people-t01-e02"]), _rec("q2", "process-t05", ["process-t05-e03"], "adaptive")]
    matrix = build_matrix(sk, mp, recs)
    assert matrix["counts"]["tasks"] == 26 and matrix["counts"]["enablers"] == 138
    assert matrix_problems(matrix, recs) == []
    report = coverage_report(matrix, recs)
    assert report["tasks"]["withQuestions"] == 2 and report["enablers"]["withQuestions"] == 3
    assert report["byApproach"] == {"adaptive": 1, "predictive": 1}
    assert report["gapToTarget"] == 498
    assert all(not isinstance(v, str) or len(v) < 80 for v in report.values())
    assert "explanation" not in json.dumps(report) and "options" not in json.dumps(report)


def test_matrix_flags_unlinked_and_mismatched_questions():
    sk, mp = _load("eco-skeleton.json"), _load("matrix-mapping.json")
    recs = [_rec("q1", "people-t01", ["people-t01-e01"])]
    matrix = build_matrix(sk, mp, recs)
    recs_bad = recs + [_rec("q2", "people-t02", [])]
    assert any("not linked to any enabler" in p for p in matrix_problems(matrix, recs_bad))
    matrix["domains"][0]["tasks"][0]["enablers"][0]["questionIds"] = ["ghost"]
    assert any("not in the authorized bank" in p for p in matrix_problems(matrix, recs))


def test_committed_matrix_matches_committed_bank():
    matrix, bank = _load("traceability-matrix.json"), _load("bank.json")
    assert matrix["counts"]["tasks"] == 26
    assert matrix_problems(matrix, bank["questions"]) == []
    assert matrix["counts"]["questions"] == bank["count"] == len(bank["questions"])


def test_importer_maps_approach_enablers_and_eco_reference(tmp_path):
    folder = tmp_path / "pmp-2026"
    folder.mkdir()
    (folder / "references.json").write_text(json.dumps({"references": {"eco-people-t01": "ECO ref", "s2.1": "PMBOK ref"}}))
    item = {"id": "people-t01-01", "q": "A long enough situational stem " * 3, "o": ["right", "wrong one", "wrong two", "wrong three"],
            "w": ["x" * 25] * 3, "e": "y" * 50, "r": ["s2.1"], "df": "m", "a": "h", "en": [1, 3]}
    (folder / "d1-01.json").write_text(json.dumps({"domain": "people", "task": "people-t01", "questions": [item]}))
    [rec] = import_ai_original("pmp-2026", root=tmp_path)
    assert rec["taskId"] == "people-t01" and rec["domainId"] == "people"
    assert rec["developmentApproach"] == "hybrid"
    assert rec["enablerIds"] == ["people-t01-e01", "people-t01-e03"]
    assert rec["origin"]["groundingReferences"] == ["ECO ref", "PMBOK ref"]
    assert rec["technicalReview"]["status"] == "pending" and rec["validationStatus"]["technical"] == "unverified"


def test_pmp_review_checks():
    counts = {"people-t01": 4}
    good = {"t": "people-t01", "q": "word " * 25, "a": "p", "en": [1, 4], "e": "ok", "o": ["a", "b"], "w": ["c"]}
    assert pmp_problems(good, counts) == []
    assert "stem-not-situational" in pmp_problems({**good, "q": "short stem?"}, counts)
    assert "approach-missing" in pmp_problems({**good, "a": None}, counts)
    assert "enabler-invalid" in pmp_problems({**good, "en": [5]}, counts)
    assert "enabler-invalid" in pmp_problems({**good, "en": []}, counts)
    assert "pmp-banned-phrase" in pmp_problems({**good, "e": "This mirrors the actual exam."}, counts)


def test_published_pmp_bank_is_authorized_reviewed_and_not_attributed_to_pmi():
    bank = _load("bank.json")
    for q in bank["questions"]:
        assert q["publicationStatus"] == "authorized" and q["validationStatus"]["structural"] == "valid"
        assert q["validationStatus"]["technical"] == "ai-reviewed" and q["technicalReview"]["status"] == "approved"
        assert q["technicalReview"]["reviewer"] != q["origin"]["generator"]
        assert q["origin"]["type"] == "ai-generated" and q["origin"]["groundingReferences"]
        assert q["developmentApproach"] in ("predictive", "adaptive", "hybrid") and q["enablerIds"]
        assert q["sourceReferences"][0]["source"] == "ai-original"
        assert "PMI Study Hall" not in json.dumps(q)
