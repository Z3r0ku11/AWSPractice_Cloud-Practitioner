# 08 Git integration (Requirement 10)

Branch: feature/question-bank-engine. Remote: origin (Z3r0ku11/AWSPractice_Cloud-Practitioner). No other branch touched; main untouched; no force.

## Scans (before commit)
- `python scripts/validators/secret_scan.py`: 253 tracked files + 9 app/dist files, 0 findings.
- Diff and untracked files regex scan (AWS keys, private keys, GitHub tokens, question text fields): 0 matches.
- No `.pdf`, `.env*`, `private-docs/`, PMI documents or quarantine paths among the files to commit.
- Files were staged by name (no `git add .` / `-A`).

## Commits
| SHA | Message |
|---|---|
| 44794da | feat(bank): apply provenance governance, regenerate CLF-C02 bank and counts, add dist quarantine check |
| 72fd8e5 | feat(app): verified exam parameters, catalog/dashboard updates and analytics tests |
| 2665c47 | ci(stage): add manual-dispatch STAGE deploy workflow, IAM policies and rollback doc |
| eaa79c6 | docs(specs): stage-deployment spec, evidence and certification-dashboard reports |
| (next) | docs(evidence): add 08-git evidence (this file) |

## Push
`git push origin feature/question-bank-engine`: 91ae6cd..eaa79c6 accepted. After the evidence commit, local HEAD == remote SHA (verified with `git rev-parse HEAD` and `git ls-remote`; see task report).

## PR (not opened)
`gh pr create --base develop --head feature/question-bank-engine --title "Question bank governance, exam parameters and STAGE deploy workflow" --body-file .kiro/specs/stage-deployment/evidence/08-git.md`
