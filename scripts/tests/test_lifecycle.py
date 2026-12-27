import copy
import json

import pytest

import build_governance_report
import build_public_bank
from validators import lifecycle

REPO = lifecycle.REPO_ROOT
LEGACY = {"clf-c02": 1438, "aif-c01": 409, "saa-c03": 520, "pmp-2026": 500}


def _entry(bank_id="x", state="ACTIVE", path="banks/x/bank.json", cert="x-cert", count=1):
    return {"bankId": bank_id, "certificationId": cert, "language": "es", "version": "1", "lifecycle": state,
            "reason": None, "deactivatedAt": None, "questionCount": count, "path": path}


def test_legacy_banks_are_inactive_with_expected_counts_and_files_exist():
    entries = lifecycle.load_lifecycle()
    inactive = {e["bankId"]: e for e in lifecycle.by_state(entries, "INACTIVE")}
    assert {k: v["questionCount"] for k, v in inactive.items()} == LEGACY
    assert sum(LEGACY.values()) == 2867 == lifecycle.total_questions(entries, ("INACTIVE",))
    catalog = lifecycle.by_state(entries, "ARCHIVED")
    assert [(e["bankId"], e["questionCount"], e["language"]) for e in catalog] == [("pmp-2026-es-419-catalog", 125, "es-419")]
    for e in entries:  # nothing was moved or deleted
        assert (REPO / e["path"]).exists(), e["bankId"]
    assert lifecycle.verify_counts(entries) == []  # counts come from the real files
    # Only new Spanish banks may be ACTIVE; every legacy bank stays INACTIVE.
    assert all(e["language"] == "es" and e["bankId"].endswith("-" + e["version"]) for e in lifecycle.active_banks(entries))


def test_unknown_or_missing_state_is_an_error(tmp_path):
    data = {"version": 1, "banks": [_entry(state="DELETED")]}
    assert any("lifecycle" in p for p in lifecycle.validate_manifest(data))
    missing = {"version": 1, "banks": [{k: v for k, v in _entry().items() if k != "lifecycle"}]}
    assert lifecycle.validate_manifest(missing)
    path = tmp_path / "lifecycle.json"
    path.write_text(json.dumps(data))
    with pytest.raises(lifecycle.LifecycleError):
        lifecycle.load_lifecycle(path)
    with pytest.raises(lifecycle.LifecycleError):
        lifecycle.load_lifecycle(tmp_path / "absent.json")
    with pytest.raises(lifecycle.LifecycleError):
        lifecycle.by_state([], "RETIRED")


def test_duplicate_bank_ids_and_null_fields():
    ok = {"version": 1, "banks": [{**_entry(), "version": None, "reason": None, "deactivatedAt": None}]}
    assert lifecycle.validate_manifest(ok) == []
    dup = {"version": 1, "banks": [_entry(), _entry()]}
    assert any("duplicate-bankId" in p for p in lifecycle.validate_manifest(dup))


def test_active_banks_helper_and_count_mismatch(tmp_path):
    (tmp_path / "banks" / "x").mkdir(parents=True)
    (tmp_path / "banks" / "x" / "bank.json").write_text(json.dumps({"questions": [{}, {}]}))
    entries = [_entry(count=1), _entry("y", "INACTIVE", "banks/missing.json")]
    assert [e["bankId"] for e in lifecycle.active_banks(entries)] == ["x"]
    problems = lifecycle.verify_counts(entries, tmp_path)
    assert problems == ["x: manifest count differs from files", "y: path missing"]


def _active_bank(root, bank_id, cert, qs):
    path = root / "banks" / bank_id
    path.mkdir(parents=True)
    (path / "bank.json").write_text(json.dumps({"questions": qs}))
    return _entry(bank_id, "ACTIVE", f"banks/{bank_id}/bank.json", cert, len(qs))


def _q(qid, domain="d1"):
    return {"questionId": qid, "domainId": domain, "questionType": "single", "developmentApproach": None,
            "publicationStatus": "authorized", "options": [{"id": "A", "text": "a"}, {"id": "B", "text": "b"}],
            "question": f"question {qid}", "sourceReferences": [{"source": "s"}]}


def test_public_build_excludes_inactive_and_counts_only_active(tmp_path):
    pub = tmp_path / "public"
    (pub / "i18n" / "es-419").mkdir(parents=True)
    (pub / "i18n" / "es-419" / "pmp-2026.json").write_text("{}")
    (pub / "clf-c02.json").write_text("{}")  # stale legacy copy
    (pub / "clf-es.json").write_text("{}")  # copy of the active bank, public before questions became paid content
    active = _active_bank(tmp_path, "clf-es", "clf-c02", [_q("n1"), _q("n2", "d2")])
    legacy = _entry("clf-c02", "INACTIVE", "banks/clf-c02/bank.json", "clf-c02", 1438)
    entries = [active, legacy]
    assert build_public_bank.remove_stale_public(pub, entries) == 3
    counts = build_public_bank.build_counts(entries, tmp_path, tmp_path / "no-quarantine")
    assert sorted(p.name for p in pub.iterdir()) == []
    clf = counts["certifications"]["clf-c02"]
    assert clf["total"] == 2 and clf["byDomain"] == {"d1": 1, "d2": 1}
    assert clf["banks"] == [{"bankId": "clf-es", "language": "es", "version": "1", "lifecycle": "ACTIVE", "total": 2}]
    empty = counts["certifications"]["pmp-2026"]
    assert empty["total"] == 0 and empty["byDomain"] == {} and empty["banks"] == []


def test_public_build_announces_what_the_api_serves(tmp_path):
    active = _active_bank(tmp_path, "clf-es", "clf-c02", [_q("n1"), _q("n2", "d2")])
    build = lambda served: build_public_bank.build_counts([{**active, "servedCount": served}], tmp_path, tmp_path / "no-quarantine")["certifications"]["clf-c02"]  # noqa: E731
    clf = build(1)
    assert clf["total"] == 1 and clf["banks"][0]["total"] == 1 and clf["byDomain"] == {}
    with pytest.raises(AssertionError):
        build(3)


def test_public_build_rejects_non_authorized_records_in_active_bank(tmp_path):
    bad = _q("n1")
    bad["publicationStatus"] = "pending"
    entries = [_active_bank(tmp_path, "clf-es", "clf-c02", [bad])]
    with pytest.raises(AssertionError):
        build_public_bank.build_counts(entries, tmp_path, tmp_path / "no-quarantine")


def test_repository_public_data_has_only_the_counts():
    public = build_public_bank.PUBLIC_DIR
    names = sorted(p.relative_to(public).as_posix() for p in public.rglob("*") if p.is_file())
    active = lifecycle.active_banks()
    assert names == ["catalog-counts.json"]
    counts = json.loads((public / "catalog-counts.json").read_text(encoding="utf-8"))["certifications"]
    expected = {c: sum(e.get("servedCount", e["questionCount"]) for e in active if e["certificationId"] == c) for c in ("aif-c01", "clf-c02", "pmp-2026", "saa-c03")}
    assert {k: v["total"] for k, v in counts.items()} == expected


def test_governance_report_is_in_sync_and_has_counts_only():
    from validators import source_registry
    report = build_governance_report.build_report(lifecycle.load_lifecycle(), source_registry.load_registry())
    on_disk = json.loads(build_governance_report.REPORT_PATH.read_text(encoding="utf-8"))
    assert report == on_disk
    assert report["legacyOriginalQuestionsDeactivated"] == 2867
    assert report["activeQuestions"] == sum(e["questionCount"] for e in lifecycle.active_banks())
    assert report["sources"]["authorized"] == 0
    assert copy.deepcopy(report) == report
