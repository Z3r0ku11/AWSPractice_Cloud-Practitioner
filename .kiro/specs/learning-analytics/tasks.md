# Tasks: learning-analytics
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
Sprint 02 scope: analytics extended to competency mastery and history per certification; formulas already validated in Sprint 01 (analytics.test.ts). Status: implemented in Sprint 02 (FEAT-004), see below; not yet published to STAGE.

### Sprint 02 implementation (FEAT-004)
- The Sprint 01 metrics (coverage, performance, mastery, correct, incorrect, to-review) are unchanged and pinned by regression tests (sprint02.test.ts).
- Added in app/src/engines/analytics: ECO task and enabler coverage (bank and learner), performance by development approach, knowledge gaps (weak, unexplored, uncovered tasks) and per-task metrics.
- Added app/src/engines/formulas: PV, EV, AC, BAC, CV, SV, CPI, SPI, EAC, ETC, VAC, TCPI, PERT, critical path, float and EMV with seeded scenarios (formulas.test.ts) and page Fórmulas PMP.
