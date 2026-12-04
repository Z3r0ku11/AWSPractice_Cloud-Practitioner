# Requirements: stage-deployment
Status: Deferred

Publication to STAGE.

1. The system shall deploy only after local tests pass and the user authorizes publication.
2. The deployment shall use GitHub OIDC and no permanent keys.
3. The sync shall not use --delete and shall be followed by a CloudFront invalidation.
4. A rollback procedure shall be documented before the first deployment.
