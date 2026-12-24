# 06 - IAM/OIDC role (STAGE)

Requirement 8. Authorized by the user for STAGE only.

## STS
Account 664858858204, assumed role AWSReservedSSO_AWSAdministratorAccess (user dbarrios), profile default, us-east-1.

## OIDC provider
Reused existing `arn:aws:iam::664858858204:oidc-provider/token.actions.githubusercontent.com`. Not created or modified.

## Role created
`arn:aws:iam::664858858204:role/GitHubActions-CertificationPracticeHub-Stage` (RoleId AROAZVTFNCLOHD32YAGQ7, max session 3600s).

- Trust (`infrastructure/stage-oidc-trust-policy.json`): `sts:AssumeRoleWithWebIdentity`, `aud=sts.amazonaws.com`, `sub=repo:Z3r0ku11/AWSPractice_Cloud-Practitioner:ref:refs/heads/feature/question-bank-engine` (StringEquals, no wildcards).
- Inline policy `StageDeploy` (`infrastructure/stage-deploy-policy.json`):
  - `s3:ListBucket` on bucket awspractice-clf-c02-stage-664858858204
  - `s3:PutObject`, `s3:GetObject` on that bucket's objects
  - `cloudfront:CreateInvalidation`, `GetInvalidation`, `GetDistribution` on distribution E2BHNNKBSF6E1Q
- Attached managed policies: none. Inline policies: only StageDeploy. No admin access, no resource wildcards beyond bucket objects.

`aws iam get-role` and `get-role-policy` outputs match the files above and design.md. GetDistribution was added at the user's request (design lists only the other two CloudFront actions).

## Not done
No other role, bucket, distribution or stack was touched. No access keys, deploy, commit or push.

## Notes
The AWS CLI in this shell intermittently returned no output (exit -1); retries succeeded. Output of the `create-role`/`put-role-policy` call itself was lost, and the final state was verified by the get calls.
Environment-based trust (an `environment:` sub) was not added; only the branch ref is trusted. A workflow job that uses `environment:` would change the `sub` claim and need a trust update.
