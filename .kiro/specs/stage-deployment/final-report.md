# Final report: stage-deployment

## Verified results
- Local SHA = remote SHA = `e7bbf0fa5f09cb5f49762229cb80c7ff07ca18b1` (`git rev-parse HEAD`, `git ls-remote origin`), branch `feature/question-bank-engine`.
- Push: accepted to `origin/feature/question-bank-engine` (evidence/08-git.md). main untouched, no force push.
- Spec located: `.kiro/specs/stage-deployment/` (requirements, design, tasks, evidence 01 to 10).
- Final bank per certification (published, served): CLF-C02 1438, AIF-C01 409, SAA-C03 20, PMP 2026 0 ("Sin datos", en preparación). Quarantined ids checked: 1880, none served.
- Build published: `npm run build`, `check_dist.py` (9 files, 0 problems), `scan_dist_quarantine.py` (0 hits), `secret_scan.py` (0 findings).
- Deploy method: direct AWS CLI (`s3 sync`/`s3 cp`, no `--delete`), because `gh workflow run deploy-stage.yml` returned HTTP 404 (workflow not on the default branch).
- Invalidation: `I7CS5Q5PPE3TVNCF270JI0WFSV`, Completed, distribution E2BHNNKBSF6E1Q.
- Served SHA: `e7bbf0fa5f09cb5f49762229cb80c7ff07ca18b1` (`/version.json`).
- Smoke results: all checks pass (evidence/10-verification.md); Playwright against STAGE 2/2.
- STAGE URL: https://d30flk7k96ucdd.cloudfront.net
- Rollback: not needed; not executed. Rollback target kept: index.html VersionId `asGMkN9J7pxHnBJUXXLqKDqYZOWUaw3e`.
- PROD: not touched. No other AWS changes.

## Commit note
- Deployed and served SHA stays `e7bbf0f` (not redeployed). The final pushed commit on `feature/question-bank-engine` adds only docs and e2e-stage files on top of it: evidence 09 and 10, final-report.md, review.md, tasks.md, tasks.meta.json, `app/e2e/stage.spec.ts`, `app/playwright.stage.config.ts`. No app source or data changed, so the served build matches the pushed source.
- Pre-push checks: secret_scan 0 findings, diff scan clean, eslint and `npm run typecheck` pass.

## Technical debts
- Dashboard "Reintentar" has no UI-level test.
- actionlint was not run on the workflow draft.
- Content gates (quarantine scan, check_dist, secret scan) run only locally; the deploy was done by CLI, so no CI enforces them.
- Rollback is manual (docs/stage-rollback.md); the CI role cannot read versions.
- Documentation notes pending: the rollback doc assumes the workflow path, which was not the path used; unknown URLs return 403, not 404.

## Residual risks
- The workflow has never run on GitHub (404 on dispatch), so it is untested.
- STAGE data served with `max-age=300`; clients may see old data up to 5 minutes after a data change.
- SAA-C03 has only 20 questions (limited sample).
- Workflow run ID: none. No GitHub Actions run exists because dispatch returned 404; deploy was by CLI.

## Original exams provenance decision
Original/awsPractice records stay quarantined (`provenance-not-documented`) and are not published. No record documents its source, so no change was made. Publishing them requires documented provenance per record.
