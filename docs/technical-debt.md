# Deuda técnica — Certification Practice Hub v0.2.0-stage

Registro de deuda técnica tras el Sprint 01. Ninguna de estas deudas se implementó en este encargo.

| ID | Título | Prioridad | Estado |
|----|--------|-----------|--------|
| DT-01 | Automatizar controles de contenido que dependen de confirmación manual | Alta | Abierta |
| DT-02 | Validar el workflow en runner Linux | Alta | Abierta |
| DT-03 | Mejorar y automatizar el rollback con permisos mínimos | Alta | Abierta |
| DT-04 | Incorporar actionlint | Media | Abierta |
| DT-05 | Prueba de interfaz del botón Reintentar del Dashboard | Media | Abierta |
| DT-06 | Sonda de red PMP cuando exista un banco autorizado | Baja | Abierta (bloqueada por banco PMP) |
| DT-07 | Revisar GetDistribution y alinear la política IAM con design.md | Media | Abierta |
| DT-08 | Evaluar GitHub Environment e impacto en la confianza OIDC | Media | Abierta |
| DT-09 | Evaluar respuesta HTTP para rutas desconocidas | Baja | Abierta |

## DT-01 — Automatizar controles de contenido manuales
- **Prioridad:** Alta.
- **Impacto:** Un control de contenido que depende de confirmación humana puede omitirse y dejar pasar contenido no autorizado al artefacto publicado.
- **Criterio de aceptación:** Cada control manual tiene una verificación automática en CI que falla el pipeline ante incumplimiento, sin pasos de confirmación humana.
- **Estado:** Abierta.

## DT-02 — Validar el workflow en runner Linux
- **Prioridad:** Alta.
- **Impacto:** El desarrollo y las pruebas se hicieron en Windows. Pueden aparecer diferencias de rutas, finales de línea o shell en el runner real.
- **Criterio de aceptación:** El workflow se ejecuta completo en un runner `ubuntu-latest` en modo de prueba, sin desplegar, y todos los pasos terminan en verde.
- **Estado:** Abierta.

## DT-03 — Mejorar y automatizar el rollback con permisos mínimos
- **Prioridad:** Alta.
- **Impacto:** El procedimiento actual (ver `docs/stage-rollback.md`) es manual. Un error en una recuperación aumenta el tiempo de indisponibilidad.
- **Criterio de aceptación:** Existe un procedimiento automatizado y documentado que restaura la versión previa de STAGE, con un rol IAM limitado a las acciones estrictamente necesarias, probado en STAGE con autorización.
- **Estado:** Abierta.

## DT-04 — Incorporar actionlint
- **Prioridad:** Media.
- **Impacto:** Errores de sintaxis o de configuración en los workflows solo se detectan al ejecutarlos.
- **Criterio de aceptación:** `actionlint` corre en CI sobre los workflows y bloquea el merge ante errores.
- **Estado:** Abierta.

## DT-05 — Prueba de interfaz del botón Reintentar del Dashboard
- **Prioridad:** Media.
- **Impacto:** El flujo de reintento ante error de carga no tiene cobertura de interfaz y puede romperse sin aviso.
- **Criterio de aceptación:** Una prueba Vitest/Testing Library o Playwright simula un fallo de carga, pulsa Reintentar y verifica la recarga correcta.
- **Estado:** Abierta.

## DT-06 — Sonda de red PMP
- **Prioridad:** Baja.
- **Impacto:** PMP 2026 tiene 0 preguntas publicadas, por lo que hoy no hay datos que sondear.
- **Criterio de aceptación:** Cuando exista un banco PMP autorizado, una prueba verifica que la app solicita y recibe sus datos PMP y que no emite peticiones inesperadas.
- **Estado:** Abierta, dependiente de un banco PMP autorizado.

## DT-07 — Revisar GetDistribution y alinear la política IAM con design.md
- **Prioridad:** Media.
- **Impacto:** Una política IAM que no coincide con el diseño puede otorgar permisos de más o de menos.
- **Criterio de aceptación:** La política IAM y `.kiro/specs/stage-deployment/design.md` coinciden. Se justifica o elimina cada permiso, incluido `cloudfront:GetDistribution`.
- **Estado:** Abierta.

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
