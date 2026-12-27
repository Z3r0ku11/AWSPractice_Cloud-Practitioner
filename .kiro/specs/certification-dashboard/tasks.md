# Tasks: certification-dashboard
Status: Partly implemented in Sprint 01 (basic dashboard)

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

## Sprint 02 scope
Sprint 02: dashboard per-certification KPIs with null shown as 'Sin datos' and per-domain/competency coverage; basic dashboard (Sprint 01) already verified.

### Sprint 02 implementation (FEAT-004)
- Dashboard states: empty bank (Banco vacío), Sin datos (null metrics), load error with retry, insufficient bank for the exam simulator and available. Links to Simulacro, Centro de estudio, Flashcards and, for PMP, Fórmulas PMP. PMP adds approach performance, ECO coverage and gaps (components/PmpInsights.tsx). Footer disclaimer unchanged.
- Old LocalStorage data from v0.2.0 still loads (legacy-storage.test.ts and an e2e test with a v0.2.0 fixture).
