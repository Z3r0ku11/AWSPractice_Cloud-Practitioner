# Deuda técnica — Certification Practice Hub v0.2.0-stage

Registro de deuda técnica tras el Sprint 01. Ninguna de estas deudas se implementó en este encargo.

| ID | Título | Prioridad | Estado |
|----|--------|-----------|--------|
| DT-01 | Automatizar controles de contenido que dependen de confirmación manual | Alta | Implementada; pendiente de ejecución en runner |
| DT-02 | Validar el workflow en runner Linux | Alta | Abierta (`ci.yml` creado, sin ejecutar en runner) |
| DT-03 | Mejorar y automatizar el rollback con permisos mínimos | Alta | Abierta |
| DT-04 | Incorporar actionlint | Media | Implementada en `ci.yml`; pendiente de ejecución en runner |
| DT-05 | Prueba de interfaz del botón Reintentar del Dashboard | Media | Resuelta |
| DT-06 | Sonda de red PMP cuando exista un banco autorizado | Baja | Resuelta |
| DT-07 | Revisar GetDistribution y alinear la política IAM con design.md | Media | Resuelta en el repositorio; aplicación al rol IAM pendiente de autorización |
| DT-08 | Evaluar GitHub Environment e impacto en la confianza OIDC | Media | Abierta |
| DT-09 | Evaluar respuesta HTTP para rutas desconocidas | Baja | Abierta |

## DT-01 — Automatizar controles de contenido manuales
- **Prioridad:** Alta.
- **Impacto:** Un control de contenido que depende de confirmación humana puede omitirse y dejar pasar contenido no autorizado al artefacto publicado.
- **Criterio de aceptación:** Cada control manual tiene una verificación automática en CI que falla el pipeline ante incumplimiento, sin pasos de confirmación humana.
- **Estado:** Implementada; pendiente de ejecución en runner.
- **Evidencia:** se eliminó el input `local_content_gates_passed` de `deploy-stage.yml`. `scripts/validators/check_dist.py --ci --write-manifest` corre en el job de build, y `--ci --verify-manifest` revalida el artefacto (hashes SHA-256 de cada archivo de `app/dist`) en el job de despliegue antes de obtener credenciales AWS. Pruebas: `scripts/tests/test_check_dist.py`. Limitación: la carpeta de cuarentena privada no existe en el runner, por lo que `--ci` omite solo la comprobación de `questionId` en cuarentena (se mantiene en la ejecución local sin `--ci`). El workflow aún no se ejecutó en un runner.

## DT-02 — Validar el workflow en runner Linux
- **Prioridad:** Alta.
- **Impacto:** El desarrollo y las pruebas se hicieron en Windows. Pueden aparecer diferencias de rutas, finales de línea o shell en el runner real.
- **Criterio de aceptación:** El workflow se ejecuta completo en un runner `ubuntu-latest` en modo de prueba, sin desplegar, y todos los pasos terminan en verde.
- **Estado:** Abierta.
- **Evidencia:** existe `.github/workflows/ci.yml` (sin despliegue, sin permisos AWS). Sigue abierta hasta que se ejecute en un runner real y termine en verde.

## DT-03 — Mejorar y automatizar el rollback con permisos mínimos
- **Prioridad:** Alta.
- **Impacto:** El procedimiento actual (ver `docs/stage-rollback.md`) es manual. Un error en una recuperación aumenta el tiempo de indisponibilidad.
- **Criterio de aceptación:** Existe un procedimiento automatizado y documentado que restaura la versión previa de STAGE, con un rol IAM limitado a las acciones estrictamente necesarias, probado en STAGE con autorización.
- **Estado:** Abierta.

## DT-04 — Incorporar actionlint
- **Prioridad:** Media.
- **Impacto:** Errores de sintaxis o de configuración en los workflows solo se detectan al ejecutarlos.
- **Criterio de aceptación:** `actionlint` corre en CI sobre los workflows y bloquea el merge ante errores.
- **Estado:** Implementada en `ci.yml`; pendiente de ejecución en runner.
- **Evidencia:** el job `actionlint` de `ci.yml` usa la imagen `rhysd/actionlint:1.7.7`. No se ejecutó localmente ni en un runner. Falta marcarlo como check requerido en la protección de rama.

## DT-05 — Prueba de interfaz del botón Reintentar del Dashboard
- **Prioridad:** Media.
- **Impacto:** El flujo de reintento ante error de carga no tiene cobertura de interfaz y puede romperse sin aviso.
- **Criterio de aceptación:** Una prueba Vitest/Testing Library o Playwright simula un fallo de carga, pulsa Reintentar y verifica la recarga correcta.
- **Estado:** Resuelta.
- **Evidencia:** `app/src/pages/Dashboard.test.tsx`, bloque "Reintentar tras un fallo de carga (DT-05)": primer `fetch` con HTTP 503, clic en Reintentar, segundo `fetch` correcto y panel visible. `npm test`: 22 archivos, 189 pruebas aprobadas.

## DT-06 — Sonda de red PMP
- **Prioridad:** Baja.
- **Impacto:** PMP 2026 tiene 0 preguntas publicadas, por lo que hoy no hay datos que sondear.
- **Criterio de aceptación:** Cuando exista un banco PMP autorizado, una prueba verifica que la app solicita y recibe sus datos PMP y que no emite peticiones inesperadas.
- **Estado:** Resuelta.
- **Evidencia:** existe un banco PMP autorizado. `app/e2e/sprint02.spec.ts`, bloque "sonda de red PMP (DT-06)": el panel PMP solicita `pmp-2026.json`, no solicita otros bancos y no recibe respuestas con error. Playwright: 1 prueba aprobada.

## DT-07 — Revisar GetDistribution y alinear la política IAM con design.md
- **Prioridad:** Media.
- **Impacto:** Una política IAM que no coincide con el diseño puede otorgar permisos de más o de menos.
- **Criterio de aceptación:** La política IAM y `.kiro/specs/stage-deployment/design.md` coinciden. Se justifica o elimina cada permiso, incluido `cloudfront:GetDistribution`.
- **Estado:** Resuelta en el repositorio; aplicación al rol IAM pendiente de autorización.
- **Evidencia:** `design.md` no incluye `cloudfront:GetDistribution` y ningún paso del workflow lo usa (solo `CreateInvalidation` y `GetInvalidation`). Se eliminó de `infrastructure/stage-deploy-policy.json`, sin ampliar ningún permiso. El rol IAM real en AWS no se modificó.

## DT-08 — Evaluar GitHub Environment y su impacto en la confianza OIDC
- **Prioridad:** Media.
- **Impacto:** Usar un Environment cambia el claim `sub` del token OIDC y exige actualizar la política de confianza del rol.
- **Criterio de aceptación:** Documento de evaluación con decisión (adoptar o no), y si se adopta, la política de confianza actualizada y probada.
- **Estado:** Abierta.

## DT-09 — Evaluar respuesta HTTP para rutas desconocidas
- **Prioridad:** Baja.
- **Impacto:** La app usa hash router. Se debe definir qué devuelve CloudFront para rutas inexistentes (200 con index.html o 404).
- **Criterio de aceptación:** Decisión documentada y, si corresponde, configuración y prueba de smoke que verifica el código HTTP esperado.
- **Estado:** Abierta.

---

# Estado de las Specs (`.kiro/specs/`, solo lectura)

Conteo obtenido de las casillas `- [x]` / `- [ ]` de cada `tasks.md`.

| Spec | Hechas | Pendientes (casillas) | Nota |
|------|--------|-----------------------|------|
| stage-deployment | 11 | 0 | Completa |
| certification-dashboard | 4 | 0 | Completa |
| question-bank-engine | 0 | 8 | Cabecera: "Implemented in Sprint 01"; casillas sin marcar |
| quiz-engine | 0 | 5 | Casillas sin marcar; Sprint 01 |
| multicertification-core | 0 | 4 | Casillas sin marcar |
| pmp-eco-mapping | 0 | 4 | Diferida (trazabilidad PMP) |
| exam-simulator | 0 | 3 | Diferida (fuera del alcance del Sprint 01) |
| study-center | 0 | 3 | Diferida |
| learning-analytics | 0 | 3 | Diferida |

- **Dependencias:** dentro de cada `tasks.md` las tareas se encadenan (T2 depende de T1, etc.). `stage-deployment` depende de los entregables del Sprint 01 (engine, quiz, dashboard).
- **Discrepancia:** varias Specs del Sprint 01 indican "Implemented" pero sus casillas siguen sin marcar. Conviene reconciliarlas en el Sprint 02.
- **Próximo sprint:** Sprint 02, no iniciado. Candidatas según el alcance diferido: simulador de examen, centro de estudio y trazabilidad PMP.

## Addendum — Brecha del banco PMP
- **DT-08 (nueva, cerrada en repositorio):** el banco PMP llegó a 500 de 500 preguntas; sesgo de longitud de la opción correcta corregido (28,2 %, límite 40 %). Mezcla por enfoque 40/33/27 % (predictivo/adaptativo/híbrido).
- Siguen abiertas: licencia del contenido original (marcador de posición), revisión humana experta de las 500 preguntas PMP, comparación con el ECO privado. Los bancos AWS solo informan el sesgo de longitud (aif-c01 43,3 %, clf-c02 32,6 %, saa-c03 53,7 %) y no se corrigieron.

## Addendum: publicación STAGE sprint03-spanish-first 1.0.0 (1.565 preguntas)
- **DT-10 (abierta):** el smoke test de `.github/workflows/deploy-stage.yml` (paso «Smoke tests and version check») espera `data/<cert>.json`. El banco 1.0.0 publica `data/<bankId>.json` y `data/catalog-counts.json`. Un despliegue por workflow subiría los archivos y después fallaría el smoke. Mitigación: runbook CLI con verificación de `catalog-counts.json`. Resolver antes de cualquier despliegue por workflow. No bloquea el runbook CLI.
