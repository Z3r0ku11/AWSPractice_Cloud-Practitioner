# Exam parameters

Verified on 2026-12-04 against official vendor pages. A value that was not found on an official page is `null`. Third-party sites were not used as evidence. No PMI document is copied into this repository.

The machine-readable table below is compared with `app/src/certifications/*.ts` by `exam-parameters.test.ts`. Keep both in sync.

| cert | questionCount | durationMinutes | passingScore | scoredQuestions |
| --- | --- | --- | --- | --- |
| clf-c02 | 65 | null | 700 | 50 |
| aif-c01 | 65 | 90 | 700 | 50 |
| saa-c03 | 65 | null | 720 | 50 |
| pmp-2026 | 180 | 240 | null | null |

`questionCount` for AWS is 50 scored plus 15 unscored questions, as stated in each exam guide. `scoredQuestions` is documentation only and is not in the config.

## Domains and weights

| cert | domains (weight %) |
| --- | --- |
| clf-c02 | Cloud Concepts 24, Security and Compliance 30, Cloud Technology and Services 34, Billing, Pricing, and Support 12 |
| aif-c01 | Fundamentals of AI and ML 20, Fundamentals of GenAI 24, Applications of Foundation Models 28, Guidelines for Responsible AI 14, Security, Compliance, and Governance for AI Solutions 14 |
| saa-c03 | Design Secure Architectures 30, Design Resilient Architectures 26, Design High-Performing Architectures 24, Design Cost-Optimized Architectures 20 |
| pmp-2026 | People 33, Process 41, Business Environment 26 |

The app uses shortened English names for some domains (for example "Security & Compliance"). Weights match the official guides.

## References

| cert | value | source | date |
| --- | --- | --- | --- |
| clf-c02 | 65 (50 scored + 15 unscored), passing 700, weights | https://docs.aws.amazon.com/aws-certification/latest/cloud-practitioner-02/cloud-practitioner-02.html | 2026-12-04 |
| clf-c02 | duration | Not stated on the exam guide; the AWS certification page did not expose it to the fetcher. Unverified, null. | 2026-12-04 |
| aif-c01 | 65, passing 700, weights | https://docs.aws.amazon.com/aws-certification/latest/ai-practitioner-01/ai-practitioner-01.html | 2026-12-04 |
| aif-c01 | 90 minutes, 65 questions | https://aws.amazon.com/certification/certified-ai-practitioner/ | 2026-12-04 |
| saa-c03 | 65 (50 scored + 15 unscored), passing 720, weights | https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-associate-03/solutions-architect-associate-03.html | 2026-12-04 |
| saa-c03 | duration | Not stated on the exam guide; the AWS certification page did not expose it. Unverified, null. | 2026-12-04 |
| pmp-2026 | 180 questions, 4 hours (240 min), People 33 / Process 41 / Business Environment 26 | https://www.pmi.org/certifications/project-management-pmp | 2026-12-04 |
| pmp-2026 | passing score | PMI does not publish a numeric passing score on the page above. Unverified, null. | 2026-12-04 |

## Notes

- Previous config values of 90 minutes (CLF-C02) and 130 minutes (SAA-C03) came from unverified memory and were replaced with `null`. Secondary sites report those figures, but they are not official sources.
- The PMP page says "PMP 2026" content is People/Process/Business Environment. The ECO PDF was not downloaded; task-level content is out of scope for this sprint.
- Percent results in the app are "porcentaje de aciertos, no es una puntuación oficial".
- Checked again on 2026-12-27: CLF-C02, AIF-C01 and SAA-C03 are still the exams on the AWS pages above, and https://aws.amazon.com/certification/coming-soon/ announces no replacement for them. The guides had minor revisions on 2026-10-29 (CLF 1.3, SAA 1.1) that only drop retired services.
