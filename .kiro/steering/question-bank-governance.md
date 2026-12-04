---
inclusion: always
---

# Question bank governance
- Never invent data. Absent fields stay `null`.
- `validationStatus.structural`, `validationStatus.technical` and `publicationStatus` are separate fields.
- Publication is rule-based (`scripts/validators/publication_rules.json`). Values: `authorized | quarantined | pending`.
- awsPractice records are quarantined (`provenance-not-documented`) unless a record documents its source.
- Exact duplicates merge and keep all `sourceReferences`. Semantic duplicates are reported only. Records with contradictory answers are never merged and go to quarantine for review.
- Keep source commit, license and original authorship in every record.
- Only authorized records are written to `bank.json` and `app/public/data`. Reports contain counts, not question text.
