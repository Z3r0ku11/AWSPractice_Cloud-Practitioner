# Informe final Sprint 02 - Certification Practice Hub

**Estado: PARCIAL.** Despliegue y verificación en STAGE completos. Quedan brechas de contenido PMP y revisiones humanas pendientes.

## Versiones
- SHA local, remoto y publicado en STAGE: `523be66417f903b9d13edb7755382dd67e28f2a7`.
- Tag `v0.3.0-stage` (anotado, publicado en origin) sobre ese SHA. `v0.2.0-stage` (e7bbf0f) intacto.
- PR: https://github.com/Z3r0ku11/AWSPractice_Cloud-Practitioner/pull/1 (base `develop`). `main` no se tocó.
- Este commit documental se crea después del tag y no cambia lo publicado.
- Método de despliegue: AWS CLI directo (perfil `default`); el workflow `deploy-stage` no está registrado en GitHub.
- Invalidación CloudFront: `IF32F1AM8BDU8UWZTYHDH17U6M` (Completed). Sin rollback.
- STAGE: https://d30flk7k96ucdd.cloudfront.net

## Banco publicado (solo conteos)
| Certificación | Preguntas autorizadas |
|---|---|
| CLF-C02 | 1438 |
| AIF-C01 | 409 |
| SAA-C03 | 520 (500 originales elaboradas con IA, estado `ai-reviewed`; 20 de fuente externa) |
| PMP 2026 | 292 (todas elaboradas con IA, estado `ai-reviewed`) |
| Total | 2659 (2659 autorizadas) |

- En cuarentena (fuera del repo y del artefacto): 1880 identificadores. En el artefacto: 0.
- Meta SAA-C03 (500): cumplida. Meta PMP (500): no cumplida, brecha de 208.
- Cobertura por dominio, cobertura ECO (26 tareas, 138 facilitadores en la matriz local, 0 problemas) y desglose por enfoque: sin cifras de cobertura por dominio verificadas en este informe. El sesgo de enfoque y de longitud de la opción correcta sigue abierto.
- Matriz de trazabilidad: estructura ECO-tarea-facilitador validada (0 problemas). La comparación con el ECO privado (posible versión del 11 de agosto de 2026) y la verificación de páginas PMBOK 8 siguen pendientes de revisión humana.

## Funcionalidades
Simulacro de examen (con bloqueo por banco insuficiente), centro de estudio, flashcards, Formula Trainer PMP, panel PMP, analítica, compatibilidad con LocalStorage v0.2.0, diseño a 375 px, modo claro y oscuro.

## Pruebas y QA
- pytest: 57. Vitest: 189. Playwright local: 26 aprobadas, 2 omitidas (stage.spec, requiere STAGE_URL). Total 272 aprobadas, 0 fallos.
- typecheck, lint y build: correctos. `npm audit`: 0 vulnerabilidades.
- Escaneo de secretos: 0 hallazgos. `check_dist`: 0 problemas. Escaneo de cuarentena en dist: 0 coincidencias. `validate_bank`: 0 problemas.
- axe en Inicio, Quiz y vistas nuevas (claro y oscuro): sin violaciones.
- Humo en STAGE: 15/15 Playwright, página 200, version.json = HEAD, conteos 1438/409/520/292 iguales, SHA-256 de 10 archivos iguales, sonda de red PMP correcta, `quarantine/` y `private-docs/` responden 403.
- Capturas: la carpeta `.agents/tasks/sprint02/screenshots/` no existe, así que no hay capturas. Pendiente.

## Deuda técnica
Resuelta: estado técnico `ai-reviewed` separado de `verified`; sonda de red PMP (DT-06). Abierta: DT-01, DT-02, DT-04, DT-07, workflows CI/deploy sin ejecutar en un runner, deriva de la política IAM.

## Riesgos restantes
1. PMP con 292 de 500 preguntas.
2. Todas las preguntas PMP y 500 de SAA son de IA sin verificación humana experta.
3. Comparación con el ECO privado y páginas PMBOK 8 sin revisar.
4. Licencia del contenido original (`LicenseRef-CPH-original`) pendiente de decisión del propietario.
5. Sin capturas de pantalla.

## Addendum — Brecha del banco PMP
PMP 2026 tiene ahora 500 preguntas autorizadas (antes 292). El riesgo 1 (292 de 500) queda cerrado. Los demás riesgos siguen vigentes. Detalle en \docs/final-report-pmp-bank-gap.md\.


## Despliegue STAGE v0.3.1-stage
- SHA publicado (version.json): 14a7c109480a5204cd2811c4dab767237944cc10. Invalidación ICURFVQPW648JGF8QWVPEV0DE8: Completed. Rollback: no.
- Versiones previas para rollback: index.html xc4AlZeeP2bizJIGXDGnvNtzAMgGFKwY, version.json lD.J6gDLkzjTf1TyGW7cARBvAn1yvcAd (commit previo 523be66).
- Humo: portada HTTP 200; hashes SHA-256 de 10 archivos STAGE = app/dist (0 diferencias); bancos CLF 1438, AIF 409, SAA 520, PMP 500; quarantine/, private-docs/ y data/quarantine.json devuelven 403; Playwright stage.spec 2/2 y sprint02.spec 13/13 contra STAGE.
- Verificación previa: build desde el commit, secret_scan 0 hallazgos, check_dist 0 problemas.

