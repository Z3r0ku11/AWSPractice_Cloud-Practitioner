import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from validators import secret_scan  # noqa: E402


def test_detects_aws_access_key_id_without_echoing_it():
    text = 'key = "' + "AKIA" + "A" * 16 + '"'
    assert secret_scan.scan_text(text) == [(1, "aws-access-key-id")]


def test_detects_private_key_block_and_credential_assignment():
    assert secret_scan.scan_text("-----BEGIN " + "RSA PRIVATE KEY-----") == [(1, "private-key-block")]
    assert secret_scan.scan_text('password = "' + "x" * 14 + '"') == [(1, "hardcoded-credential")]


def test_clean_text_has_no_findings():
    assert secret_scan.scan_text("const storageKey = (certId) => `cph:v1:${certId}:progress`") == []


def test_dist_problems_flags_env_and_quarantined_paths(tmp_path, monkeypatch):
    dist = tmp_path / "dist"
    (dist / "data").mkdir(parents=True)
    (dist / ".env").write_text("X=1")
    (dist / "data" / "clf-c02.json").write_text('{"source": "awsPractice"}')
    monkeypatch.setattr(secret_scan, "DIST", dist)
    monkeypatch.setattr(secret_scan, "QUARANTINE_ROOT", tmp_path / "none")
    problems = secret_scan.dist_problems(secret_scan.dist_files())
    assert any("forbidden file .env" in p for p in problems)
    assert any("awsPractice reference" in p for p in problems)
