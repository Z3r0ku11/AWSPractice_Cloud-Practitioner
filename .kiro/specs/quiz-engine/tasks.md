# Tasks: quiz-engine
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

## Reconciliation (Sprint 02)
Evidence: app/src/engines/quiz/quiz.test.ts (modes all/domain/competency/never-answered/incorrect/favorites/smart-review, no repeats, seeded reproducibility, option shuffle preserves ids and answers) and app/src/engines/scoring/scoring.test.ts (multi-answer exact set). Commit cf68506.

## Sprint 02 scope
Sprint 02 scope: no change planned beyond using larger SAA-C03 and PMP banks.
