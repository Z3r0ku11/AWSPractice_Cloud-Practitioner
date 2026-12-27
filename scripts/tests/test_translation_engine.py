import json
import pytest
import i18n_catalog as cat
import translation_engine as te


def mkq(i, text="Choose the best plan 5", expl="Because 5"):
    return {"questionId": i, "question": text, "explanation": expl,
            "options": [{"id": "a", "text": "Option 1"}, {"id": "b", "text": "Option 2"}]}


class Mock(te.TranslationProvider):
    def __init__(self, fail_first=0, bad=False):
        self.calls, self.fail_first, self.bad = 0, fail_first, bad

    def translate(self, items, glossary):
        self.calls += 1
        if self.calls <= self.fail_first:
            raise te.ProviderError("throttle")
        return {k: {"question": ("X " if not self.bad else "") + v["question"].replace("Choose", "Elija") if not self.bad else v["question"],
                    "options": {o: t.replace("Option", "Opción") for o, t in v["options"].items()},
                    "explanation": None if v["explanation"] is None else "Porque 5"} for k, v in items.items()}


def qs(n):
    return [mkq(f"q{i}") for i in range(n)]


def test_glossary_loaded():
    g = dict(te.load_glossary())
    assert g["sponsor"] == "patrocinador" and "Inglés" not in g


def test_estimate_no_provider_and_null_cost():
    r = te.estimate(qs(5), 2)
    assert r["batches"] == 3 and r["costUsdEst"] is None
    assert te.estimate(qs(5), 2, 1.0, 2.0)["costUsdEst"] is not None


def test_dry_run_cli_makes_no_writes_or_provider(monkeypatch, capsys, tmp_path):
    monkeypatch.setattr(cat, "load_bank", lambda b: qs(3))
    monkeypatch.setattr(cat, "load_sources", lambda b: {})
    assert te.main(["dry-run", "--bank", "pmp-2026", "--batch-size", "2", "--enable"]) == 0
    out = json.loads(capsys.readouterr().out)
    assert out["dryRun"] and out["batches"] == 2 and "Choose" not in json.dumps(out)


def test_bedrock_refuses_without_authorization(monkeypatch):
    monkeypatch.delenv("CPH_BEDROCK_AUTHORIZED", raising=False)
    with pytest.raises(te.BedrockNotAuthorized):
        te.BedrockProvider("m")
    with pytest.raises(te.BedrockNotAuthorized):
        te.BedrockProvider("m", authorized=True)  # env missing
    monkeypatch.setenv("CPH_BEDROCK_AUTHORIZED", "yes")
    with pytest.raises(te.BedrockNotAuthorized):
        te.BedrockProvider("m", authorized=False)


def test_cli_run_refused(monkeypatch, tmp_path):
    monkeypatch.delenv("CPH_BEDROCK_AUTHORIZED", raising=False)
    monkeypatch.setattr(cat, "load_bank", lambda b: qs(1))
    monkeypatch.setattr(cat, "load_sources", lambda b: {})
    assert te.main(["run", "--bank", "pmp-2026", "--provider", "bedrock", "--model-id", "m", "--state-dir", str(tmp_path),
                    "--enable"]) == 2


def test_engine_and_catalog_are_disabled_by_default(monkeypatch, capsys):
    monkeypatch.delenv("CPH_TRANSLATION_ENABLED", raising=False)
    monkeypatch.setattr(cat, "load_bank", lambda b: pytest.fail("must not load banks when disabled"))
    assert te.main(["dry-run", "--bank", "pmp-2026"]) == 2
    assert te.main(["run", "--bank", "pmp-2026", "--provider", "bedrock", "--authorize-bedrock", "--model-id", "m"]) == 2
    monkeypatch.setattr("sys.argv", ["i18n_catalog.py", "status"])
    assert cat.main() == 2
    assert "disabled" in capsys.readouterr().err


def test_env_var_enables_the_tooling(monkeypatch):
    monkeypatch.setenv("CPH_TRANSLATION_ENABLED", "yes")
    assert cat.translation_enabled([]) is True
    monkeypatch.setenv("CPH_TRANSLATION_ENABLED", "no")
    assert cat.translation_enabled([]) is False


def test_bedrock_uses_injected_client_only():
    import os
    os.environ["CPH_BEDROCK_AUTHORIZED"] = "yes"
    try:
        class C:
            def converse(self, **kw):
                return {"output": {"message": {"content": [{"text": json.dumps({"q0": {"question": "Elija 5"}})}]}}}
        p = te.BedrockProvider("m", authorized=True, client=C())
        assert p.translate({"q0": {}}, []) == {"q0": {"question": "Elija 5"}}
    finally:
        del os.environ["CPH_BEDROCK_AUTHORIZED"]


def run(tmp_path, provider, questions, **kw):
    return te.run("b", questions, {}, provider, tmp_path / "out", tmp_path / "st.json", glossary=[], sleep=lambda s: None, **kw)


def test_run_batches_checkpoint_and_resume(tmp_path):
    q = qs(5)
    p = Mock()
    r = run(tmp_path, p, q, batch_size=2, workers=3)
    assert r["batchesDone"] == 3 and len(list((tmp_path / "out").glob("auto-*.json"))) == 3
    assert not list(tmp_path.rglob("*.tmp"))
    p2 = Mock()
    r2 = run(tmp_path, p2, q, batch_size=2)
    assert p2.calls == 0 and r2["batchesDone"] == 0 and r2["batchesSkippedResume"] == 3


def test_resume_after_partial(tmp_path):
    q = qs(4)
    run(tmp_path, Mock(), q, batch_size=2, max_batches=1)
    p = Mock()
    r = run(tmp_path, p, q, batch_size=2)
    assert r["batchesDone"] == 1 and r["batchesSkippedResume"] == 1 and p.calls == 1


def test_retries_then_success_and_exhaustion(tmp_path):
    r = run(tmp_path, Mock(fail_first=2), qs(2), batch_size=2, retries=2, workers=1)
    assert r["batchesDone"] == 1
    t2 = tmp_path / "x"
    t2.mkdir()
    r = te.run("b", qs(2), {}, Mock(fail_first=9), t2 / "o", t2 / "s.json", batch_size=2, retries=1, glossary=[], sleep=lambda s: None)
    assert r["batchesFailed"] == 1 and not (t2 / "o").exists()
    assert json.loads((t2 / "s.json").read_text())["plan"][0]["status"] == "failed"


def test_quality_gate_blocks_untranslated_and_numbers(tmp_path):
    q = mkq("a", "This is a long question text number 7")
    good = {"question": "Esta es una pregunta larga número 7", "options": {"a": "Opción 1", "b": "Opción 2"}, "explanation": "Por 5"}
    assert te.quality_gate(q, good) == []
    assert "untranslated" in te.quality_gate(q, {**good, "question": q["question"]})
    assert "numbers-question" in te.quality_gate(q, {**good, "question": "Pregunta larga sin cifra"})
    assert "option-ids" in te.quality_gate(q, {**good, "options": {"a": "x", "z": "y"}})
    assert te.quality_gate(q, {**good, "explanation": None})
    r = run(tmp_path, Mock(bad=True), [q], batch_size=1, retries=0)
    assert r["batchesFailed"] == 1

