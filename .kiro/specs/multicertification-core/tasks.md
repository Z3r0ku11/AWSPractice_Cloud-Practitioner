# Tasks: multicertification-core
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

## Reconciliation (Sprint 02)
Evidence: app/src/certifications/certifications.test.ts (registry, weights sum to 100), app/src/services/storage.test.ts (per-certId namespace cph:v1:<certId>:<kind>, certifications independent). Commits d172118, 6751ff1.

## Sprint 02 scope
Sprint 02 scope: add certifications through configuration only (no core change); PMP 2026 uses ECO skeleton. Existing tasks T1-T4 verified.
