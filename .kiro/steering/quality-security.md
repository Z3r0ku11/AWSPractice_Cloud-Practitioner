---
inclusion: always
---

# Quality and security
- Run `python -m pytest scripts/tests`, then in `app/`: typecheck, lint, test, build, e2e.
- Secrets are never committed. `.env*`, `*.pdf`, `private-docs/` are git-ignored. A secret scan covers tracked files and `app/dist`.
- Validate untrusted input at boundaries (imported JSON, LocalStorage, import files).
- `npm audit` results are reported. Accessibility smoke check with axe on Inicio and Quiz.
