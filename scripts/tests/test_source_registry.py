import json

import pytest

from importers.common import build_record
from validators import source_registry as reg
from validators.publication import decide, load_rules

EXPECTED = {
    "clf-c02": {"Examundo", "CertifyDeck", "CertificaTest", "dominickcg"},
    "saa-c03": {"Anedre", "L1TnzO", "Examundo", "Auladex"},
    "pmp-2026": {"The Work Gym", "Sazert", "Examundo", "Material autorizado de Udemy"},
}


def entry(**kw):
    base = {"sourceId": "s-1", "certificationId": "clf-c02", "name": "S", "url": None, "language": "es", "license": None,
            "reuseAuthorization": None, "status": "registered", "evidenceRef": None}
    return {**base, **kw}


def test_seeded_registry_lists_owner_sources_and_authorizes_none():
    sources = reg.load_registry()
    for cert, names in EXPECTED.items():
        assert {s["name"] for s in reg.sources_for(cert, sources)} == names
    assert reg.sources_for("aif-c01", sources) == []
    assert reg.authorized_sources(sources) == set()
    for s in sources:  # nothing invented
        assert (s["url"] is None or s["url"].startswith("https://github.com/")) and s["license"] is None and s["reuseAuthorization"] is None and s["evidenceRef"] is None
        assert s["language"] == "es" and s["status"] == "registered"
        assert reg.gate(s) == "registered" and reg.researchable(s)


def test_uncertain_permissions_are_registered_not_quarantined_and_never_authorized():
    assert reg.gate(entry()) == "registered"
    assert reg.gate(entry(status="authorized")) == "registered"
    assert reg.gate(entry(license="CC-BY-4.0")) == "registered"
    assert reg.gate(entry(license="CC-BY-4.0", reuseAuthorization="owner-email")) == "registered"
    assert reg.gate(entry(license=" ", reuseAuthorization="x", evidenceRef="y")) == "registered"
    assert reg.gate(None) == "quarantined"
    assert reg.gate(entry(status="surprise")) == "quarantined"
    assert reg.gate(entry(status="quarantined", license="MIT", reuseAuthorization="x", evidenceRef="y")) == "quarantined"
    full = dict(license="CC-BY-4.0", reuseAuthorization="owner-email", evidenceRef="docs/ev.md")
    assert reg.gate(entry(**full)) == "authorized"  # documented reuse is enough, no manual status flip
    assert reg.gate(entry(status="authorized", **full)) == "authorized"


def test_research_needs_no_license_or_approval():
    assert reg.researchable(entry()) and reg.researchable(entry(status="quarantined"))
    assert not reg.researchable(None)


def test_validate_registry_reports_problems():
    assert reg.validate_registry({"sources": [entry(status="x"), entry(language="en")]}) == [
        "sources/0:unknown-status", "sources/1:language-not-es", "sources/1:duplicate-sourceId"]
    assert reg.validate_registry({"sources": [{"sourceId": "a"}]})[0].startswith("sources/0:missing-")
    assert reg.validate_registry([]) == ["sources:not-a-list"]


def test_load_registry_errors(tmp_path):
    with pytest.raises(reg.RegistryError):
        reg.load_registry(tmp_path / "none.json")
    bad = tmp_path / "s.json"
    bad.write_text(json.dumps({"sources": [entry(status="x")]}))
    with pytest.raises(reg.RegistryError):
        reg.load_registry(bad)


def test_every_registered_source_has_a_non_authorizing_publication_rule():
    rules = load_rules()["sources"]
    assert load_rules()["version"] == 1
    for s in reg.load_registry():
        rule = rules[s["sourceId"]]
        assert rule["decision"] in ("pending", "quarantined") and rule["registryGoverned"] is True


def _new_source_record(source_id):
    rec = build_record(certification_id="clf-c02", source="cloudcertprep", orig_id="1", question="Pregunta", options=["a", "b"],
                       correct_letters=["A"], question_type="single")
    rec["sourceReferences"][0]["source"] = source_id
    rec["validationStatus"] = {"structural": "valid", "technical": "unverified"}
    return rec


def test_new_source_records_publish_only_when_registry_says_authorized():
    rules, rec = load_rules(), _new_source_record("s-1")
    assert decide(rec, rules, [entry()]) == ("pending", "reuse-not-documented")
    assert decide(rec, rules, [entry(status="authorized")]) == ("pending", "reuse-not-documented")
    assert decide(rec, rules, [entry(status="quarantined")])[0] == "quarantined"
    ok = entry(license="CC-BY-4.0", reuseAuthorization="owner-email", evidenceRef="e")
    assert decide(rec, rules, [ok]) == ("authorized", None)
    # statuses stay separate fields: decide never edits validationStatus
    assert rec["validationStatus"] == {"structural": "valid", "technical": "unverified"}
    rec["validationStatus"]["technical"] = "needs-review"
    assert decide(rec, rules, [ok]) == ("pending", "technical-review-required")
    rec["validationStatus"]["technical"] = "invalid"
    assert decide(rec, rules, [ok])[0] == "quarantined"


def test_registry_governed_rule_without_registry_entry_is_not_authorized():
    rules = {"sources": {"ghost": {"decision": "authorized", "registryGoverned": True}}}
    assert decide(_new_source_record("ghost"), rules, [])[0] == "quarantined"
