# Requirements: stage-deployment

Deploy Certification Practice Hub to STAGE only (account 664858858204, us-east-1, bucket awspractice-clf-c02-stage-664858858204, distribution E2BHNNKBSF6E1Q, https://d30flk7k96ucdd.cloudfront.net). PROD is out of scope.

## Requirements

1. WHEN preflight runs, the system SHALL confirm the git branch is feature/question-bank-engine, GitHub auth works, and `aws sts get-caller-identity` returns account 664858858204 in us-east-1.
2. The consolidated public bank SHALL contain only records with publicationStatus `authorized`. Original exams and awsPractice records without documented provenance SHALL be quarantined outside the repo, with originals left unmodified.
3. Public bank counts SHALL be regenerated and reported per certification after quarantine changes.
4. Exam parameters (domains, weights, duration, question count) for CLF-C02, AIF-C01, SAA-C03 and PMP 2026 SHALL be checked against official AWS/PMI pages, with URL and consultation date recorded. Unverified values SHALL be marked `null`.
5. Metric formulas (coverage, domain mastery, performance, to-review, per-domain performance) SHALL have unit tests matching the approved definitions. Zero SHALL be distinct from no data.
6. Pytest, Vitest, Playwright, typecheck, lint, build, `npm audit` (no critical or high), secret scan and axe checks SHALL pass before any deployment.
7. The deployable artifact SHALL contain no quarantined questions, no PMI protected documents and no secrets.
8. Role `GitHubActions-CertificationPracticeHub-Stage` SHALL use the existing OIDC provider, trust only audience sts.amazonaws.com and the authorized repository/context, and grant least-privilege S3 and CloudFront access limited to the STAGE bucket and distribution. No AdministratorAccess. No other roles modified.
9. The workflow `deploy-stage.yml` SHALL run only on `workflow_dispatch`, use OIDC (`id-token: write`, `contents: read`), per-environment concurrency, all quality gates, SHA-identified artifact, S3 publish without `--delete`, invalidation, smoke tests and version check.
10. Git changes SHALL be pushed only to feature/question-bank-engine. main SHALL NOT be modified and no force-push SHALL occur.
11. IF the workflow cannot be dispatched because it is absent from the default branch, THEN deployment SHALL use direct AWS CLI with the same gates, and the procedure SHALL be recorded.
12. Deployment SHALL upload versioned assets first, then the entry HTML, keep a recoverable prior version (S3 versioning), invalidate CloudFront, and record the invalidation ID.
13. STAGE verification SHALL check HTTP 200 over HTTPS, the served SHA, home catalog, navigation, single and multiple choice quiz, results, local persistence, bank counts, empty states, absence of protected content and no critical console errors.
14. IF a critical failure attributable to the deployment is found, THEN rollback to the prior version SHALL run and be verified.
15. No other project's resources SHALL be modified, and no new bucket or distribution SHALL be created.
16. The final report SHALL contain only real evidence (commits, run ID, invalidation ID, served SHA, counts, test results, risks).
