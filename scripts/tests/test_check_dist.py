import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from validators import check_dist  # noqa: E402

CERTS = check_dist.CERTS


def _q(qid, source="cloudcertprep"):
    return {"questionId": qid, "publicationStatus": "authorized", "sourceReferences": [{"source": source}]}


def _setup(tmp_path):
    dist, banks, quar = tmp_path / "dist", tmp_path / "banks", tmp_path / "quar"
    (dist / "data").mkdir(parents=True)
    (dist / "assets").mkdir()
    (dist / "index.html").write_text("<html></html>")
    (dist / "assets" / "index-abc.js").write_text("console.log(1)")
    for cert in CERTS:
        qs = [_q(f"{cert}-1")]
        (banks / cert).mkdir(parents=True)
        (banks / cert / "bank.json").write_text(json.dumps({"questions": qs}))
        (dist / "data" / f"{cert}.json").write_text(json.dumps({"questions": qs}))
        (quar / cert).mkdir(parents=True)
        (quar / cert / "quarantine.json").write_text(json.dumps([{"record": {"questionId": f"{cert}-q1"}}]))
    (dist / "data" / "catalog-counts.json").write_text("{}")
    return dist, banks, quar


def test_clean_dist_has_no_problems(tmp_path):
    dist, banks, quar = _setup(tmp_path)
    problems, stats = check_dist.check(dist, banks, quar)
    assert problems == []
    assert stats["questions"] == 3 and stats["quarantinedIds"] == 3


def test_flags_quarantined_id_pdf_and_unauthorized_source(tmp_path):
    dist, banks, quar = _setup(tmp_path)
    (dist / "doc.pdf").write_bytes(b"%PDF")
    (dist / "pmi").mkdir()
    (dist / "pmi" / "eco.txt").write_text("x")
    path = dist / "data" / "clf-c02.json"
    path.write_text(json.dumps({"questions": [_q("clf-c02-1"), _q("clf-c02-q1", "awsPractice")]}))
    problems = "\n".join(check_dist.check(dist, banks, quar)[0])
    assert "doc.pdf" in problems
    assert "pmi/eco.txt" in problems
    assert "quarantined questionId clf-c02-q1" in problems
    assert "unauthorized source awsPractice" in problems


def test_flags_credentials_and_unexpected_data_file(tmp_path):
    dist, banks, quar = _setup(tmp_path)
    (dist / "assets" / "index-abc.js").write_text('var k="' + "AKIA" + "B" * 16 + '"')
    (dist / "data" / "extra.json").write_text("{}")
    problems = "\n".join(check_dist.check(dist, banks, quar)[0])
    assert "aws-access-key-id" in problems
    assert "unexpected data file: data/extra.json" in problems


def test_ci_mode_does_not_require_quarantine_folder(tmp_path):
    dist, banks, quar = _setup(tmp_path)
    missing = tmp_path / "nowhere"
    assert any("quarantine file missing" in p for p in check_dist.check(dist, banks, missing)[0])
    assert check_dist.check(dist, banks, missing, require_quarantine=False)[0] == []


def test_manifest_detects_changed_missing_and_extra_files(tmp_path):
    dist, _, _ = _setup(tmp_path)
    (dist / "version.json").write_text('{"commit":"a"}')
    assert check_dist.verify_manifest(dist) == ["manifest.json is missing from dist"]
    assert check_dist.write_manifest(dist) == 6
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
