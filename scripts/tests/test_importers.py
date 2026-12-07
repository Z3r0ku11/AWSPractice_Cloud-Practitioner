import json

import yaml

from importers import ai_original, awspractice_yaml, cloudcertprep, original_md, pmp_stub, trainer_html
from importers.common import build_record, ensure_unique_ids

EXAM = """---
layout: exam
---
# Practice Exam 7
1. Which interface manages resources?
    - A. AWS CLI.
    - B. AWS API.
    - C. AWS SDK.
    - D. AWS Management Console.
    <details markdown=1><summary markdown='span'>Answer</summary>
      Correct answer: D
    </details>
2. Which are reliability related? (Choose TWO)
    - A. Least privilege.
    - B. Automatic provisioning.
    - C. Global services.
    - D. Compensation.
    - E. Quick recovery.
    <details markdown=1><summary markdown='span'>Answer</summary>
      Correct answer: B, E
    </details>
3. Which two serve content faster? (Choose TWO)
    - A. Storage Gateway
    - B. Amazon S3
    - C. EFS
    - D. Glacier
    - E. CloudFront
    <details markdown=1><summary markdown="span">Answer</summary>
    Correct Answer: BE
    Explanation:
    - <https://aws.amazon.com/cloudfront/>
    </details
4. Pick one.
    - A. One
    - B. Two
    <br/> (continued option text)
    <details markdown=1><summary markdown='span'>Answer</summary>
    Correct Answer: AC
    </details>
"""


def test_original_answer_variants():
    recs = original_md.parse_exam_text(EXAM, 7, "practice-exam/practice-exam-7.md")
    assert [r["correctAnswers"] for r in recs] == [["D"], ["B", "E"], ["B", "E"], ["A", "C"]]
    assert [r["questionType"] for r in recs] == ["single", "multiple", "multiple", "multiple"]
    assert recs[0]["questionId"] == "clf-c02-original-exam7-q1"
    assert recs[0]["explanation"] is None
    assert recs[2]["explanation"] == "- <https://aws.amazon.com/cloudfront/>"
    assert recs[3]["options"][1]["text"] == "Two (continued option text)"
    assert recs[0]["domainId"] is None and recs[0]["taskId"] is None


def test_parse_answer_letters():
    p = original_md.parse_answer_letters
    assert p("D") == ["D"]
    assert p("B, E") == ["B", "E"]
    assert p("B,E") == ["B", "E"]
    assert p("AC") == ["A", "C"]
    assert p("A and C") == ["A", "C"]
    assert p("A, B, C") == ["A", "B", "C"]
    assert p("see below") == []


def test_cloudcertprep_entry(tmp_path):
    folder = tmp_path / "cloudcertprep" / "src" / "data" / "clf-c02"
    folder.mkdir(parents=True)
    (folder / "domain1.json").write_text(
        json.dumps(
            [
                {"id": "q1", "question": "Q one?", "options": {"A": "a", "B": "b"}, "answer": "B", "explanation": "e",
                 "isMultiAnswer": False, "taskStatement": None, "lastVerified": "2026-06-15", "services": ["S3"]},
                {"id": "q2", "question": "Q two?", "options": {"A": "a", "B": "b", "C": "c"}, "answer": ["A", "C"],
                 "explanation": "", "isMultiAnswer": True, "taskStatement": "1.2"},
            ]
        ),
        encoding="utf-8",
    )
    (folder / "domain2.json").write_text("[]", encoding="utf-8")
    recs = cloudcertprep.import_cloudcertprep("clf-c02", tmp_path)
    assert [r["domainId"] for r in recs] == ["D1", "D1"]
    assert recs[0]["taskId"] is None and recs[1]["taskId"] == "1.2"
    assert recs[0]["correctAnswers"] == ["B"] and recs[1]["correctAnswers"] == ["A", "C"]
    assert recs[1]["questionType"] == "multiple" and recs[1]["explanation"] is None
    assert recs[0]["services"] == ["S3"] and recs[0]["sourceLastVerified"] == "2026-06-15"
    assert recs[0]["sourceReferences"][0]["sourceCommit"] == "e206b62"


def test_cloudcertprep_unsupported_type_is_marked():
    rec = cloudcertprep.convert_entry(
        "aif-c01", 1,
        {"id": "x", "type": "ordering", "question": "Order", "options": {"A": "a", "B": "b"}, "correctOrder": ["B", "A"]},
        "f.json",
    )
    assert rec["correctAnswers"] == []
    assert rec["sourceReferences"][0]["sourceQuestionType"] == "ordering"


HTML = """<html><head><script>var evil = function(){ throw new Error('must not run'); }; evil();</script></head>
<body><script type="application/json" id="bank">{"bankVersion":3,"questions":[
{"id":"d1-a-0001","domain":1,"task":"1.1","type":"single","difficulty":3,"services":["EC2"],
 "stem":"Stem?","choices":["w","x","y","z"],"answer":[2],"explanation":"because","whyWrong":[],"note":null,"added":"2026-07-08"},
{"id":"d4-b-0002","domain":4,"task":"4.2","type":"multi","difficulty":1,"services":[],
 "stem":"Stem two?","choices":["a","b","c","d","e"],"answer":[0,4],"explanation":"x"}
]}</script></body></html>"""


def test_trainer_static_extraction(tmp_path):
    folder = tmp_path / "aws-ccp-trainer"
    folder.mkdir()
    (folder / "index.html").write_text(HTML, encoding="utf-8")
    recs = trainer_html.import_trainer(tmp_path)
    assert len(recs) == 2
    assert recs[0]["correctAnswers"] == ["C"] and recs[0]["difficulty"] == "hard"
    assert recs[0]["domainId"] == "D1" and recs[0]["taskId"] == "1.1" and recs[0]["services"] == ["EC2"]
    assert recs[1]["correctAnswers"] == ["A", "E"] and recs[1]["questionType"] == "multiple"
    assert recs[1]["domainId"] == "D4"


def test_awspractice_text_answers_and_double_hash(tmp_path):
    folder = tmp_path / "awsPractice" / "app" / "config"
    folder.mkdir(parents=True)
    (folder / "exam_1.yaml").write_text(
        yaml.safe_dump(
            {"questions": [
                {"question": "One?", "options": ["red", "green", "blue"], "answer": "green", "info": "i", "did_you_know": []},
                {"question": "Two?", "options": ["a", "b", "c", "d"], "answer": "a##d", "info": "j", "did_you_know": []},
                {"question": "Bad?", "options": ["a", "b"], "answer": "zzz", "info": "k", "did_you_know": []},
            ]}
        ),
        encoding="utf-8",
    )
    recs = awspractice_yaml.import_awspractice(tmp_path)
    assert recs[0]["correctAnswers"] == ["B"] and recs[0]["questionType"] == "single"
    assert recs[1]["correctAnswers"] == ["A", "D"] and recs[1]["questionType"] == "multiple"
    assert recs[2]["correctAnswers"] == []  # unmatched answer text is never guessed
    assert recs[0]["explanation"] == "i"
    assert recs[0]["sourceReferences"][0]["source"] == "awsPractice"
    assert "documentedSource" not in recs[0]["sourceReferences"][0]


def test_yaml_is_loaded_with_safe_load_only():
    src = (awspractice_yaml.__file__)
    text = open(src, encoding="utf-8").read()
    assert "safe_load" in text and "yaml.load(" not in text


def test_pmp_stub_loads_verified_skeleton_and_only_authored_records():
    sk = pmp_stub.build_skeleton()
    assert sk["totalTasks"] == 26
    assert [d["taskCount"] for d in sk["domains"]] == [8, 10, 8]
    assert sum(d["weightPercent"] for d in sk["domains"]) == 100
    assert sk["enablersVerified"] is True and sk["totalEnablers"] == 138
    records = pmp_stub.import_pmp()
    assert all(r["sourceReferences"][0]["source"] == "ai-original" for r in records)
    assert all(r["certificationId"] == "pmp-2026" for r in records)


def test_ensure_unique_ids():
    mk = lambda: build_record(certification_id="clf-c02", source="original", orig_id="x", question="q",
                              options=["a", "b"], correct_letters=["A"], question_type="single")
    recs = [mk(), mk(), mk()]
    ensure_unique_ids(recs)
    assert len({r["questionId"] for r in recs}) == 3

def _authored(tmp_path, ids):
    folder = tmp_path / "pmp-2026"
    folder.mkdir()
    (folder / "references.json").write_text(json.dumps({"references": {"g": "Guide section"}}), encoding="utf-8")
    items = [{"id": i, "t": "people-t01", "q": "Question " + i, "o": ["right", "w1", "w2", "w3"], "w": ["a", "b", "c"], "e": "why",
              "r": ["g"], "df": "m", "a": "a", "en": [1]} for i in ids]
    (folder / "d1-01.json").write_text(json.dumps({"domain": "people", "questions": items}), encoding="utf-8")
    return tmp_path


def test_balanced_order_is_deterministic_and_keeps_option_zero_correct():
    counts = {"A": 5, "B": 1, "C": 3, "D": 3}
    order = ai_original.balanced_order("pmp-2026-x", 4, counts)
    assert order == ai_original.balanced_order("pmp-2026-x", 4, dict(counts))
    assert sorted(order) == [0, 1, 2, 3] and order.index(0) == 1  # B is the least used letter


def test_new_items_are_balanced_and_frozen_ids_keep_shuffled_order(tmp_path):
    ids = [f"people-t01-{n:02d}" for n in range(1, 41)]
    root = _authored(tmp_path, ids)
    frozen_ids = ids[:10]
    base = {r["questionId"]: r for r in ai_original.import_ai_original("pmp-2026", root, frozen={})}
    frozen = {ai_original.record_id("pmp-2026", i): base[ai_original.record_id("pmp-2026", i)]["correctAnswers"] for i in frozen_ids}
    recs = {r["questionId"]: r for r in ai_original.import_ai_original("pmp-2026", root, frozen=frozen)}
    again = {r["questionId"]: r for r in ai_original.import_ai_original("pmp-2026", root, frozen=frozen)}
    assert recs == again
    for qid, letters in frozen.items():
        assert recs[qid]["correctAnswers"] == letters == base[qid]["correctAnswers"]
        assert recs[qid]["options"] == base[qid]["options"]
    new = [r for qid, r in recs.items() if qid not in frozen]
    assert len(new) == 30
    combined = [r["correctAnswers"][0] for r in recs.values()]
    shares = {letter: combined.count(letter) / len(combined) for letter in "ABCD"}
    assert all(0.20 <= s <= 0.30 for s in shares.values()), shares


def test_without_frozen_file_every_item_uses_shuffled_order(tmp_path):
    root = _authored(tmp_path, ["people-t01-01", "people-t01-02"])
    recs = ai_original.import_ai_original("pmp-2026", root, frozen={})
    for r in recs:
        order = ai_original.shuffled_order("pmp-2026-" + r["questionId"].split("ai-original-")[1], 4)
        assert r["options"][order.index(0)]["text"] == "right"
