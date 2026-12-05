# Task 7: GitHub Actions workflow

Files: `.github/workflows/deploy-stage.yml` (new), `docs/stage-rollback.md` (new). `deploy-stage.yml.draft` was kept (design.md does not say to delete it). Nothing committed, pushed, dispatched or run against AWS.

## Requirement 9 mapping
| Requirement | Implementation |
| --- | --- |
| Only `workflow_dispatch` | `on:` has only `workflow_dispatch`. No push, PR, schedule or PROD job. |
| OIDC, `id-token: write`, `contents: read` | Top-level `permissions`; `aws-actions/configure-aws-credentials` with role `arn:aws:iam::664858858204:role/GitHubActions-CertificationPracticeHub-Stage`, `us-east-1`. |
| Trust bound to branch ref | No `environment:` in any job. A guard step fails the run unless `github.ref` is `refs/heads/feature/question-bank-engine`. |
| Concurrency | `group: deploy-stage`, `cancel-in-progress: false`. |
| Quality gates | pytest, validate_bank, typecheck, lint, Vitest, Playwright e2e (with axe), build, secret_scan, `npm audit` (reported, non-blocking). |
| SHA-identified artifact | Artifact `cph-app-dist-${{ github.sha }}`; `version.json` `{"commit":"<sha>"}` stamped after build and re-checked in the deploy job. |
| Upload order, no `--delete` | assets, other static files, data, `index.html`, then `version.json`. |
| Invalidation | `create-invalidation` then `aws cloudfront wait invalidation-completed`; ID written to the step summary. |
| Smoke tests, version check | Home 200 over HTTPS, served SHA equals the artifact SHA (retries), question counts > 0 for 3 banks, catalog counts, JS and CSS assets referenced by `index.html` load, `quarantine/` and `private-docs/` not served. |
| Rollback | Previous `VersionId` of `index.html` and `version.json` printed in the summary. Procedure in `docs/stage-rollback.md`. |

## Decisions to review
- `check_dist.py` and `scan_dist_quarantine.py` read `C:\AWSPractice\quarantine`, which is outside the repository and absent on a runner (both would fail). They are not run in CI. A required boolean dispatch input `local_content_gates_passed` makes the operator confirm they passed locally on the same commit (Task 5 evidence: 05-check-dist.log, 05-scan-dist.log). `secret_scan.py` does run in CI.
- The role policy (task 6) has no `s3:GetObjectVersion`, `s3:ListBucketVersions` or delete. An automatic rollback job is therefore impossible with this role; rollback is manual with an authorized profile. Widening the role was not done.
- `pytest scripts/tests` in CI is untested on Linux. If any test depends on the Windows quarantine path it will fail on first run.
- Node `26` for `setup-node` is assumed to resolve on the runner.

## Action pins (verified with `git ls-remote`)
| Action | Tag | SHA |
| --- | --- | --- |
| actions/checkout | v4.2.2 | 11bd71901bbe5b1630ceea73d27597364c9af683 |
| actions/setup-python | v5.6.0 | a26af69be951a213d495a4c3e4e4022e16d87065 |
| actions/setup-node | v4.4.0 | 49933ea5288caeca8642d1e84afbd3f7d6820020 |
| actions/upload-artifact | v4.6.2 | ea165f8d65b6e75b540449e92b4886f43607fa02 |
| actions/download-artifact | v4.3.0 | d3f86a106a0bac45b974a628896c90dbdf5c8093 |
| aws-actions/configure-aws-credentials | v4.2.1 | b47578312673ae6fa5b5096b330d9fbac3d116df |

## Static check
`actionlint` is not installed, so it was not run. A Python `yaml.safe_load` check confirmed: triggers `['workflow_dispatch']`; permissions `{id-token: write, contents: read}`; no `environment:`; no `--delete`; every `uses:` pinned to a 40-character SHA; jobs `build`, `deploy-stage`.
