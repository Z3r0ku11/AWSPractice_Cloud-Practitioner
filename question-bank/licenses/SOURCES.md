# Question sources
| Source | Repository | Commit | License | Copyright holder | Decision |
|---|---|---|---|---|---|
| original (this repo) | kananinirav notes (Z3r0ku11/AWSPractice_Cloud-Practitioner) | 91ae6cd | MIT | kananinirav (2022) | Quarantined (`provenance-not-documented`) for stage deployment. Question provenance is not documented in the repo and the README heading reads "Practice Exams (dumps)". Needs owner confirmation per record (`documentedSource`). |
| cloudcertprep | https://github.com/nastaso/cloudcertprep | e206b62 | MIT | Alex Santonastaso (2026) | Authorized if structurally valid and without unresolved contradiction. |
| aws-ccp-trainer | https://github.com/SemAslier/aws-ccp-trainer | 222f341 | MIT | Sem Aslier (2026) | Authorized if structurally valid and without unresolved contradiction. Data extracted statically, no JS executed. |
| awsPractice | https://github.com/yiannis88/aws-certified-cloud-practitioner-questions_CLF_C02 | e26870f | MIT | yiannis88 (2025) | Quarantined (`provenance-not-documented`). The README declares content adapted from public resources and records carry no per-record credit. Needs user/legal confirmation. |
| PMP candidates | Sviless/pmp-2026-study-hub, Aristote-code/pmp-2026-practice-simulator, Certilum/free-certification-practice-questions | not imported | MIT, none, MIT | Gustavo Angulo, none, Certilum | Evaluated in Sprint 02, nothing imported. See "PMP 2026" below and `question-bank/reports/pmp-sources.json`. |

License texts are in `LICENSE-<source>.txt` in this folder (copied unmodified from the source repositories). Original authorship is kept in each record's `license` and `sourceReferences`.

## SAA-C03 expansion (Sprint 02, FEAT-002)

### Authored source: ai-original

| Source | Origin | License | Decision |
|---|---|---|---|
| ai-original (SAA-C03) | `question-bank/authored/saa-c03/`: 500 original questions written by an AI authoring pass from public AWS documentation | `LicenseRef-CPH-original`, holder "Certification Practice Hub project". The license for authored content is pending the owner's decision. | Authorized by `publication_rules.json` only when `origin.type` is `ai-generated`, grounding references exist, a technical review is approved by a reviewer different from the generator, and the technical status is `verified`. |

Each authored record carries `origin` (generator, grounding references) and `technicalReview` (reviewer, answers and distractors checked). Grounding references are public AWS documentation URLs listed in `question-bank/authored/saa-c03/references.json`; `scripts/check_authored_references.py` checks that each URL answers HTTP 200 (305 of 305 on 2026-12-05).

The technical review pass (`scripts/review_authored.py`) is a rule-based consistency check plus a read-through by an AI review session. It is not a human review. A human sample review is recommended before treating the questions as exam-quality.

### External sources researched (not imported)

Search on 2026-12-05 through the GitHub search API, filtered by SAA-C03 topics and open licenses. Only repository metadata was read (license, description, update date). No content was downloaded and nothing was imported.

| Repository | License reported by GitHub | Decision |
|---|---|---|
| nastaso/cloudcertprep | MIT | Already imported (20 SAA-C03 records). |
| zghanw/aws-solutions-architect-associate, zghanw/aws-certified-practice-exams, quizmill/pack-aws-saa, AdithyaNallagonda/aws-saa-c03-cert-buddy | MIT | Not imported. The repository license is declared, but the questions' own provenance is only self-declared ("original"), and the content license for the questions is not separate from the code license. Needs per-source verification. |
| CarbonRaven/AWS-Quiz-SAA-C03, vanhoangkha/aws-saa-c03-study-guide-, Power-xc/aws-saa-cert-quiz, gcjk768/aws-certified-solutions-architect-associate-portable, TasamaGilad/saa-c03-prep, AtaCanYmc/AWS-SAA-C03-Study-Notes, BerkayCakibey/aws-saa-tips, NebulaTris/aws-saa-c03-crash-course, laisfrigerio/aws-certified-solutions-architect-associate-notes | MIT | Not imported. Provenance of questions is undocumented or unclear. Uncertain provenance goes to quarantine only, so these stay out of the repository and the web artifact. |
| examleads/AWS-SAA-C03-Exam-Dumps-2025-PDF | MIT | Rejected. Advertises exam dumps, which are not permitted. |
| examice/saa-c03-study-guide-and-practice-questions | CC-BY-4.0 | Not imported. Only 15 questions, with a marketing link, and not verified. |

## PMP 2026 (Sprint 02, FEAT-003)
### Authored source: ai-original
| Source | Origin | License | Decision |
|---|---|---|---|
| ai-original (PMP 2026) | `question-bank/authored/pmp-2026/`: original situational questions written by an AI authoring pass, mapped to ECO tasks and enablers | `LicenseRef-CPH-original`, holder "Certification Practice Hub project". The license for authored content is pending the owner's decision. | Authorized by `publication_rules.json` only with `origin.type` ai-generated, grounding references, an approved technical review by a reviewer different from the generator and technical status `verified`. |

The questions are not PMI material, are not copied from any exam and do not claim to represent it. Grounding references point to PMI's public ECO document and to PMBOK Guide 8th edition section titles from PMI's public table of contents. Page numbers are not verified and stay `null`.
The technical review (`scripts/review_authored.py --cert pmp-2026`) is a rule-based consistency check plus a read-through by an AI review session. It is not a human review. A human subject-matter review is recommended before treating the questions as exam-quality.

### Reference documents
| Document | Where it was read | Use |
|---|---|---|
| PMP Examination Content Outline, July 2026 | PMI public URL, read once into a temporary folder outside the repository | Domain weights, task counts and enabler counts (39 + 64 + 35 = 138) counted from the document. Task titles and enabler summaries in `eco-skeleton.json` are own-wording Spanish paraphrases. |
| PMBOK Guide, Eighth Edition, table of contents | PMI public URL, read once into a temporary folder outside the repository | Section titles for `matrix-mapping.json`. The book text was not read. |
| Private PDFs `pmbok-2025-8.pdf` and `pmp-examination-content-outline.pdf` | `C:\AWSPractice\PMPQuestionSources\Reference` does not exist. Copies were found in the user Desktop folder `CURSO PMO\SITE`. | Not opened, copied or processed, because the license terms for AI processing are not confirmed. The private ECO is not byte-identical to the public July 2026 file, so it may be another revision. Cross-checks that need the book text or that revision stay `pending-human-review`. |

### External sources evaluated (not imported)
Evaluated on 2026-12-05 from repository metadata, file trees and README/LICENSE headers only.
| Repository | License reported by GitHub | Decision |
|---|---|---|
| Sviless/pmp-2026-study-hub | MIT (Gustavo Angulo, 2026) | Not imported. README says the 278 questions are original, but there is no per-question source or review and the MIT notice does not separately cover the question content. Needs a human decision. |
| Aristote-code/pmp-2026-practice-simulator | none | Rejected. No license, so reuse is not permitted. |
| Certilum/free-certification-practice-questions | MIT (Certilum, 2026) | Not imported. Bulk multi-vendor export, no per-question provenance, 30 PMP questions with no task mapping. |
