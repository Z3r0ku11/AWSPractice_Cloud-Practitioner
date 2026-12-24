"""PMP traceability matrix validation and coverage (counts only, no question text).

Chain: ECO > domain > task > enabler > competency > PMBOK 8 reference > concept > question > explanation.
The explanation is the question's own `explanation` field, so the matrix links question ids only.
"""
from __future__ import annotations
from collections import Counter

EXPECTED_DOMAINS = (("people", 33, 8), ("process", 41, 10), ("business-environment", 26, 8))
RELATION_TYPES = {"direct", "supporting", "contextual"}
REVIEW_STATUSES = {"pending-human-review", "human-reviewed"}
APPROACHES = ("predictive", "adaptive", "hybrid")


def structure_problems(skeleton: dict) -> list[str]:
    """ECO skeleton: 3 domains, 26 tasks (8/10/8), weights 33/41/26 and a verified enabler count."""
    problems: list[str] = []
    domains = skeleton.get("domains", [])
    if [(d["domainId"], d["weightPercent"], len(d["tasks"])) for d in domains] != list(EXPECTED_DOMAINS):
        problems.append("domains, weights or task counts differ from 33/41/26 and 8/10/8")
    tasks = [t for d in domains for t in d["tasks"]]
    if skeleton.get("totalTasks") != 26 or len(tasks) != 26:
        problems.append("task total is not 26")
    ids = [e["enablerId"] for t in tasks for e in t["enablers"]]
    if len(ids) != len(set(ids)):
        problems.append("duplicate enabler ids")
    if skeleton.get("enablersVerified") is True and skeleton.get("totalEnablers") != len(ids):
        problems.append(f"verified enabler count {skeleton.get('totalEnablers')} != {len(ids)} listed")
    for t in tasks:
        if t.get("enablerCount") != len(t["enablers"]):
            problems.append(f"{t['taskId']}: enablerCount does not match the enabler list")
    return problems


def reference_problems(refs: list[dict], concepts: list[dict]) -> list[str]:
    """PMBOK references carry edition, section, relation type and review status; pages are null unless verified."""
    problems: list[str] = []
    ref_ids = {r["refId"] for r in refs}
    if len(ref_ids) != len(refs):
        problems.append("duplicate PMBOK reference ids")
    for r in refs:
        for field in ("edition", "section", "sectionTitle"):
            if not r.get(field):
                problems.append(f"{r.get('refId')}: missing {field}")
        page = r.get("page")
        if page is not None and not (isinstance(page, int) and r.get("pageVerifiedAgainst")):
            problems.append(f"{r['refId']}: page {page!r} is set without pageVerifiedAgainst (page numbers must not be invented)")
        if page is None and r.get("pageStatus") != "pending-human-review":
            problems.append(f"{r['refId']}: null page must be marked pending-human-review")
    for c in concepts:
        if not c.get("pmbokReferences"):
            problems.append(f"{c['conceptId']}: no PMBOK reference")
        for link in c.get("pmbokReferences", []):
            if link.get("refId") not in ref_ids:
                problems.append(f"{c['conceptId']}: unknown reference {link.get('refId')}")
            if link.get("relationType") not in RELATION_TYPES:
                problems.append(f"{c['conceptId']}: invalid relationType {link.get('relationType')!r}")
            if link.get("reviewStatus") not in REVIEW_STATUSES:
                problems.append(f"{c['conceptId']}: invalid reviewStatus {link.get('reviewStatus')!r}")
    return problems


def matrix_problems(matrix: dict, records: list[dict]) -> list[str]:
    """Integrity of the generated matrix against its own parts and the authorized bank records."""
    problems = structure_problems({
        "domains": matrix.get("domains", []), "totalTasks": matrix.get("counts", {}).get("tasks"),
        "enablersVerified": matrix.get("enablersVerified"), "totalEnablers": matrix.get("counts", {}).get("enablers"),
    })
    problems += reference_problems(matrix.get("pmbokReferences", []), matrix.get("concepts", []))
    comp_ids = {c["competencyId"] for c in matrix.get("competencies", [])}
    concept_ids = {c["conceptId"] for c in matrix.get("concepts", [])}
    by_id = {r["questionId"]: r for r in records}
    seen: set[str] = set()
    for d in matrix.get("domains", []):
        for t in d["tasks"]:
            for e in t["enablers"]:
                if e.get("competencyId") not in comp_ids:
                    problems.append(f"{e['enablerId']}: unknown competency")
                if not e.get("conceptIds") or any(k not in concept_ids for k in e["conceptIds"]):
                    problems.append(f"{e['enablerId']}: missing or unknown concept")
                for qid in e.get("questionIds", []):
                    rec = by_id.get(qid)
                    if rec is None:
                        problems.append(f"{e['enablerId']}: question {qid} is not in the authorized bank")
                        continue
                    if rec.get("taskId") != t["taskId"] or e["enablerId"] not in rec.get("enablerIds", []):
                        problems.append(f"{qid}: task or enabler link does not match the record")
                    if not rec.get("explanation"):
                        problems.append(f"{qid}: no explanation")
                    seen.add(qid)
    unlinked = sorted(set(by_id) - seen)
    if unlinked:
        problems.append(f"{len(unlinked)} authorized question(s) are not linked to any enabler")
    return problems


def coverage_report(matrix: dict, records: list[dict]) -> dict:
    """Counts-only coverage of the matrix by the authorized PMP bank."""
    tasks = [(d["domainId"], t) for d in matrix["domains"] for t in d["tasks"]]
    enablers = [e for _, t in tasks for e in t["enablers"]]
    covered_enablers = [e for e in enablers if e.get("questionIds")]
    comp_cov = {c["competencyId"] for c in matrix["competencies"]}
    concept_cov = {c["conceptId"] for c in matrix["concepts"]}
    comp_hit, concept_hit = set(), set()
    for e in covered_enablers:
        comp_hit.add(e["competencyId"])
        concept_hit.update(e["conceptIds"])
    per_task = {t["taskId"]: sum(len(e.get("questionIds", [])) for e in t["enablers"]) for _, t in tasks}
    approach = Counter(r.get("developmentApproach") or "null" for r in records)
    total = len(records)
    by_domain = Counter(r.get("domainId") or "null" for r in records)
    by_difficulty = Counter(r.get("difficulty") or "null" for r in records)
    by_type = Counter(r.get("questionType") for r in records)
    return {
        "certificationId": matrix["certificationId"],
        "authorizedQuestions": total,
        "target": 500,
        "gapToTarget": max(0, 500 - total),
        "tasks": {"total": len(tasks), "withQuestions": sum(1 for v in per_task.values() if v), "questionsPerTask": per_task},
        "enablers": {"total": len(enablers), "withQuestions": len(covered_enablers), "withoutQuestions": len(enablers) - len(covered_enablers)},
        "competencies": {"total": len(comp_cov), "withQuestions": len(comp_hit)},
        "concepts": {"total": len(concept_cov), "withQuestions": len(concept_hit)},
        "pmbokReferences": {"total": len(matrix["pmbokReferences"]), "pagesVerified": sum(1 for r in matrix["pmbokReferences"] if r.get("page") is not None),
                            "pagesPendingHumanReview": sum(1 for r in matrix["pmbokReferences"] if r.get("page") is None)},
        "byDomain": dict(sorted(by_domain.items())),
        "byApproach": dict(sorted(approach.items())),
        "approachPercent": {k: (round(100 * v / total, 1) if total else None) for k, v in sorted(approach.items())},
        "byDifficulty": dict(sorted(by_difficulty.items())),
        "byQuestionType": dict(sorted(by_type.items())),
        "relationReview": dict(sorted(Counter(l["reviewStatus"] for c in matrix["concepts"] for l in c["pmbokReferences"]).items())),
    }
