"""Quality gate: no legacy (INACTIVE) question reaches public data or dist, and no secret is tracked."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from validators import lifecycle, secret_scan  # noqa: E402

REPO = lifecycle.REPO_ROOT
PUBLIC = REPO / "app" / "public" / "data"
DIST_DATA = REPO / "app" / "dist" / "data"


def _legacy_ids() -> set[str]:
    ids: set[str] = set()
    for entry in lifecycle.by_state(lifecycle.load_lifecycle(), "INACTIVE"):
        path = REPO / entry["path"]
        files = [path] if path.is_file() else sorted(path.rglob("*.json")) if path.is_dir() else []
        for f in files:
            data = json.loads(f.read_text(encoding="utf-8"))
            records = data.get("questions", []) if isinstance(data, dict) else data
            ids.update(r["questionId"] for r in records if isinstance(r, dict) and "questionId" in r)
    return ids


def _published_ids(folder: Path) -> set[str]:
    ids: set[str] = set()
    if not folder.is_dir():
        return ids
    for f in folder.rglob("*.json"):
        data = json.loads(f.read_text(encoding="utf-8"))
        records = data.get("questions", []) if isinstance(data, dict) else []
        ids.update(r["questionId"] for r in records if isinstance(r, dict) and "questionId" in r)
    return ids


def test_legacy_ids_are_discoverable():
    assert len(_legacy_ids()) > 0


def test_no_legacy_question_in_public_data():
    assert not (_legacy_ids() & _published_ids(PUBLIC))


def test_no_legacy_question_in_dist_when_built():
    assert not (_legacy_ids() & _published_ids(DIST_DATA))


def test_secret_scan_tracked_files_clean():
    hits = [(str(p), rule) for p in secret_scan.tracked_files() for _, rule in secret_scan.scan_file(p)]
    assert hits == []


def test_secret_scan_dist_clean_when_built():
    if not secret_scan.DIST.is_dir():
        return
    files = secret_scan.dist_files()
    assert secret_scan.dist_problems(files) == []
    assert [(str(p), r) for p in files for _, r in secret_scan.scan_file(p)] == []
