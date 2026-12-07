# Data model
Common record for every certification, defined in `question-bank/schema/question.schema.json` (JSON Schema 2020-12). All 21 fields are required; unknown values are `null` (never invented).

| Field | Type | Notes |
|---|---|---|
| questionId | string | `<cert>-<source>-<origId or hash>` |
| certificationId | string | e.g. `clf-c02` |
| domainId | string/null | only when the source states it |
| taskId | string/null | only when the source states it |
| enablerIds | string[] | empty when unknown |
| question | string | |
| options | {id,text}[] | at least 2 |
| correctAnswers | string[] | option ids |
| questionType | single/multiple | |
| explanation | string/null | |
| difficulty | easy/medium/hard/null | |
| developmentApproach | predictive/adaptive/hybrid/null | PMP only, later |
| services | string[] | |
| sourceReferences | object[] | all merged origins preserved |
| license | {spdx,holder,notes} | |
| sourceCommit | string | |
| sourceLastVerified | string/null | |
| validationStatus | {structural, technical} | structural: valid/invalid/pending; technical: verified/ai-reviewed/unverified/contradiction/invalid |
| publicationStatus | authorized/quarantined/pending | separate from validation |
| language | string | |
| contentVersion | string | |

Publication is decided by rules in `scripts/validators/publication_rules.json`, independent of validation. Quarantined records are stored outside the repo at `C:\AWSPractice\quarantine\`.

## Bank files
`question-bank/aws/<cert>/bank.json` (copied unchanged to `app/public/data/<cert>.json`) is an envelope: `{"certificationId","contentVersion","count","questions":[...]}`. It holds authorized records only, sorted by `questionId`. Each `sourceReferences` entry also carries `sourceCommit`, `license` and `holder` of its origin, so merged exact duplicates keep every origin.

Quarantine entries (outside the repo) are `{"reasons":[...],"detail":[...],"record":{...}}`. Reasons: `schema-invalid`, `invalid-answer`, `unsupported-question-type` (ordering/matching items), `contradiction`, `provenance-not-documented`.

## Pipeline
`python scripts/build_bank.py` (import, validate, contradictions, publication, exact dedup, write), then `python scripts/build_public_bank.py` and `python scripts/validate_bank.py`. Exact key: SHA-256 of normalized question (a "Choose TWO" clause is ignored) plus sorted normalized option texts. Semantic candidates (question token Jaccard >= 0.8, option Jaccard >= 0.5) are reported only. A semantic pair with question Jaccard >= 0.9, option Jaccard >= 0.8, equal negation and different correct answer texts is treated as a contradiction. Contradicting records are never merged and all go to quarantine.
