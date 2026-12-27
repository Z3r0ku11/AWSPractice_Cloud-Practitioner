import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from validators.answer_distribution import distribution_problems, length_bias, position_report  # noqa: E402

LETTERS = "ABCD"


def make(i: int, correct: str, correct_len: int = 10, other_len: int = 10, domain: str = "people") -> dict:
    options = [{"id": letter, "text": "x" * (correct_len if letter == correct else other_len)} for letter in LETTERS]
    return {"questionId": f"q{i}", "domainId": domain, "questionType": "single", "correctAnswers": [correct], "options": options}


def balanced(n: int = 80, **kw) -> list[dict]:
    return [make(i, LETTERS[i % 4], **kw) for i in range(n)]


def test_balanced_bank_passes():
    qs = balanced(correct_len=10, other_len=10)
    assert distribution_problems(qs) == []
    assert position_report(qs)["letters"] == {"A": 20, "B": 20, "C": 20, "D": 20}


def test_all_a_fails_position():
    qs = [make(i, "A") for i in range(60)]
    problems = distribution_problems(qs)
    assert any("correct letter A" in p for p in problems)
    assert any("domain people" in p for p in problems)


def test_longest_correct_fails_length():
    qs = balanced(correct_len=30, other_len=10)
    assert length_bias(qs)["share"] == 1.0
    assert any("longest" in p for p in distribution_problems(qs))


def test_ties_do_not_count_as_longest():
    assert length_bias(balanced(correct_len=10, other_len=10))["correctLongest"] == 0


def test_multi_select_compares_means():
    long_multi = {"questionId": "m", "questionType": "multiple", "correctAnswers": ["A", "B"],
                  "options": [{"id": "A", "text": "x" * 30}, {"id": "B", "text": "x" * 30},
                              {"id": "C", "text": "x" * 10}, {"id": "D", "text": "x" * 10}, {"id": "E", "text": "x" * 10}]}
    short_multi = {**long_multi, "questionId": "n",
                   "options": [{"id": "A", "text": "x" * 5}, {"id": "B", "text": "x" * 5},
                               {"id": "C", "text": "x" * 10}, {"id": "D", "text": "x" * 10}, {"id": "E", "text": "x" * 10}]}
    assert length_bias([long_multi])["correctLongest"] == 1
    assert length_bias([short_multi])["correctLongest"] == 0
    assert position_report([long_multi, short_multi])["multiple"] == 2
    assert position_report([long_multi])["singles"] == 0


def test_domain_check_needs_enough_singles():
    qs = balanced(n=40, domain="a") + [make(100 + i, "A", domain="b") for i in range(10)]
    problems = distribution_problems(qs)
    assert not any("domain b" in p for p in problems)
