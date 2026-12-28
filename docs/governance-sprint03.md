# Gobernanza de datos, Sprint 03 (Spanish-first)

Este documento describe cómo se separan los bancos activos, históricos, fuentes pendientes y contenido en cuarentena, y cómo se traza cada pregunta. La plataforma no es material oficial de AWS ni de PMI.

## Separación mediante manifiestos y separación física

| Conjunto | Dónde vive | Cómo se identifica |
| --- | --- | --- |
| Bancos activos | `question-bank/<aws\|pmi>/<cert>/es/<bankVersion>/bank.json` | `lifecycle: ACTIVE` en `question-bank/governance/lifecycle.json` |
| Bancos históricos | `question-bank/aws/<cert>/bank.json`, `question-bank/pmi/pmp-2026/bank.json`, `question-bank/i18n/es-419/` | `INACTIVE` (bancos originales) o `ARCHIVED` (catálogo es-419 traducido) |
| Fuentes pendientes de aprobación | `question-bank/governance/sources.json` | `status: registered` (investigables; no publicables sin reutilización documentada) |
| Contenido en cuarentena | `C:\AWSPractice\quarantine\<cert>\` (fuera del repo) y `lifecycle: QUARANTINE` | `publicationStatus: quarantined` |

Los archivos históricos no se mueven ni se eliminan. Un banco desactivado sigue en `question-bank/` y en el historial de git. Solo cambia su estado en el manifiesto.

## Manifiesto de ciclo de vida

`question-bank/governance/lifecycle.json` (esquema `question-bank/schema/lifecycle.schema.json`) tiene una entrada por banco: `bankId`, `certificationId`, `language`, `version`, `lifecycle`, `reason`, `deactivatedAt`, `questionCount`, `path`. Un estado desconocido o ausente es un error. Los campos ausentes se guardan como `null`.

| Banco | Idioma | Preguntas | Estado |
| --- | --- | --- | --- |
| clf-c02 | en | 1.438 | INACTIVE |
| aif-c01 | en | 409 | INACTIVE |
| saa-c03 | en | 520 | INACTIVE |
| pmp-2026 | en | 500 | INACTIVE |
| pmp-2026-es-419-catalog | es-419 | 125 | ARCHIVED |

Los cuatro bancos originales suman 2.867 preguntas. El catálogo es-419 contiene 125 traducciones automáticas de preguntas de PMP 2026. Se cuenta aparte y no se suma a las 2.867. `lifecycle.verify_counts` recalcula los conteos desde los archivos reales y una prueba compara el resultado con el manifiesto.

## Qué llega al artefacto público

- Si la API entrega menos preguntas que el banco (por ejemplo, mientras se corrigen), el banco lleva `servedCount` en `lifecycle.json` y el sitio anuncia esa cifra. Para cambiarla: edita el número y ejecuta `python scripts/build_public_bank.py`.
- `scripts/build_public_bank.py` no publica bancos: escribe `catalog-counts.json` con los conteos de los bancos activos y, por banco, `{bankId, language, version, lifecycle, total}`.
- Una certificación sin banco activo queda con `total: 0` y `byDomain: {}`.
- El script borra cualquier copia pública de un banco y la carpeta `i18n/es-419`.
- `scripts/validators/check_dist.py` falla si `app/dist/data` contiene un banco, un catálogo traducido, más de 3 preguntas de una certificación o credenciales.

## Fuentes nuevas y autorización

`question-bank/governance/sources.json` registra las fuentes indicadas por el propietario: CLF-C02 (Examundo, CertifyDeck, CertificaTest, dominickcg), SAA-C03 (Anedre, L1TnzO, Examundo, Auladex), PMP 2026 (The Work Gym, Sazert, Examundo, material autorizado de Udemy). AIF-C01 no tiene fuentes y queda en `pendingCertifications`. Todas las fuentes están en `registered`. Investigar (inspeccionar archivos públicos, contar, evaluar con `normalize_new.py --evaluate`) no requiere aprobación ni licencia. Incorporar y publicar exige `license`, `reuseAuthorization` y `evidenceRef`; con permisos inciertos la fuente queda `registered` y el resto continúa.

`source_registry.gate` devuelve `authorized` solo si la fuente se declara autorizada y registra licencia, autorización de reutilización y referencia de evidencia. Sin esos datos devuelve `quarantined`. `publication.decide` consulta ese registro: una fuente del registro nunca se publica por una regla distinta.

## Normalización

`scripts/normalize_new.py` procesa solo registros de fuentes autorizadas, en español, sin traducir. Conserva enunciado, alternativas, respuestas, explicación, dominio, dificultad, certificación, versión de examen, identificador, URL de origen, licencia y versión del banco. Detecta duplicados exactos (se fusionan y conservan todas las `sourceReferences`), duplicados semánticos (solo informe) y contradicciones (nunca se fusionan ni se escriben). Una `examVersion` ausente o distinta de la certificación marca `validationStatus.technical = needs-review` y el registro no se publica. Sin fuentes autorizadas no escribe nada e informa solo conteos.

## Trazabilidad por pregunta

- `sourceReferences` conserva todas las fuentes de cada pregunta, junto con `sourceCommit`, `license`, `sourceUrl`, `bankVersion`.
- `validationStatus.structural`, `validationStatus.technical` y `publicationStatus` son campos separados.
- `question-bank/reports/manifest-<cert>.json` guarda el identificador y el SHA-256 de cada registro de los bancos históricos. `scripts/validators/manifest.py` genera el mismo formato para bancos nuevos.
- `question-bank/reports/governance.json` resume conteos por estado, fuentes por estado y el total histórico (2.867). No contiene texto de preguntas. Se regenera con `python scripts/build_governance_report.py`.

## Motor de traducción

`scripts/translation_engine.py` y `scripts/i18n_catalog.py` siguen en el repositorio pero están desactivados. Solo se ejecutan con `--enable` o `CPH_TRANSLATION_ENABLED=yes`. Ninguna ruta por defecto ni ninguna prueba llama a Bedrock.
