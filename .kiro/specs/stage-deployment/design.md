# Design: stage-deployment

## Flow
Preflight → bank governance → parameters and analytics checks (parallel) → quality gates → IAM/OIDC role and workflow (parallel) → git push → deploy → verify → report.

## Decisions
- Single writer for git, IAM, S3 and CloudFront operations. No concurrent mutations.
- Quarantine moves records out of `bank.json` and `app/public/data`; source files are never edited or deleted.
- Deployment order: `assets/` (hashed, `Cache-Control: public, max-age=31536000, immutable`), then data JSON (short cache), then `index.html` (`no-cache`). A `version.json` with the git SHA is published for verification.
- Upload with `aws s3 cp/sync` limited to the build directory, never `--delete`. Rollback relies on S3 versioning: restore previous object versions of `index.html`, `version.json` and data files, then invalidate.
- Role policy: `s3:PutObject`, `s3:GetObject`, `s3:ListBucket` on the STAGE bucket; `cloudfront:CreateInvalidation`, `cloudfront:GetInvalidation` on distribution E2BHNNKBSF6E1Q. Trust: OIDC provider ARN `arn:aws:iam::664858858204:oidc-provider/token.actions.githubusercontent.com`, `aud=sts.amazonaws.com`, `sub` limited to the authorized repo and ref/environment.
- Fallback: if `workflow_dispatch` is unavailable from a non-default branch, deploy via local AWS CLI profile `default` with identical gates.
- Verification: HTTP checks plus Playwright against the STAGE URL.
