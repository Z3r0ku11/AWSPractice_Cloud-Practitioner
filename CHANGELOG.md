# Changelog
## Unreleased - Comprobante de compra
- «Ver comprobante» y «Descargar» en cada compra pagada o devuelta de «Compras y pagos». Dice que no es boleta ni factura y marca los pagos simulados.

## Unreleased - Compras sin derecho a retracto
- Aviso junto al precio y casilla obligatoria antes de pagar en todas las compras, página «Condiciones de compra» en el pie y pregunta frecuente en la portada.

## Unreleased - Lanzamiento
- Con `promo` en la API: precio de lanzamiento con su fecha de término y el precio que sigue, 3x2 para comprar cursos juntos en `/paquetes` y pruebas sueltas con su cantidad exacta de preguntas. Mientras dura, no se muestran los paquetes.

## Unreleased - Paquetes de cursos
- Varios cursos en un solo pago y con descuento: paquetes con nombre y «Arma tu paquete» en `/paquetes`, sección en portada y Cursos, y aviso en la ficha de cada curso. Los porcentajes y precios llegan de la API; sin ellos, el sitio no muestra nada de esto.
- Los cursos que la persona ya tiene no se cobran ni cuentan para el descuento.
- Si el precio cambia antes de pagar, el sitio lo dice y muestra el nuevo.

## Unreleased - Portada
- Portada con imágenes propias por curso, áreas, cifras del sitio, catálogo con filtro, qué trae cada curso, cómo funciona, por cuál empezar y preguntas frecuentes. Las respuestas y textos están en `pages/Inicio.tsx`.
- El filtro va en la dirección (`/cursos?area=ia`). El nivel de cada curso está en `outlines.ts` (`level`).
- Se quita `CoursePicker`: lo reemplaza el catálogo.

## Unreleased - Cursos de inteligencia artificial
- Fichas de «IA en la práctica», niveles 1 a 3 (`ia-n1`, `ia-n2`, `ia-n3`), con emblema, demo de tres preguntas propias y «Qué necesitas» (`needs`). El precio viene de la API.
- No preparan para una certificación oficial: con `ownFinal` en `outlines.ts`, el sitio dice «evaluación final» en vez de «simulador» o «examen». Dentro del curso, todos dicen «evaluación final».

## Unreleased - Detalles visuales
- Cada ficha de curso dice qué incluye, con íconos: clases, horas, descargables, cuestionarios, simulador y acceso (`CourseIncludes.tsx`). La cantidad de descargables está en `outlines.ts` (`downloads`) y se cambia a mano.
- Pie de página en dos columnas en teléfono, códigos internos fuera del panel de PMP, pagos rechazados en rojo, lista de clases sin filas cortadas y separaciones parejas en fichas, plan y contacto.

## Unreleased - Ingreso con Google, Microsoft y administración
- Un botón para Google y otro para Microsoft, que van directo a cada proveedor, y un enlace aparte para administración.

## Unreleased - Cursos de AWS
- Tres cursos nuevos en portada, catálogo, fichas, demo y contacto: Cloud Practitioner (`clf-101`), AI Practitioner (`aif-101`) y Solutions Architect (`saa-101`). Las pruebas de práctica de AWS se venden aparte. El precio llega de la API.
- Las fichas de AWS citan la guía del examen y la documentación, con enlaces.
- Cifras de práctica según lo que recibe el alumno: CLF-C02 235, AIF-C01 163 y SAA-C03 227 (`servedCount` en `lifecycle.json`).
- Duración oficial de CLF-C02 (90 minutos) y SAA-C03 (130 minutos): sus simulacros ahora tienen cuenta regresiva.

## Unreleased - El sitio vende el curso
- Portada centrada en hacer el curso: temario de cada curso, tamaño de su simulador y demo de 3 preguntas.
- Ficha de cada curso y certificación: qué se aprende o evalúa, preguntas del simulador, demo y compra. El precio llega de la API solo con sesión.
- Los cursos se anuncian a tu ritmo y en clases breves. Cada clase se lee por pasos cortos, muestra el avance, retoma el paso donde quedó y lleva a la siguiente o al cuestionario del módulo.
- Los tres cursos se organizan en sesiones con el mismo orden (clases, caso o taller, preguntas, revisión de errores y repaso), 3 por semana. Son horas de estudio estimadas: PMP 15 sesiones, 5 semanas y unas 30 horas; CAPM 12, 4 y unas 20; Scrum Master 9, 3 y unas 12.
- Contenido del curso en una sola lista: clases numeradas de corrido, módulos plegables con avance y minutos, casilla de completado, tipo de actividad y botón «Recursos». Acompaña a la clase en computador y se despliega en teléfono.
- Si la API envía el plan, la persona inscrita ve cada semana con sus sesiones, los bloques con minutos y el avance; también puede ver el curso por módulo.
- En el plan, la práctica abre las preguntas asignadas a esa sesión, los casos se resuelven en pantalla por pasos y las pausas se muestran aparte del tiempo de estudio. CAPM y Scrum Master practican con las preguntas de su propio curso.
- El certificado ya no muestra las horas del curso, que son estimadas (`HOURS_ON_CERTIFICATE` en `CoursePages.tsx`).
- PMP como curso de 15 clases en 4 módulos: cada clase se lee por temas, con figuras servidas por la API y pautas plegadas; la ficha muestra el programa y los cuestionarios van al final.
- Scrum Master como curso de 10 clases en 4 módulos, con la misma lectura por temas: 10 sesiones de menos de 1 hora, 5 semanas y unas 8 horas.
- CAPM como curso de 12 clases en 4 módulos, con la misma lectura por temas: 12 sesiones, 4 semanas y unas 15 horas.
- Alineación a 2026-2027: cada ficha dice qué temario o guía vigente sigue el curso y cuándo se revisó. CAPM cita también el PMBOK 8.
- Las figuras de las clases se pueden ampliar a pantalla completa.
- El curso no vence. Las pruebas de práctica duran 365 días desde el pago, solas o incluidas en un curso; al vencer, el curso sigue abierto y se pueden comprar otra vez.
- Plan personal: cada persona elige inicio, días y tiempo, y el sitio reparte el curso en un calendario de 3 meses como máximo. Avisa si hay atraso y reacomoda lo pendiente. Se activa cuando la API guarda planes.
- «Mi espacio» tiene menú propio y una pantalla por sección (`/mi-espacio/…`): resumen, cursos, pruebas de práctica, calificaciones, certificados, compras y pagos, y cuenta. En teléfono el menú se despliega. `/campus` y `/calificaciones` llevan a las direcciones nuevas.
- «Mi espacio» reemplaza a «Mis cursos»: página privada con lo que sigue en cada curso, vencimientos, resultados y temas para reforzar, certificados, y compras y pagos con fecha, monto, estado y número de orden.
- Las referencias a la guía oficial (PMBOK 8, Guía de Scrum) se ven en un recuadro propio dentro de la clase. La ficha del curso dice cuántas hay y muestra un ejemplo.
- PMP anuncia aparte sus más de 900 preguntas para practicar.
- Práctica, simulacro, flashcards, centro de estudio y avance pasan a ser para inscritos. El menú muestra solo lo que la cuenta compró, y suma «Mis calificaciones».
- Se pueden comprar las pruebas de práctica de una certificación sin el curso.
- Formulario de contacto. La API envía el mensaje; el sitio no contiene la dirección de destino.
- **Cambio de datos:** los bancos ya no se publican con el sitio. Los entrega la API a quien compró. `check_dist.py` falla si el artefacto incluye un banco o más de 3 preguntas por certificación.
- El progreso guardado en el navegador se conserva. `/certificaciones/:id` ahora es la ficha; el panel pasó a `/panel/:id`.

## Unreleased - Rediseño de la portada y del estilo
- Sistema visual nuevo en todas las pantallas, claro y oscuro (`.kiro/steering/design-system.md`). Fuentes servidas desde el sitio.
- Menú de 12 enlaces agrupado; menú propio para teléfono; pie con todas las secciones; título de pestaña por página.
- Emblema propio para cada certificación y cada curso en portada, catálogos, paneles, fichas y campus. Los logos oficiales de AWS, PMI y Scrum.org solo se pueden ver en local (`docs/courses.md`); el sitio publicado no los incluye.
- Correcciones: «Saltar al contenido» llevaba a «Página no encontrada»; las páginas nuevas se abrían a la altura de la anterior; las explicaciones perdían sus saltos de línea.

## Unreleased - Cursos PMP, CAPM y Scrum Master
- Sección Cursos: catálogo, ficha, ingreso, compra con Webpay, campus por módulos, lecciones, cuestionarios, simulacro y certificado. Usa la API de cursos (`docs/courses.md`).
- Sin `VITE_COURSES_API_URL` solo se ven los temarios, con inscripciones cerradas. Los flujos de despliegue no cambian.
- PMP queda enlazado con su curso; CAPM y Scrum Master aún no tienen banco.

## Unreleased - Sprint 03 Spanish-first, bancos 1.0.0 con 1.565 preguntas autorizadas
- Bancos activos (versión 1.0.0, actualizados en su lugar): CLF-C02 236, AIF-C01 180, SAA-C03 237, PMP 2026 912. Total 1.565 de la meta de 1.650.
- Quedan sin publicar 85 preguntas nuevas: 67 pendientes (sin decisión o con supuesto no confirmado) y 18 rechazadas. Ninguna se publica por defecto.
- Revisión: 900 preguntas nuevas revisadas por nueve revisores de IA independientes del autor. No es revisión humana de experto. El PDF del ECO de PMI no pudo leerse con las herramientas; las preguntas PMP se revisaron contra el documento citado por conocimiento de dominio.
- Referencias corregidas: 26 citas textuales de PMP reemplazadas por la URL oficial del ECO 2026; tres enlaces 404 (CLF-C02 x2, SAA-C03 x1) reemplazados por páginas oficiales verificadas con HTTP 200. Enunciados, opciones y claves no cambian.
- Versión: no se creó 1.1.0. Desactivar 1.0.0 habría activado la compuerta de IDs legados, porque las versiones reemplazadas comparten questionId con la activa. No se modificó ninguna prueba de gobernanza.
- Pipeline: build_es_bank.py registra el revisor y la fecha de cada decisión.
- Verificación local: pytest 118/118; validate_bank 0 problemas; typecheck y lint OK; Vitest 258/258; Playwright 44 pasan y 3 omitidas; build OK; check_dist 0 problemas; escaneo de secretos 0 hallazgos.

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
