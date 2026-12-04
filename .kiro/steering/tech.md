---
inclusion: always
---

# Tech
- Data pipeline: Python 3.13 scripts (PyYAML `safe_load` only, jsonschema), tests with pytest in `scripts/tests`.
- App: Vite + React + TypeScript in `app/`, hash router, CSS modules and design tokens, Vitest + Testing Library, Playwright, ESLint. No backend.
- Persistence: LocalStorage namespaced `cph:v1:<certId>:<kind>`.
- Third-party JavaScript is never executed. Source data is extracted by static parsing only.
- Jekyll files at the repo root stay untouched.
