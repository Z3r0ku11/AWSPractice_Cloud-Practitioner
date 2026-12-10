# Tasks: question-bank-engine
Status: Implemented in Sprint 01

- [x] T1: satisfy requirement 1
  - Depends on: none
  - Acceptance: requirement 1 is verifiable by an automated test
  - Tests: unit or e2e test covering requirement 1
- [x] T2: satisfy requirement 2
  - Depends on: T1
  - Acceptance: requirement 2 is verifiable by an automated test
  - Tests: unit or e2e test covering requirement 2
- [x] T3: satisfy requirement 3
  - Depends on: T2
  - Acceptance: requirement 3 is verifiable by an automated test
  - Tests: unit or e2e test covering requirement 3
- [x] T4: satisfy requirement 4
  - Depends on: T3
  - Acceptance: requirement 4 is verifiable by an automated test
  - Tests: unit or e2e test covering requirement 4
- [x] T5: satisfy requirement 5
  - Depends on: T4
  - Acceptance: requirement 5 is verifiable by an automated test
  - Tests: unit or e2e test covering requirement 5
- [x] T6: satisfy requirement 6
  - Depends on: T5
  - Acceptance: requirement 6 is verifiable by an automated test
  - Tests: unit or e2e test covering requirement 6
- [x] T7: satisfy requirement 7
  - Depends on: T6
  - Acceptance: requirement 7 is verifiable by an automated test
  - Tests: unit or e2e test covering requirement 7
- [x] T8: satisfy requirement 8
  - Depends on: T7
  - Acceptance: requirement 8 is verifiable by an automated test
  - Tests: unit or e2e test covering requirement 8

## Reconciliation (Sprint 02)
Evidence: scripts/tests/test_importers.py and test_pipeline.py (33 pytest in Sprint 01): per-source import with commit/license, invalid-answer quarantine, exact merge keeping sourceReferences, semantic candidates reported only, contradictions quarantined, separate structural/technical/publication fields, only authorized records in bank.json, null for absent fields. Commits 44794da, 3df4941.

## Sprint 02 scope
Sprint 02 scope: validators for domain coverage, competency coverage, contradiction counts, semantic duplicate candidates (report only), publication manifest (ids + sha256), per-source quality report and automatic authorized-record validation (scripts/validate_bank.py, --report). Schema optional fields contentRevision, supersedes, origin, technicalReview (null when absent). Rule ai-original requires structural validity plus a separate approved technical review by a reviewer other than the generator. Status: implemented in FEAT-001.
