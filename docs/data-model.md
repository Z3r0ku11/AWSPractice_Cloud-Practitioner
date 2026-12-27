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
`question-bank/aws/<cert>/bank.json` is an envelope: `{"certificationId","contentVersion","count","questions":[...]}`. It holds authorized records only, sorted by `questionId`. Each `sourceReferences` entry also carries `sourceCommit`, `license` and `holder` of its origin, so merged exact duplicates keep every origin.

Quarantine entries (outside the repo) are `{"reasons":[...],"detail":[...],"record":{...}}`. Reasons: `schema-invalid`, `invalid-answer`, `unsupported-question-type` (ordering/matching items), `contradiction`, `provenance-not-documented`.

## Pipeline
`python scripts/build_bank.py` (import, validate, contradictions, publication, exact dedup, write), then `python scripts/build_public_bank.py` and `python scripts/validate_bank.py`. Exact key: SHA-256 of normalized question (a "Choose TWO" clause is ignored) plus sorted normalized option texts. Semantic candidates (question token Jaccard >= 0.8, option Jaccard >= 0.5) are reported only. A semantic pair with question Jaccard >= 0.9, option Jaccard >= 0.8, equal negation and different correct answer texts is treated as a contradiction. Contradicting records are never merged and all go to quarantine.

## Sprint 03: Spanish-first runtime model
- Content is Spanish (`language` defaults to `es`). Banks are independent per certification, language and version. The app never needs an EN/ES equivalent catalog.
- `app/public/data/catalog-counts.json` (generated from `question-bank/governance/lifecycle.json`): `certifications[cert] = {total, byDomain, byType, banks:[{bankId, language, version, lifecycle, total}]}`. The app recomputes `total` from banks whose lifecycle is `ACTIVE`; INACTIVE, ARCHIVED and QUARANTINE entries are dropped and never counted. A certification missing from the file has 0 active questions. With no active bank the certification is "Banco en preparación".
- A bank is never published with the site. The API returns it at `/api/practice/<cert>/bank` to accounts that bought it, with optional `bankId`, `language` (default `es`), `bankVersion` and `lifecycle`. The loader rejects any lifecycle other than `ACTIVE` and a file whose `bankId` differs from the requested one. Questions still pass the strict `isQuestion` check.
- Certification configs (`app/src/certifications/*.ts`) keep `bankId: null` and `availability: 'en-preparacion'`. `app/src/lib/activeBank.ts` resolves the active bank at runtime from the counts (`resolveCert`, `pickActiveBank`: Spanish first, then largest). `isInsufficient(count, exam)` is true for 0 or unknown counts. Start buttons are disabled with an explanation when it is true.
- LocalStorage: legacy keys `cph:v1:<certId>:<kind>` hold results of the previous (inactive) banks. Results of an active bank use `cph:v1:<certId>:<bankId>@<version>:<kind>`. The pages of the new banks read and write only the scoped keys, so old results never enter the new statistics. Legacy results are shown only in Historial as "Banco anterior (inactivo)". `migrateLegacy` (run at startup) writes the tag index `cph:v1:global:legacy` (bank `legacy`, counts per certification) after validating the legacy data; malformed entries are ignored and the original keys are never changed or deleted.
- Progress exports carry `bank` (`<bankId>@<version>` or null for legacy files). An import is accepted only when the file's bank equals the active bank scope.
