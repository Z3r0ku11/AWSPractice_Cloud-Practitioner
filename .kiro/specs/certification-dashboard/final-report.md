# Final report: certification-dashboard, T1 QA recovery

## 1. Dashboard test timeout: root cause
Only the first test of `Dashboard.test.tsx` failed, and only on a cold worker. `App` loads `Dashboard` (with recharts) through `React.lazy`. The first dynamic import took longer than the 1 s default of `findByRole`, so the Suspense fallback "Cargando panel…" was still on screen. It was not a fetch mock, cleanup, state or render-loop problem (the later 5 tests passed with the same mocks). Fix: `renderDashboard` awaits `import('./Dashboard')` before rendering, so the module is resolved and the wait only covers the data load. No test was skipped and no timeout was raised.

## 2. useData hooks
The `useMemo` fix is replaced. A failed promise was deleted from the cache, so stability depended on `useMemo`, which React may discard. Now the module-level cache (keyed by bank id, one slot for counts) keeps settled promises, including rejected ones. Re-renders and StrictMode double renders share one request. A failed load is only retried through the new `retry()` returned by `useBank` and `useCatalogCounts`. `usePromise` already ignores stale results (cancellation flag plus promise identity), which covers certification switches. Tests in `app/src/hooks/useData.test.tsx`: loading to ready with one request under StrictMode, error path with no refetch on re-render and retry recovery, certification switch with a late response ignored, idle without id, counts error and retry. Dashboard shows a "Reintentar" button on load error.

## 3. CertCard states
`app/src/components/CertCard.tsx` and `Catalog.tsx`. A: authorized bank with questions shows the real count. B: authorized bank with 0 shows "0 preguntas" and "Banco en preparación". C: unknown count shows "Sin datos". D: load error shows an error message and "Reintentar". Certifications without a bank (PMP) keep "Sin datos". Tests in `app/src/components/CertCard.test.tsx`.

## 4. Quality gates
| Gate | Command | Exit | Result |
|---|---|---|---|
| Dashboard.test.tsx x5 | `npx vitest run src/pages/Dashboard.test.tsx` (5 runs) | 0,0,0,0,0 | PASS (6/6 each) |
| Full Vitest | `npx vitest run` | 0 | PASS (11 files, 81 tests) |
| Typecheck | `npx tsc -b --noEmit` | 0 | PASS |
| ESLint | `npx eslint .` | 0 | PASS |
| Playwright E2E (includes axe on Inicio and Quiz) | `npx playwright test` | 0 | PASS (13 tests) |
| Python | `python -m pytest scripts/tests` | 0 | PASS (28 tests) |
| Build | `npm run build` | 0 | PASS |
| npm audit | `npm audit` | 0 | PASS (0 vulnerabilities) |
| Secret scan (tracked files + app/dist) | `python scripts/validators/secret_scan.py` | 0 | PASS (253 tracked, 9 dist files, 0 findings) |
| Authorized bank validation | `python scripts/validate_bank.py` | 0 | PASS (0 problems, private and public copies) |
| Deployable content | secret_scan dist checks (no quarantined ids, no awsPractice refs, no forbidden paths) plus listing of app/dist | 0 | PASS: dist holds only index.html, assets, 3 AWS banks and catalog-counts. No PDF/DOCX, no PMI or quarantine files |

Logs: `C:\AWSPractice\logs\` (`gates.txt` holds the exit codes, one `<gate>.log` per gate). Nothing was pushed, deployed or run against AWS.
