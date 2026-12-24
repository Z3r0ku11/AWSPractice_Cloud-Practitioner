# Evidence 05: quality gates (requirements 6, 7)

Run on the current working tree after tasks 2, 3 and 4. Each gate ran in its own shell session. Logs are in `C:\AWSPractice\logs\` (outside the repo). Exit codes were captured with `$LASTEXITCODE`. No commit, push or AWS command was run.

| # | Gate | Command (cwd) | Exit | Result | Log |
| --- | --- | --- | --- | --- | --- |
| 1 | pytest | `python -m pytest scripts/tests -q` (root) | 0 | 33 passed (includes 3 new tests in `test_check_dist.py`) | 05-pytest.log |
| 2 | Typecheck | `npx tsc -b --noEmit` (app) | 0 | no errors | 05-typecheck.log, 05-typecheck-run2.log (rerun after e2e edit) |
| 3 | ESLint | `npm run lint` (app) | 0 | no findings | 05-lint.log, 05-lint-run2.log (rerun after e2e edit) |
| 4 | Vitest | `npm test` (app) | 0 | 13 files, 91 tests passed | 05-vitest-run2.log (exit captured); 05-vitest.log is the first run, whose tool call was interrupted, so its exit code was not captured |
| 5 | Build | `npm run build` = `tsc -b && vite build` (app) | 0 | 2854 modules; index 303.07 kB, Dashboard 380.30 kB | 05-build-b.log (05-build.log is an interrupted first run, exit not captured) |
| 6 | Playwright e2e incl. axe Inicio and Quiz | `npm run e2e` (app) | first run 1, final run 0 | final: 13 passed, including both axe tests | 05-e2e.log (failed), 05-e2e-run2.log (passed) |
| 7 | npm audit | `npm audit` and `npm audit --audit-level=high --json` (app) | 0 | 0 vulnerabilities: critical 0, high 0, moderate 0, low 0 (300 deps) | 05-audit.log, 05-audit.json |
| 8 | Secret scan | `python scripts/validators/secret_scan.py` (root) | 0 | 253 tracked files and 9 `app/dist` files, 0 findings | 05-secret-scan.log |
| 9 | validate_bank | `python scripts/validate_bank.py` (root) | 0 | clf-c02 1438, aif-c01 409, saa-c03 20 records, 0 problems; public copies 0 problems | 05-validate-bank.log |
| 10 | Dist quarantine scan | `python scripts/scan_dist_quarantine.py` (root) | 0 | 1880 quarantined ids scanned, 0 in dist; 0 `original` or `awsPractice` source references | 05-scan-dist.log |
| 11 | Deployable content check | `python scripts/validators/check_dist.py` (root) | 0 | 9 files, 1867 published questions (1438 + 409 + 20), 0 problems | 05-check-dist.log |

## Failure fixed

Gate 6, first run: test `mock: answers stay hidden until the session is finished` expected the text "Tiempo restante". Task 3 set CLF-C02 `durationMinutes` to `null` (unverified), so `Practica.tsx` creates the mock session without a time limit and `Quiz.tsx` shows the elapsed timer ("Tiempo mm:ss"). The app behavior is correct; the test was stale. `app/e2e/app.spec.ts` now asserts `/Tiempo \d/` is visible and "Tiempo restante" is absent. Second run: 13 passed.

## check_dist.py (reproducible deployable-content check)

`scripts/validators/check_dist.py` with tests in `scripts/tests/test_check_dist.py`. It verifies on `app/dist`:
- `dist/data` holds exactly `clf-c02.json`, `aif-c01.json`, `saa-c03.json`, `catalog-counts.json`.
- Published question ids equal the ids in each `question-bank/aws/<cert>/bank.json`; all are `authorized` and come from `cloudcertprep` or `aws-ccp-trainer`.
- No quarantined questionId from `C:\AWSPractice\quarantine\*\quarantine.json` anywhere in dist text files.
- No PDF, key, `.env`, office or zip files; no `pmi*`/`eco*` names, `private-docs` or `quarantine` paths (no PMI documents).
- No credential patterns (reuses `secret_scan` rules).
Output contains counts only.

## Docs

`docs/qa-report.md`: stale CLF-C02 counts (327 of 1713) replaced with current values (280 multiple of 1438; probability of no multiple question in 40 is 0.805^40, about 1.7 in 10,000). Also updated pytest count (33), Vitest (13 files, 91 tests), index bundle size (303 kB), mock timer note, and added the dist content check row.

## Outcome

All 11 gates passed with execution evidence. No critical or high vulnerabilities.
