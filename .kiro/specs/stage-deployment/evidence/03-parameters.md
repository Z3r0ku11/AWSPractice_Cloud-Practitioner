# 03 Certification parameters (Requirement 4)

Date: 2026-12-04. No commit, push or AWS command was run.

## Result
| cert | questions | minutes | passing | source |
| --- | --- | --- | --- | --- |
| CLF-C02 | 65 | null (unverified) | 700 | AWS exam guide |
| AIF-C01 | 65 | 90 | 700 | AWS exam guide + certification page |
| SAA-C03 | 65 | null (unverified) | 720 | AWS exam guide |
| PMP 2026 | 180 | 240 | null (not published) | pmi.org PMP page |

Domain weights match the official sources for all four (CLF 24/30/34/12, AIF 20/24/28/14/14, SAA 30/26/24/20, PMP 33/41/26).

Corrections: CLF-C02 (90 min) and SAA-C03 (130 min) durations were previously in config without an official source and are now null. PMP exam was null and now has 180 questions and 240 minutes.

## Files
- docs/exam-parameters.md (values, references with URL and date)
- app/src/certifications/{types,clf-c02,aif-c01,saa-c03,pmp-2026}.ts (`ExamConfig` now has nullable fields and `passingScore`)
- app/src/components/CertCard.tsx and app/src/pages/Practica.tsx (handle null duration; mock timer is off when duration is null)
- app/src/certifications/exam-parameters.test.ts (parses the doc table and compares to config); certifications.test.ts adjusted for PMP

## Checks
- `npm run typecheck`: pass
- `npm run lint`: pass
- `npm test`: 12 files, 87 tests pass
- Not run: build, e2e, pytest (not affected).

## Limits
- CLF-C02 and SAA-C03 durations were not exposed by the fetched official pages; only secondary sites state 90 and 130 minutes.
- PMI ECO PDF not downloaded or copied.
