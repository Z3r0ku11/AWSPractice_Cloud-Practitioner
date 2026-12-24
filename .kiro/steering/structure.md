---
inclusion: always
---

# Structure
- `app/` Vite React TS application.
- `question-bank/schema/` JSON Schema; `question-bank/aws/<cert>/bank.json` authorized records only; `question-bank/pmi/pmp-2026/` ECO skeleton; `question-bank/licenses/`; `question-bank/reports/` counts only.
- `scripts/{importers,validators,deduplication,tests}` pipeline code.
- `docs/` documentation. `.kiro/{steering,specs}` governance and specs.
- Quarantine output lives outside the repo at `C:\AWSPractice\quarantine\`.
- Original Jekyll content (`practice-exam/`, `sections/`, `images/`) is read-only input.
