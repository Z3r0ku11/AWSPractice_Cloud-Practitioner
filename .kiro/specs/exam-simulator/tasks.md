# Tasks: exam-simulator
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
Sprint 02 scope: timed simulator per certification using each exam configuration in docs/exam-parameters.md. Status: implemented in Sprint 02 (FEAT-004), see below; not yet published to STAGE.

### Sprint 02 implementation (FEAT-004)
- Implemented: app/src/engines/exam (builder by domain weights without repeated questions, timer derived from the stored start time, auto-finish at the deadline, results by domain, review) and page Simulacro (/simulacro) with history in cph:v1:<certId>:exams.
- Unverified duration (CLF-C02, SAA-C03) shows Sin datos; the learner may choose a labeled practice duration or no limit. Insufficient bank shows 'Banco insuficiente para simulacro'.
- Results are a percent of correct answers (not an official score); no pass/fail is shown.
- Tests: exam.test.ts, Simulacro.test.tsx, e2e sprint02.spec.ts.
