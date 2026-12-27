# App engines, persistence and certification config

Code lives in `app/src`. Pure functions, no backend.

## Certification config (`src/certifications`)

One file per certification plus `index.ts` registry. Adding a certification means adding a config file and one registry entry.

**Valores de la guía oficial, verificar antes de publicar.**

| id | questions | minutes | domain weights |
|---|---|---|---|
| clf-c02 | 65 | 90 | 24 / 30 / 34 / 12 |
| aif-c01 | 65 | 90 | 20 / 24 / 28 / 14 / 14 |
| saa-c03 | 65 | 130 | 30 / 26 / 24 / 20 |
| pmp-2026 | not set (unverified) | not set | 33 / 41 / 26 (from the product brief, ECO not available locally) |

Domain names and weights of the AWS certifications come from the cloudcertprep source data (MIT). Exam question count and duration come from the public exam guides and are unverified. The exam simulator is deferred; this config only prepares it.

## Persistence (`src/services/storage.ts`)

Keys: `cph:v1:<certId>:progress | session | favorites | settings`. Global settings (theme) use certId `global`.
Every read validates the shape and falls back to defaults on corrupt data. `importProgress` validates the whole file and writes nothing when any part is invalid.

## Quiz engine (`src/engines/quiz`)

- Selection modes: `all`, `domain`, `competency`, `never-answered`, `incorrect`, `favorites`, `smart-review`.
- Seeded RNG (mulberry32): same seed gives the same selection and option order.
- A question never appears twice in a session. The count is capped by availability.
- Option shuffling changes order only; option ids and correct answers are untouched.
- `smart-review` priority: wrong last time, never answered, not yet mastered, mastered.

## Scoring (`src/engines/scoring`)

A question is correct only when the selected set equals the correct set (single and multiple answer). Session percent = correct / total questions in the session, or `null` when the session is empty. The UI must label it "porcentaje de aciertos, no es una puntuación oficial".

## Analytics (`src/engines/analytics`)

Percent values 0 to 100. A set with no recorded answers yields `null` for every ratio (UI: "Sin datos"); `0` is only returned when data exists.

| metric | definition |
|---|---|
| coverage | questions answered at least once / total questions |
| performance | correct attempts / all attempts |
| mastery | questions with 2 consecutive correct answers / total questions |
| correct, incorrect | answered questions whose last attempt was correct / incorrect |
| toReview | questions whose last attempt was incorrect |

Per-domain metrics follow the config domain order. Questions without a domain go to a separate `sin-dominio` group.
