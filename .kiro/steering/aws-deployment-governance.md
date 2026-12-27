---
inclusion: always
---

# AWS deployment governance
STAGE identifiers are read-only reference: account 664858858204, us-east-1, stack awspractice-clf-c02-stage, bucket awspractice-clf-c02-stage-664858858204, distribution E2BHNNKBSF6E1Q, https://d30flk7k96ucdd.cloudfront.net.
- Do not run deploy commands or any AWS mutating command. Do not push.
- No new CloudFront distributions or buckets without authorization. Do not touch other projects' infrastructure.
- No permanent AWS keys; use GitHub OIDC. No automatic PROD deploy.
- STAGE is not modified until local tests pass and the user authorizes publication.
- Workflow drafts use the `.draft` extension so they never run.
