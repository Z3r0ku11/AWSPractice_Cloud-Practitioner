# Requirements: question-bank-engine
Status: Implemented in Sprint 01

Import, validate and consolidate question banks.

1. The system shall import each source independently and record source commit and license.
2. When an answer letter is not among the options, the system shall quarantine the record.
3. The system shall merge exact duplicates preserving all sourceReferences.
4. The system shall report semantic duplicate candidates without merging them.
5. When two records match but have different correct answers, the system shall quarantine both and not merge.
6. The system shall store structural validation, technical validation and publication status separately.
7. The system shall write only authorized records to bank.json.
8. The system shall not invent missing fields.
