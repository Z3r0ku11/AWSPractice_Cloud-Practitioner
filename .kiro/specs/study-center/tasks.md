# Tasks: study-center
Status: Deferred

- [ ] T1: satisfy requirement 1
  - Depends on: none
  - Acceptance: requirement 1 is verifiable by an automated test
  - Tests: unit or e2e test covering requirement 1
- [ ] T2: satisfy requirement 2
  - Depends on: T1
  - Acceptance: requirement 2 is verifiable by an automated test
  - Tests: unit or e2e test covering requirement 2
- [ ] T3: satisfy requirement 3
  - Depends on: T2
  - Acceptance: requirement 3 is verifiable by an automated test
  - Tests: unit or e2e test covering requirement 3

## Sprint 02 scope
Sprint 02 scope: study content with original summaries and bibliographic references only; no protected content reproduced. Status: implemented in Sprint 02 (FEAT-004), see below; not yet published to STAGE.

### Sprint 02 implementation (FEAT-004)
- Implemented: page Centro de estudio (/centro-estudio) with own Spanish units in app/src/content/study.ts (domain and PMP ECO task units), public references without page numbers (page = Sin datos), review date, own/third-party flag and a link that prefills Práctica with the related domain or competency (tests: CentroEstudio.test.tsx, e2e sprint02.spec.ts).
- Implemented: page Flashcards (/flashcards) filtered by domain/competency and by pending, learned, hard and favorites; state in cph:v1:<certId>:flashcards (tests: Flashcards.test.tsx, e2e).
- Pending (extension, not implemented): spaced repetition scheduling for flashcards (review intervals, due dates). Today the learned/pending/hard flags are manual.
- Pending human review: PMBOK 8 section links in PMP units are proposals taken from PMI's public table of contents; pages are not verified.
