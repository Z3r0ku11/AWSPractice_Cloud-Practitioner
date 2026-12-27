# 09 STAGE deployment (Requirements 11, 12)

Authorized by the user: STAGE deploy and CloudFront invalidation only. PROD and main untouched.

## Identity
`aws sts get-caller-identity --profile default` exit 0: account 664858858204, role AWSReservedSSO_AWSAdministratorAccess (user dbarrios). Region us-east-1.

## Method
`gh workflow run deploy-stage.yml --ref feature/question-bank-engine` failed: `HTTP 404: workflow deploy-stage.yml not found on the default branch`. Nothing ran. main was not touched. Fallback: direct AWS CLI deploy with the same gates.

## Artifact
- Commit published: `e7bbf0fa5f09cb5f49762229cb80c7ff07ca18b1` (HEAD = origin/feature/question-bank-engine; only .kiro/specs files modified locally).
- `npm run build` (app/) exit 0.
- `python scripts/validators/check_dist.py` exit 0: 9 files, 1867 published questions, 1880 quarantined ids checked, 0 problems.
- `python scripts/scan_dist_quarantine.py` exit 0: 0 quarantined ids in dist, 0 "original"/"awsPractice" references.
- `python scripts/validators/secret_scan.py` exit 0: 279 tracked files + 9 dist files, 0 findings.
- version.json written to app/dist: `{"commit":"e7bbf0fa5f09cb5f49762229cb80c7ff07ca18b1"}`.

## Previous state (recorded before upload)
- Bucket versioning: Enabled (no bucket settings changed).
- Only object: `index.html`, 1299 bytes, VersionId `asGMkN9J7pxHnBJUXXLqKDqYZOWUaw3e` (2026-12-04T20:00:11Z). This is the rollback target.
- No `version.json` existed (STAGE URL returned 403 for it).
- DefaultRootObject: index.html.

## Upload commands (all exit 0, no --delete, profile default, us-east-1)
1. `aws s3 sync app/dist/assets s3://awspractice-clf-c02-stage-664858858204/assets --cache-control public,max-age=31536000,immutable` (4 files)
2. `aws s3 sync app/dist/data s3://.../data --cache-control public,max-age=300` (4 files: clf-c02, aif-c01, saa-c03, catalog-counts)
3. `aws s3 cp app/dist/index.html s3://.../index.html --cache-control no-cache`
4. `aws s3 cp app/dist/version.json s3://.../version.json --cache-control no-cache --content-type application/json`

## Invalidation
`aws cloudfront create-invalidation --distribution-id E2BHNNKBSF6E1Q --paths /index.html /version.json "/data/*" /` exit 0.
- Invalidation ID: `I7CS5Q5PPE3TVNCF270JI0WFSV`
- `aws cloudfront wait invalidation-completed` exit 0; `get-invalidation` Status: Completed.

## S3 listing after deploy
```
193 assets/Dashboard-C63FO2du.css
380302 assets/Dashboard-CmnntAYF.js
303074 assets/index-DMu8Xr3O.js
8632 assets/index-LOHh-z6c.css
693512 data/aif-c01.json
758 data/catalog-counts.json
2590620 data/clf-c02.json
25599 data/saa-c03.json
413 index.html
54 version.json
```

## Check
`GET https://d30flk7k96ucdd.cloudfront.net/version.json` returns `{"commit":"e7bbf0fa5f09cb5f49762229cb80c7ff07ca18b1"}`.

## Recoverability
Previous index.html is retrievable via S3 versioning (VersionId above). Old assets were not present, so nothing else was overwritten.

## Notes
The shell often returned no output for AWS CLI calls; results were redirected to log files and re-read. Full verification (requirement 13) is task 10.
