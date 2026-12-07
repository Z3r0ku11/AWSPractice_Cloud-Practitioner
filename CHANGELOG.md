# Changelog
## v0.3.1-stage — PMP 2026 con 500 preguntas publicado en STAGE
Publicado en STAGE: commit `14a7c109480a5204cd2811c4dab767237944cc10` (tag `v0.3.1-stage`). Invalidación CloudFront `ICURFVQPW648JGF8QWVPEV0DE8` (Completed). Bancos en STAGE: CLF-C02 1438, AIF-C01 409, SAA-C03 520, PMP 2026 500. Sin rollback. `v0.3.0-stage` y `v0.2.0-stage` no se tocan.
## Unreleased — Cierre de la brecha del banco PMP 2026 (sin etiqueta nueva)
- PMP 2026 pasa de 292 a 500 preguntas autorizadas (People 165, Process 205, Business Environment 130; predictivo 200, adaptativo 163, híbrido 137). Todas elaboradas con IA, estado `ai-reviewed`, sin verificación humana.
- Controles de distribución (posición de la respuesta y longitud de opciones) en `validate_bank.py`: obligatorios para PMP, solo informe para AWS.
- Distractores reescritos en las 292 preguntas originales sin cambiar ids ni posiciones; opción correcta más larga: 28,2 % en el banco PMP (antes 97,6 % en las originales).
- Fuentes candidatas revisadas de nuevo: sin cambios, 0 importadas.


## v0.2.0-stage — Certification Practice Hub

Artefacto publicado en STAGE: commit `e7bbf0fa5f09cb5f49762229cb80c7ff07ca18b1` (tag `v0.2.0-stage`).
URL STAGE: https://d30flk7k96ucdd.cloudfront.net

### Añadido
- **Catálogo multicertificación:** CLF-C02, AIF-C01, SAA-C03 (AWS) y PMP 2026 (PMI, esqueleto ECO), con dominios, configuración, historial y progreso independientes por certificación.
- **Question Bank Engine:** pipeline de importación, validación, deduplicación y publicación basado en reglas (`scripts/`).
- **Dashboard:** vista básica de progreso. Las métricas sin datos muestran "Sin datos".
- **Motor de quizzes:** práctica de preguntas por certificación.
- **Historial y persistencia:** LocalStorage con espacio de nombres `cph:v1:<certId>:<kind>`, con validación de datos de entrada.
- **Gobernanza del banco:** estados `structural`, `technical` y `publicationStatus` separados (`authorized | quarantined | pending`). Solo los registros autorizados se publican. La cuarentena queda fuera del repositorio.

### Banco publicado
| Certificación | Preguntas |
|---------------|-----------|
| CLF-C02 | 1.438 |
| AIF-C01 | 409 |
| SAA-C03 | 20 |
| PMP 2026 | 0 |
| **Total autorizado** | **1.867** |

Los porcentajes son "porcentaje de aciertos, no es una puntuación oficial". La plataforma no es material oficial de AWS ni de PMI.

### QA
- pytest 33, Vitest 91, Playwright 13 (137 en total).
- `npm audit`: 0 vulnerabilidades.
- Validación del artefacto: PASS. Smoke tests en STAGE: PASS.
- Informe: `docs/qa-report.md`.

### Infraestructura STAGE
- Stack `awspractice-clf-c02-stage`, bucket S3 privado y distribución CloudFront `E2BHNNKBSF6E1Q`, región us-east-1.
- Spec `stage-deployment`: 11 de 11 tareas completadas.

### IAM / OIDC
- El despliegue de v0.2.0-stage se realizó mediante AWS CLI directo (no mediante GitHub Actions). GitHub OIDC quedó preparado para CI/CD (rol y workflow de despacho manual), sin claves AWS permanentes y sin despliegue automático a PROD.

### Despliegue CloudFront
- Publicación en STAGE verificada: `/version.json` devuelve el commit `e7bbf0fa…`.

### Deuda técnica
- Nueve deudas registradas (DT-01 a DT-09) en `docs/technical-debt.md`. Ninguna está implementada.

### Línea base de recuperación
- Tag anotado `v0.2.0-stage` sobre `e7bbf0fa5f09cb5f49762229cb80c7ff07ca18b1`, el commit efectivamente publicado en STAGE. No se mueve a commits documentales posteriores.
- Procedimiento de rollback: `docs/stage-rollback.md` (ver también `docs/rollback.md`). Tag previo de referencia: `v0.1.0-baseline`.

### Notas
- Los commits posteriores a `e7bbf0fa` solo añaden evidencias de la Spec `stage-deployment` y una prueba e2e de STAGE (`app/e2e/stage.spec.ts`, `app/playwright.stage.config.ts`). No cambian el código de la aplicación, los scripts ni los bancos de preguntas.

## v0.3.0-stage
- Sprint 02 publicado en STAGE con AWS CLI directo (SHA 523be66, invalidación IF32F1AM8BDU8UWZTYHDH17U6M). Banco: CLF 1438, AIF 409, SAA 520, PMP 292. Informe: docs/final-report-sprint02.md.
