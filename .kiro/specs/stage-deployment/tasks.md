# Tasks: stage-deployment

- [x] 1. Preflight
  - Verify repo, branch, local commits, clean workspace, tools (git, gh, aws, node, python), GitHub auth, AWS STS account 664858858204 / us-east-1. Reuse valid Sprint 01 results.
  - Depends on: none
  - Acceptance: preflight evidence file lists each check as pass or blocked. Requirement 1.
  - Tests: scripted checks with recorded output.

- [x] 2. Question bank governance
  - Quarantine original exams and awsPractice without documented provenance (outside repo, originals untouched). Review other sources. Regenerate banks and counts. Verify no quarantined record reaches the build.
  - Depends on: 1
  - Acceptance: validate_bank passes; counts per certification in reports; build grep finds no quarantined id. Requirements 2, 3, 7.
  - Tests: pytest governance tests plus a build content scan.

- [x] 3. Certification parameters
  - Verify CLF-C02, AIF-C01, SAA-C03 and PMP 2026 parameters against official sources. Record URL and date. Set unverified values to null.
  - Depends on: 1
  - Acceptance: `docs/exam-parameters.md` with references; config matches it. Requirement 4.
  - Tests: unit test comparing config to the recorded values.

- [x] 4. Learning analytics validation
  - Validate formulas for coverage, domain mastery, performance, to-review, per-domain performance and per-certification history. Fix deviations.
  - Depends on: 1
  - Acceptance: tests cover each formula, including zero vs no data. Requirement 5.
  - Tests: Vitest.

- [x] 5. Quality gates
  - Run pytest, Vitest, Playwright, typecheck, lint, build, npm audit, secret scan (tracked files and dist), deployable content check, axe on Inicio and Quiz. Fix recoverable failures.
  - Depends on: 2, 3, 4
  - Acceptance: all pass; no critical/high vulnerabilities. Requirements 6, 7.
  - Tests: the commands themselves.

- [x] 6. IAM/OIDC role
  - Create or verify `GitHubActions-CertificationPracticeHub-Stage` with least-privilege policy and restricted trust. Save policy documents under `infrastructure/`. Do not touch other roles.
  - Depends on: 1
  - Acceptance: role exists, trust and policy match the design, no admin access. Requirement 8.
  - Tests: `aws iam get-role` and policy simulation or inspection.

- [x] 7. GitHub Actions workflow
  - Convert `deploy-stage.yml.draft` to `deploy-stage.yml` (manual dispatch only) as per requirement 9, with version.json publication, smoke tests and rollback job or documented procedure.
  - Depends on: 5, 6
  - Acceptance: workflow lints (actionlint if available); no push/PR/PROD triggers. Requirement 9.
  - Tests: static workflow check.

- [x] 8. Git integration
  - Review diff, commit, push feature/question-bank-engine, prepare PR to develop. Never touch main.
  - Depends on: 5, 7
  - Acceptance: branch pushed; diff contains no private or quarantined content. Requirement 10.
  - Tests: git diff scan, secret scan.

- [x] 9. STAGE deployment
  - Dispatch the workflow if possible; otherwise deploy with AWS CLI using the same gates (requirement 11). Assets first, HTML last, no `--delete`, invalidate CloudFront.
  - Depends on: 8
  - Acceptance: objects uploaded, invalidation ID recorded, previous version recoverable. Requirement 12.
  - Tests: S3 listing and invalidation status.

- [x] 10. STAGE verification and rollback
  - Run checks from requirement 13 against the STAGE URL. Roll back and re-verify on critical failure.
  - Depends on: 9
  - Acceptance: all checks pass or rollback verified. Requirements 13, 14, 15.
  - Tests: curl plus Playwright against STAGE.

- [x] 11. Final report
  - Update `final-report.md`, `review.md` and this file with real evidence. Requirement 16.
  - Depends on: 10
  - Acceptance: report includes every item listed in requirement 16.
  - Tests: manual review of evidence links.

## Sprint 02 scope
Sprint 02 scope: publish the new STAGE version after local gates pass and the user authorizes publication. v0.2.0-stage tag preserved. Previous deployment used direct AWS CLI; GitHub OIDC is prepared for CI/CD.
