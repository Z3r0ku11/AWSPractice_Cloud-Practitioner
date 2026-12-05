# 10 STAGE verification (Requirements 13, 14, 15)

Target: https://d30flk7k96ucdd.cloudfront.net. Read-only (GET requests and browser sessions). No AWS command was run in this task. No rollback was needed.

## Results
| Check | Result | Evidence |
|---|---|---|
| HTTP 200 | pass | `curl -w %{http_code}` on `/` returned 200 |
| HTTPS | pass | final scheme `https`; `/version.json` 200 via CloudFront (`X-Cache`, `Via: CloudFront`) |
| Served SHA | pass | `/version.json` = `{"commit":"e7bbf0fa5f09cb5f49762229cb80c7ff07ca18b1"}`; local HEAD and `git ls-remote origin` both `e7bbf0fa...` |
| Served files match deploy | pass | downloaded index.html 413 B, clf-c02 2590620 B, aif-c01 693512 B, saa-c03 25599 B, catalog-counts 758 B; sizes equal the S3 listing in 09-deploy.md |
| Multicertification home | pass | Playwright: 4 cards (CLF-C02, AIF-C01, SAA-C03, PMP) |
| Counters | pass | CLF-C02 1438, AIF-C01 409, SAA-C03 "Muestra limitada (20)", PMP "En preparación: sin banco autorizado" and "Sin datos" shown; served data files hold 1438 / 409 / 20 questions |
| Navigation | pass | Certificaciones, Práctica, Guía del examen, Mi progreso, Historial, Inicio each open their page |
| Quiz | pass | 40-question practice session on CLF-C02 with immediate feedback; both single (radio) and multiple (checkbox) questions answered |
| Results | pass | "porcentaje de aciertos, no es una puntuación oficial" displayed after finishing |
| LocalStorage | pass | keys after the session: `cph:v1:clf-c02:session`, `cph:v1:clf-c02:progress` (all keys match `^cph:v1:<certId>:<kind>$`) |
| Console/network errors | pass | on the home page and navigation: 0 console errors, 0 page errors, 0 HTTP responses >= 400 |
| Footer disclaimer | pass | "no es material oficial de AWS ni de PMI" visible |
| Quarantined ids | pass | 1880 quarantined ids checked against the 5 served files: 0 found; 0 `"source":"original"` or `"awsPractice"` references |
| Unauthorized paths | pass | `/quarantine/`, `/quarantine/clf-c02/quarantine.json`, `/private-docs/`, `/docs/x.pdf`, `/x.pdf`, `/question-bank/aws/clf-c02/bank.json`, `/.env` all return 403 (no content served) |
| PDFs | pass | none in the S3 listing (09-deploy.md) and the served paths above return 403 |

Playwright run (`app/playwright.stage.config.ts`, `STAGE_URL` set): 2 passed.

## Rollback decision
No critical failure. Rollback to index.html VersionId `asGMkN9J7pxHnBJUXXLqKDqYZOWUaw3e` was NOT executed. No invalidation was created in this task.

## Non-critical observations
- Unknown paths return 403 (S3 behavior behind CloudFront) instead of a 404 page. The hash router makes this irrelevant for in-app routes.
- The shell in this environment sometimes returned no output; results were captured via files or repeated runs.

## Files added (uncommitted)
- `app/e2e/stage.spec.ts`: skipped unless `STAGE_URL` is set.
- `app/playwright.stage.config.ts`: no webServer, matches only `stage.spec.ts`.
Run: `STAGE_URL=https://d30flk7k96ucdd.cloudfront.net npx playwright test -c playwright.stage.config.ts`
