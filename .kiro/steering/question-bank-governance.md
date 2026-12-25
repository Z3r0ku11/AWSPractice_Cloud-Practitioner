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
- Only authorized records are written to `bank.json`. The site publishes counts and 3 demo questions per certification, never a bank. Reports contain counts, not question text.
- Source research is separate from incorporation. Inspecting public files, counting and technical evaluation (`normalize_new.py --evaluate`) need no approval, license or written authorization and never block the pipeline.
- Incorporation and publication need documented reuse (license, reuse authorization, evidence reference in `scripts`-checked `sources.json`). Uncertain permissions: keep the source `registered` (`reuse-not-documented`), write nothing from it and continue with the others. `quarantined` is only an explicit decision that a source cannot be reused.
