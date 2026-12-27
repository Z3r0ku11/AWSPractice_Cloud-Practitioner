# Preflight evidence (task 1)

Date: 2026-12-04 (local). Read-only checks; no commit, push, deploy or AWS mutation.

| # | Check | Result | Evidence |
|---|-------|--------|----------|
| 1 | Repo directory | pass | `...\AWS-Certified-Cloud-Practitioner-Notes-master\AWS-Certified-Cloud-Practitioner-Notes-master`, origin `https://github.com/Z3r0ku11/AWSPractice_Cloud-Practitioner.git` |
| 2 | Branch `feature/question-bank-engine` | pass | `git branch --show-current` |
| 3 | Local commits vs remote | pass | HEAD `b956cb81fcc42af4e83cd305de9a686a33daf23c`; upstream `origin/feature/question-bank-engine`; 14 ahead, 0 behind (not pushed yet) |
| 4 | Workspace clean | blocked (expected) | 16 entries: 8 modified (4 app sources under `app/src`, 4 spec files), 8 untracked (4 new tests, spec reports/meta). Must be reviewed and committed in task 8. No secrets or private files listed. |
| 5 | git | pass | 2.54.0.windows.1 |
| 6 | gh | pass | 2.96.0 |
| 7 | aws | pass | aws-cli/2.32.24 |
| 8 | node | pass | v26.3.1 |
| 9 | python | pass | 3.13.14 |
| 10 | GitHub auth | pass | `gh auth status`: account dbarrios-Z3r0ku11, scopes gist, read:org, repo, workflow |
| 11 | AWS STS (profile default, us-east-1) | pass | Account 664858858204, assumed role `AWSReservedSSO_AWSAdministratorAccess_...`/dbarrios. SSO session is active, no interactive login needed. |
| 12 | Sprint 01 gate reuse | pass, with condition | See below |

## Gate reuse (check 12)
Log: `C:\AWSPractice\logs\gates.txt`, run 22:27 to 22:28. All 14 entries exit 0:
- Vitest 81/81 (11 files), Playwright 13/13 (includes axe on Inicio and Quiz), pytest 28 passed.
- typecheck, eslint, build, `npm audit` (0 vulnerabilities), validate_bank, secret_scan.

Validity against current code:
- The last modification time of every changed or new file under `app/src` is 22:13:06 or earlier, except `CertCard.test.tsx` at 22:27:20. All are earlier than the gate run (22:27:21 onward), so the gates cover the current working tree.
- They do NOT correspond to HEAD alone: HEAD lacks the 4 modified app files and 4 new tests, which are uncommitted.
- Changes after the gates are only under `.kiro/specs` (22:31 and 22:38), not code.
- Condition: after quarantine/governance work (task 2) or any other code or data change, the gates are invalid and task 5 must rerun them. Reuse is only valid if tasks 2 to 4 leave the tree unchanged.

## Blocked items
- Check 4 is the only one not clean. It is expected and resolved by committing in task 8. It does not block task 2.
