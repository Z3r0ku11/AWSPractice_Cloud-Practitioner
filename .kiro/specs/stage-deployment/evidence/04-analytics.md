# Task 4: Learning analytics validation (Requirement 5)

Source: `app/src/engines/analytics/index.ts`. Reference definitions: `docs/app-engines.md` (metrics table).

## Formula review

| Metric | Implementation | Matches definition | Test |
|---|---|---|---|
| coverage | answered / total questions x 100; null with no answers or empty set | yes | `analytics.test.ts` computeMetrics (no data, empty set, 40 %) |
| performance | correct attempts / all attempts; null with no data | yes | 37.5 % case; 0 % after only wrong answers |
| mastery (domain mastery when applied per domain) | questions with >= 2 consecutive correct / total | yes | streak 1, 2 and broken streak |
| correct / incorrect | answered questions whose last attempt was correct / incorrect | yes | counts 2 / 2 |
| toReview | questions whose last attempt was incorrect | yes | 2 |
| per-domain performance | `computeDomainMetrics`, config order, `sin-dominio` group, null for domains without data | yes | domain table test (50 %, 0 %, null, empty domain) |
| weakest domains | lowest performance first, domains without data omitted | yes | `weakestDomains` test |
| per-certification history | `Progress.history` is stored per certId; Historial lists sessions per cert, newest first | yes | new `history.test.tsx` |
| zero vs no data | `formatPercent`/`formatCount`: null => "Sin datos", 0 => "0 %" / "0" | yes | new `history.test.tsx`, existing Dashboard tests |

## Deviations found

None. No production code changed.

## Tests added

`app/src/engines/analytics/history.test.tsx` (4 tests): null vs 0 formatting, history isolation between certifications, Historial empty state ("Sin datos"), Historial ordering and null percent (total 0) shown as "Sin datos" while a real 0 shows "0 %".

## Results

`npx vitest run src/engines/analytics src/pages/Dashboard.test.tsx`: 3 files, 21 tests passed.
`npx tsc --noEmit -p .` and `npx eslint src/engines/analytics`: no output (no errors).

## Notes

- The spec has no separate "domain mastery" function; mastery is computed per domain through `computeDomainMetrics(...).metrics.mastery`. The per-domain tests assert coverage and performance; mastery per domain uses the same `computeMetrics` already tested.
- No commit, push or AWS commands were run.
