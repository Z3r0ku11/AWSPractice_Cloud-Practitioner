# Autonomy

- Proceed without asking for approval on routine actions or decisions inside the workspace: reading, editing, running tests, builds, lint, and local scripts.
- When a choice is ambiguous but reversible, pick the most reasonable option, state the assumption in the final report, and continue.
- Report once at the end of the task. Avoid intermediate confirmations.
- Still stop and ask before: deploys or any AWS mutating command, git push, deleting data, permission changes, or anything outside the workspace. These stay blocked by `aws-deployment-governance`.
- Researching public sources (reading, downloading public files for inspection outside the repo, counting, technical evaluation) needs no approval. Incorporating content into banks still needs documented reuse per `question-bank-governance`.
