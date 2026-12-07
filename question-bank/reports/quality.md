# Quality report

Counts only. No question text. The percentages in the app are not part of this report.

## clf-c02
| Source | Read | Valid | Invalid | Invalid answer | Contradiction | Exact dup merged | Authorized | Quarantined | Pending |
|---|---|---|---|---|---|---|---|---|---|
| aws-ccp-trainer | 400 | 400 | 0 | 0 | 0 | 0 | 400 | 0 | 0 |
| awsPractice | 1235 | 1235 | 0 | 0 | 6 | 365 | 0 | 1235 | 0 |
| cloudcertprep | 1050 | 1050 | 0 | 0 | 12 | 0 | 1038 | 12 | 0 |
| original | 1142 | 1142 | 0 | 0 | 16 | 154 | 0 | 1142 | 0 |

| Metric | Value |
|---|---|
| Authorized records (bank.json) | 1438 |
| Quarantined records | 1870 |
| Exact duplicate groups merged | 495 |
| Semantic candidate pairs (reported only) | 250 |
| Records quarantined for exact contradiction | 25 |
| Records quarantined for semantic contradiction candidate | 9 |
| Rule-quarantined records that duplicate an authorized record | 700 |
| Authorized without domainId | 0 |
| Authorized with taskId | 404 |

Quarantine reasons (input records): `{"awsPractice": {"contradiction": 6, "provenance-not-documented": 1229}, "cloudcertprep": {"contradiction": 12}, "original": {"contradiction": 16, "provenance-not-documented": 1126}}`

## aif-c01
| Source | Read | Valid | Invalid | Invalid answer | Contradiction | Exact dup merged | Authorized | Quarantined | Pending |
|---|---|---|---|---|---|---|---|---|---|
| cloudcertprep | 419 | 409 | 10 | 10 | 0 | 0 | 409 | 10 | 0 |

| Metric | Value |
|---|---|
| Authorized records (bank.json) | 409 |
| Quarantined records | 10 |
| Exact duplicate groups merged | 0 |
| Semantic candidate pairs (reported only) | 0 |
| Records quarantined for exact contradiction | 0 |
| Records quarantined for semantic contradiction candidate | 0 |
| Rule-quarantined records that duplicate an authorized record | 0 |
| Authorized without domainId | 0 |
| Authorized with taskId | 409 |

Quarantine reasons (input records): `{"cloudcertprep": {"unsupported-question-type": 10}}`

## saa-c03
| Source | Read | Valid | Invalid | Invalid answer | Contradiction | Exact dup merged | Authorized | Quarantined | Pending |
|---|---|---|---|---|---|---|---|---|---|
| ai-original | 500 | 500 | 0 | 0 | 0 | 0 | 500 | 0 | 0 |
| cloudcertprep | 20 | 20 | 0 | 0 | 0 | 0 | 20 | 0 | 0 |

| Metric | Value |
|---|---|
| Authorized records (bank.json) | 520 |
| Quarantined records | 0 |
| Exact duplicate groups merged | 0 |
| Semantic candidate pairs (reported only) | 0 |
| Records quarantined for exact contradiction | 0 |
| Records quarantined for semantic contradiction candidate | 0 |
| Rule-quarantined records that duplicate an authorized record | 0 |
| Authorized without domainId | 0 |
| Authorized with taskId | 500 |

## pmp-2026
| Source | Read | Valid | Invalid | Invalid answer | Contradiction | Exact dup merged | Authorized | Quarantined | Pending |
|---|---|---|---|---|---|---|---|---|---|
| ai-original | 351 | 351 | 0 | 0 | 0 | 0 | 351 | 0 | 0 |

| Metric | Value |
|---|---|
| Authorized records (bank.json) | 351 |
| Quarantined records | 0 |
| Exact duplicate groups merged | 0 |
| Semantic candidate pairs (reported only) | 0 |
| Records quarantined for exact contradiction | 0 |
| Records quarantined for semantic contradiction candidate | 0 |
| Rule-quarantined records that duplicate an authorized record | 0 |
| Authorized without domainId | 0 |
| Authorized with taskId | 351 |
