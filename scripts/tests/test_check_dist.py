import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from validators import check_dist  # noqa: E402

CERTS = ("clf-es", "aif-es", "saa-es")  # ACTIVE test banks; real legacy ids are INACTIVE in the repository manifest


def _entry(bank_id, lifecycle, path=None):
    return {"bankId": bank_id, "certificationId": bank_id.split("-")[0] + "-c0x", "language": "es", "version": "1",
            "lifecycle": lifecycle, "reason": None, "deactivatedAt": None, "questionCount": 1,
            "path": path or f"banks/{bank_id}/bank.json"}


def _q(qid, source="cloudcertprep"):
    return {"questionId": qid, "question": f"wording of {qid}", "publicationStatus": "authorized", "sourceReferences": [{"source": source}]}


def _bundle(dist, *ids):
    """The site's script, with these question ids in the quotes the minifier uses."""
    (dist / "assets" / "index-abc.js").write_text(";".join(f"`{i}`" for i in ids))


def _setup(tmp_path):
    dist, repo, quar = tmp_path / "dist", tmp_path / "repo", tmp_path / "quar"
    (dist / "data").mkdir(parents=True)
    (dist / "assets").mkdir()
    (dist / "index.html").write_text("<html></html>")
    _bundle(dist, "clf-es-1", "clf-es-2", "clf-es-3")
    entries = []
    for bank in CERTS:
        entry = _entry(bank, "ACTIVE")
        entries.append(entry)
        qs = [_q(f"{bank}-{i}") for i in range(1, 6)]
        (repo / "banks" / bank).mkdir(parents=True)
        (repo / "banks" / bank / "bank.json").write_text(json.dumps({"questions": qs}))
        (quar / entry["certificationId"]).mkdir(parents=True)
        (quar / entry["certificationId"] / "quarantine.json").write_text(json.dumps([{"record": {"questionId": f"{bank}-q1"}}]))
    (dist / "data" / "catalog-counts.json").write_text("{}")
    return dist, repo, quar, entries


def _check(dist, repo, quar, entries, **kw):
    return check_dist.check(dist, repo, quar, entries=entries, sources=[], **kw)


def test_clean_dist_has_no_problems(tmp_path):
    dist, repo, quar, entries = _setup(tmp_path)
    problems, stats = _check(dist, repo, quar, entries)
    assert problems == []
    assert stats["questions"] == 3 and stats["quarantinedIds"] == 3


def test_flags_quarantined_id_pdf_and_unauthorized_source(tmp_path):
    dist, repo, quar, entries = _setup(tmp_path)
    (dist / "doc.pdf").write_bytes(b"%PDF")
    (dist / "pmi").mkdir()
    (dist / "pmi" / "eco.txt").write_text("x")
    path = repo / "banks" / "clf-es" / "bank.json"
    path.write_text(json.dumps({"questions": [_q("clf-es-1", "awsPractice")]}))
    _bundle(dist, "clf-es-1", "clf-es-q1")
    problems = "\n".join(_check(dist, repo, quar, entries)[0])
    assert "doc.pdf" in problems
    assert "pmi/eco.txt" in problems
    assert "quarantined questionId clf-es-q1" in problems
    assert "unauthorized source awsPractice" in problems


def test_flags_credentials_and_unexpected_data_file(tmp_path):
    dist, repo, quar, entries = _setup(tmp_path)
    (dist / "assets" / "index-abc.js").write_text('var k="' + "AKIA" + "B" * 16 + '"')
    (dist / "data" / "extra.json").write_text("{}")
    problems = "\n".join(_check(dist, repo, quar, entries)[0])
    assert "aws-access-key-id" in problems
    assert "unexpected data file: data/extra.json" in problems


def test_ci_mode_does_not_require_quarantine_folder(tmp_path):
    dist, repo, quar, entries = _setup(tmp_path)
    missing = tmp_path / "nowhere"
    assert any("quarantine file missing" in p for p in _check(dist, repo, missing, entries)[0])
    assert _check(dist, repo, missing, entries, require_quarantine=False)[0] == []


def test_fails_when_a_legacy_bank_is_placed_in_dist(tmp_path):
    dist, repo, quar, entries = _setup(tmp_path)
    entries.append(_entry("clf-c02", "INACTIVE", "legacy/clf-c02/bank.json"))
    (repo / "legacy" / "clf-c02").mkdir(parents=True)
    (repo / "legacy" / "clf-c02" / "bank.json").write_text(json.dumps({"questions": [_q("legacy-1")]}))
    (quar / "clf-c0x").mkdir(exist_ok=True)
    (dist / "data" / "clf-c02.json").write_text(json.dumps({"questions": [_q("legacy-1")]}))
    problems = "\n".join(_check(dist, repo, quar, entries)[0])
    assert "INACTIVE bank in dist: data/clf-c02.json" in problems


def test_fails_on_archived_catalog_and_i18n_folder(tmp_path):
    dist, repo, quar, entries = _setup(tmp_path)
    (dist / "data" / "i18n" / "es-419").mkdir(parents=True)
    (dist / "data" / "i18n" / "es-419" / "pmp-2026.json").write_text("{}")
    problems = "\n".join(_check(dist, repo, quar, entries)[0])
    assert "translated catalog in dist: data/i18n/es-419/pmp-2026.json" in problems


def test_fails_when_an_active_bank_is_placed_in_dist(tmp_path):
    dist, repo, quar, entries = _setup(tmp_path)
    (dist / "data" / "aif-es.json").write_text(json.dumps({"questions": [_q(f"aif-es-{i}") for i in range(1, 6)]}))
    problems = "\n".join(_check(dist, repo, quar, entries)[0])
    assert "ACTIVE bank in dist: data/aif-es.json" in problems
    assert "aif-es: 5 questions in dist; the free demo allows 3" in problems


def test_fails_when_the_site_carries_more_than_the_demo(tmp_path):
    dist, repo, quar, entries = _setup(tmp_path)
    _bundle(dist, "clf-es-1", "clf-es-2", "clf-es-3", "clf-es-4")
    assert _check(dist, repo, quar, entries)[0] == ["clf-es: 4 questions in dist; the free demo allows 3"]
    # The wording alone is enough: dropping the id does not hide a question.
    (dist / "assets" / "index-abc.js").write_text(";".join(f"`wording of clf-es-{i}`" for i in range(1, 6)))
    assert _check(dist, repo, quar, entries)[0] == ["clf-es: 5 questions in dist; the free demo allows 3"]


def test_fails_on_a_legacy_question_anywhere(tmp_path):
    dist, repo, quar, entries = _setup(tmp_path)
    entries.append(_entry("old-bank", "INACTIVE", "legacy/bank.json"))
    (repo / "legacy").mkdir()
    (repo / "legacy" / "bank.json").write_text(json.dumps({"questions": [_q("old-1")]}))
    (quar / "old-c0x").mkdir()
    (quar / "old-c0x" / "quarantine.json").write_text("[]")
    _bundle(dist, "old-1")
    assert _check(dist, repo, quar, entries)[0] == ["legacy questionId old-1 in dist"]


def test_missing_counts_are_flagged(tmp_path):
    dist, repo, quar, entries = _setup(tmp_path)
    (dist / "data" / "catalog-counts.json").unlink()
    assert _check(dist, repo, quar, entries)[0] == ["missing data file: catalog-counts.json"]


def test_manifest_detects_changed_missing_and_extra_files(tmp_path):
    dist, _, _, _ = _setup(tmp_path)
    (dist / "version.json").write_text('{"commit":"a"}')
    assert check_dist.verify_manifest(dist) == ["manifest.json is missing from dist"]
    assert check_dist.write_manifest(dist) == 3
    assert check_dist.verify_manifest(dist) == []
    (dist / "version.json").write_text('{"commit":"b"}')  # excluded from the manifest
    assert check_dist.verify_manifest(dist) == []
    (dist / "assets" / "index-abc.js").write_text("console.log(2)")
    (dist / "index.html").unlink()
    (dist / "assets" / "extra.js").write_text("x")
    problems = "\n".join(check_dist.verify_manifest(dist))
    assert "hash mismatch assets/index-abc.js" in problems
    assert "missing file index.html" in problems
    assert "file not in manifest assets/extra.js" in problems
