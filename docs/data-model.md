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
| validationStatus | {structural, technical} | structural: valid/invalid/pending; technical: verified/unverified/contradiction/invalid |
| publicationStatus | authorized/quarantined/pending | separate from validation |
| language | string | |
| contentVersion | string | |

Publication is decided by rules in `scripts/validators/publication_rules.json`, independent of validation. Quarantined records are stored outside the repo at `C:\AWSPractice\quarantine\`.
