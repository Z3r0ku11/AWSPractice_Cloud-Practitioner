# Review: certification-dashboard, T1 QA recovery

Files changed: `app/src/hooks/useData.ts`, `app/src/components/CertCard.tsx`, `app/src/components/Catalog.tsx`, `app/src/pages/Dashboard.tsx`, `app/src/pages/Dashboard.test.tsx`. New tests: `app/src/hooks/useData.test.tsx`, `app/src/components/CertCard.test.tsx`.

Findings and decisions
- Dashboard test timeout: cold `React.lazy` import, fixed in the test helper (see final-report.md section 1).
- `useMemo` was not a guarantee against repeated requests after an error. Replaced by a cache that keeps failures plus explicit retry.
- Catalog keeps a single `role="alert"` for count errors. Per-card error text has no alert role, to avoid four duplicate alerts.
- Open item: the data-load error state in Dashboard has no automated UI test for the "Reintentar" button (hook-level retry is tested).

Gate results (executed, exit codes from `C:\AWSPractice\logs\gates.txt`)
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
