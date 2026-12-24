# Question bank governance evidence (task 2)

Local only. No commit, push, deploy or AWS command. Counts only, no question text.

## Decision: existing banks were NOT reusable, so they were regenerated
The Sprint 01 banks authorized the `original` source (1126 records in CLF-C02, listed in `question-bank/licenses/SOURCES.md` as "flagged for user review"). Requirement 2 and the governance rule require quarantine of original exams without documented provenance. awsPractice was already quarantined (1235 of 1235) and was kept as is.

## Changes
- `scripts/validators/publication_rules.json`: `original` is now `quarantined`, reason `provenance-not-documented`, unless a record carries `documentedSource` (same rule as awsPractice).
- `scripts/validate_bank.py`: rejects undocumented `original` and `awsPractice` references in authorized and public banks.
- `scripts/build_public_bank.py`: public-data leak check covers `original` and `awsPractice` source references.
- `scripts/scan_dist_quarantine.py` (new): build content scan against the quarantine output.
- `scripts/tests/test_pipeline.py`: the exact-merge test now uses `aws-ccp-trainer` instead of `original`; two new tests cover `original` quarantine and that an `original` duplicate never adds a reference to an authorized record.
- `app/src/services/bankService.test.ts`: CLF-C02 expected count 1713 to 1438.
- `question-bank/licenses/SOURCES.md`: decision text for `original` updated.
- Regenerated with `python scripts/build_bank.py --skip-probe` (PMP network probe skipped, `pmp-sources.json` untouched) then `python scripts/build_public_bank.py`.
- Quarantine output: `C:\AWSPractice\quarantine\{clf-c02,aif-c01,saa-c03}\quarantine.json` (outside the repo). Original sources (`practice-exam/`, `sections/`, `images/`, awsPractice clone) show no git diff and were not edited.

## Other sources reviewed (no change)
- cloudcertprep (MIT, Alex Santonastaso 2026): authorized. 12 CLF-C02 records quarantined for contradiction, 10 AIF-C01 records for unsupported question type.
- aws-ccp-trainer (MIT, Sem Aslier 2026): authorized, 400 of 400.
- No source declares third-party adaptation except awsPractice (quarantined).
- Contradictory records are never merged; they stay in quarantine.

## Final counts per certification (question-bank/reports/quality.md and quality.json)
| Certification | Authorized (bank.json and public) | Quarantined |
|---|---|---|
| CLF-C02 | 1438 | 1870 |
| AIF-C01 | 409 | 10 |
| SAA-C03 | 20 | 0 |
| PMP 2026 | 0 (no import in Sprint 01) | n/a |

CLF-C02 by source (read / authorized / quarantined): aws-ccp-trainer 400/400/0, cloudcertprep 1050/1038/12, original 1142/0/1142, awsPractice 1235/0/1235. Before: authorized 1713.
`app/public/data/catalog-counts.json` regenerated with the same totals.

## Verification
| Check | Result |
|---|---|
| `python scripts/validate_bank.py` | pass: 3 banks and 3 public copies, 0 problems |
| `python -m pytest scripts/tests` | 30 passed |
| `python scripts/build_public_bank.py` leak check | pass: 1880 quarantined records checked, no leak |
| `npx vite build` in `app/` | pass |
| `python scripts/scan_dist_quarantine.py` | 9 files in `app/dist`, 1880 quarantined ids, 0 found; `original` and `awsPractice` source references: 0 |
| `npx vitest run` | 81 passed (11 files) |

## Consequences for later tasks
- Sprint 01 gates (`C:\AWSPractice\logs\gates.txt`) are invalid for the changed data. Task 5 must rerun pytest, Vitest, Playwright, typecheck, lint, build, audit, secret scan and axe.
- Only typecheck via `vite build` was not run; `tsc -b` was not completed here (shell output cut off). Task 5 covers it.
- Playwright E2E was not run. `docs/qa-report.md` still cites 1713 CLF-C02 questions and the multiple-choice ratio (327 of 1713); both are stale and need review in task 5/11.
- Pending user decision: if the owner documents provenance for `original` exams (`documentedSource` per record), those can be re-authorized by rebuilding.
