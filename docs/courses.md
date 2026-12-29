# Sección Cursos

La sección Cursos muestra nueve cursos (PMP, CAPM, Scrum Master; Cloud Practitioner, AI Practitioner y Solutions Architect de AWS; y tres de inteligencia artificial, uno por nivel: `ia-n1`, `ia-n2` e `ia-n3`) y las pruebas de práctica de cuatro certificaciones, y consume una API externa. El sitio sigue siendo estático.

## Qué es público y qué no
- **En este repositorio, que es público:** títulos de módulos, cantidades y avisos legales (`app/src/courses/outlines.ts`), y 3 preguntas de demostración por curso o certificación (`app/src/content/demoQuestions.ts`).
- **Solo desde la API, con sesión:** los precios.
- **Solo desde la API, con sesión y compra vigente:** lecciones, preguntas, bancos de práctica y material. La API califica; las respuestas correctas llegan después de entregar.
- **No subas** lecciones, preguntas ni respuestas de los cursos, tampoco en pruebas. `app/e2e/courses-api.ts` usa textos inventados.

Los bancos de `question-bank/` siguen en este repositorio público. Venderlos exige moverlos a un lugar privado: el sitio ya no los publica, pero cualquiera puede leerlos en GitHub.

El sitio oculta páginas para orientar al usuario, pero el control de acceso real está en la API.

## Configuración (se fija al compilar, sin secretos)
| Variable | Uso |
|---|---|
| `VITE_COURSES_API_URL` | Dirección de la API. Solo `https`, o `http` en este equipo. Vacía: temarios visibles e inscripciones cerradas |
| `VITE_COURSES_SIMULATED_LOGIN` | `1` activa el ingreso simulado. Se ignora si la API no está en este equipo |
| `VITE_COGNITO_DOMAIN`, `VITE_COGNITO_CLIENT_ID` | Ingreso con Cognito (código de autorización con PKCE, cliente sin secreto) |

`/#/ingresar` tiene un botón por proveedor, que agrega `identity_provider=Google` o `identity_provider=Microsoft` (los nombres de los proveedores en Cognito), y «Ingreso de administración», sin ese dato, que abre la página de Cognito. Los botones siguen las reglas de marca de [Google](https://developers.google.com/identity/branding-guidelines) y [Microsoft](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-branding-in-apps): texto «Iniciar sesión con…», logo oficial sin cambios, colores y fuentes propios, y el mismo tamaño para ambos. No cambies su estilo sin revisar esas páginas.

`app/.env.example` trae los valores para trabajar en local.

## Probar en local con la API
1. Inicia la API de cursos en el puerto 4000 con `PLA_WEB_URL=http://127.0.0.1:4173`, `PLA_RETURN_SUCCESS_URL='{WEB}/#/campus/{courseId}?compra=ok'` y `PLA_RETURN_FAILURE_URL='{WEB}/#/compra/resultado?estado={estado}&curso={courseId}'`.
2. Para las pruebas de práctica, agrega `PLA_RETURN_PRACTICE_SUCCESS_URL='{WEB}/#/panel/{certificationId}?compra=ok'`, `PLA_RETURN_PRACTICE_FAILURE_URL='{WEB}/#/compra/resultado?estado={estado}&certificacion={certificationId}'` y `PLA_PRACTICE_BANKS_DIR` con una carpeta que tenga cada `question-bank/**/es/1.0.0/bank.json` copiado como `<bankId>.json` (por ejemplo, `clf-c02-es-1.0.0.json`).
3. En `app/`, copia `.env.example` a `.env.local`.
4. Ejecuta `npm run build` y `npm run preview`, y abre `http://127.0.0.1:4173`.

## Antes de publicar con ventas
- Desplegar la API y admitir el dominio del sitio en `PLA_CORS_ORIGINS`.
- Crear el cliente de Cognito y registrar la dirección del sitio como retorno de ingreso y de salida.
- Pasar las variables `VITE_*` al paso de compilación de `deploy-stage.yml`, que hoy no las define.
- Confirmar precios y activar Webpay real. Ambos pasos requieren autorización del dueño.
- Borrar los bancos `data/*-es-1.0.0.json` del bucket del sitio: el despliegue no elimina archivos antiguos y seguirían abiertos.
- Definir en la API quién recibe el formulario de contacto (`PLA_CONTACT_TO`). No escribas la dirección en este repositorio.
- Resolver DT-10, que hace fallar la verificación final de `deploy-stage.yml`.

## Escribir una clase
La pantalla muestra una clase por pasos cortos. En el Markdown, una línea con `---` separa los pasos. Si no hay ninguna, el sitio corta por títulos, por etiquetas como `**Caso.**` o `**Ideas clave**`, o entre párrafos cerca de las 160 palabras; `**Pauta.**` siempre abre un paso, para que la persona intente la actividad primero. Las tablas de más de tres columnas obligan a desplazarse en el teléfono.

Una clase completa se muestra por temas, uno por pantalla, con un índice para saltar entre ellos. El sitio la reconoce porque sus títulos de nivel 2 van numerados (`## 2. Valor y plan de beneficios`), al menos dos. Lo anterior al primero es la introducción y cuenta como tema 1. Ahí `---` no separa pantallas: solo aísla cada `**Pauta.**`, que queda plegada en «Ver la pauta» hasta el siguiente `---`.

**Figuras.** Se escriben `![Figura 5.1. Título](figuras/clase-05-figura-1.svg)`, en clases y en casos. Son contenido pagado: no van en este repositorio.
- `GET /api/campus/courses/:id/figures/:archivo` entrega el archivo con matrícula vigente y el mismo encabezado `Authorization` de una clase. Tipo: `image/svg+xml`, `image/png`, `image/jpeg` o `image/webp`.
- `GET /api/courses/:id/figures/:archivo`, sin sesión, entrega solo las figuras que aparecen en el texto de la clase de muestra; las demás, 404.
- `:archivo` es un nombre simple (letras, números, `-`, `_` y extensión). La API debe rechazar cualquier ruta.
- «Ampliar figura» la abre a pantalla completa, para acercarla y recorrerla en el teléfono.
- El sitio ignora las imágenes de otras direcciones. Si una figura falla, la clase se puede seguir leyendo.

**Audios.** Narración de partes de una clase. Son contenido pagado: no van en este repositorio.
- `GET /api/campus/courses/:id/lessons/:leccion` agrega `audio: [{ audioId, title, section, seconds }]` solo con matrícula vigente. Nunca en la clase de muestra. Sin `audio`, la clase se ve igual que antes.
- `section` es el texto exacto de un título de nivel 3 de la clase (`### La definición de proyecto`): el reproductor va justo debajo. Si el título no existe, ese audio no se muestra.
- `GET /api/campus/courses/:id/audio/:audioId` entrega `audio/mpeg` con matrícula vigente y el mismo encabezado `Authorization`. Puede responder con una redirección a una URL firmada.
- El archivo se pide al pulsar «Escuchar», no al abrir la clase. Si falla, la clase se puede seguir leyendo.
- El reproductor dice «voz generada con IA». No lo quites mientras la voz sea sintética.

**Referencia a la guía oficial.** Una cita cuya primera línea es solo `> **En el PMBOK 8**` (o `En la Guía de Scrum`, `En la bibliografía oficial`: cualquier etiqueta que empiece con «En el» o «En la»), seguida de una lista, se muestra como recuadro con un libro. Las demás citas no cambian. Cada clase puede traer además `pmbok8: [{ topic, name, part: "estandar" | "guia", section, page }]`, `scrumGuide: [{ topic, name, section, page }]` o `references: [{ topic, name, document, section, page?, url? }]` (CAPM y los cursos de AWS, con los códigos o nombres de documento de su `curso.json`; con `url`, la ficha enlaza el documento), también en el catálogo público: con eso la ficha del curso anuncia cuántas referencias hay y muestra las de un tema.

El paso donde quedó cada persona se guarda en su navegador. La clase completada la decide la API.

## Cuánto dura cada compra
- **Curso:** no vence. Incluye clases, casos, cuestionarios, simulador, material y las preguntas propias de CAPM y Scrum Master. `expiresAt` va en `null` en `/api/me/access`, `/api/campus/dashboard` y `/api/campus/courses/:id`.
- **Pruebas de práctica (`practice`):** 365 días desde el pago, compradas solas o incluidas en un curso. El texto usa `PRACTICE_DAYS` de `outlines.ts`; la fecha llega en `/api/me/access`, en `practice[].expiresAt`.
- Al vencer, la certificación sale de `practice` y pasa a `expiredPractice: [{ certificationId, expiresAt }]`. Con eso el sitio explica qué venció y ofrece comprar de nuevo. Quien tiene el curso puede comprar las pruebas aparte: `/api/checkout` responde `ALREADY_ENROLLED` solo si siguen vigentes.
- `/api/practice/:id/bank` rechaza las pruebas vencidas. Las rutas del curso no dependen de esa fecha.

## Compras sin derecho a retracto
Todas las compras muestran junto al precio que no tienen derecho a retracto, con una casilla sin marcar que hay que aceptar. Los textos y su versión están en `app/src/courses/withdrawal.ts`; las condiciones completas, en `/condiciones`.

- `POST /api/checkout` recibe además `noWithdrawal: { accepted, version }`. Sin `accepted: true`, o con una versión que la API no conoce, no se crea el pago.
- El aviso no puede ser más chico que el precio (Decreto 52 de 2022, artículo 6; Ley 19.496, artículo 3 bis, letra b). Si cambia un texto, cambia también `WITHDRAWAL_VERSION`.

## Lanzamiento
Mientras `GET /api/catalog` trae `promo: { name, endsAt, buy, pay }`, el sitio muestra la fecha de término y ofrece el 3x2 en `/paquetes`, y no muestra `bundles`. El sitio no calcula montos.

- `product.priceClp` es lo que se cobra hoy y `product.afterPromoClp`, el precio desde `endsAt`. Los dos llegan solo con sesión. Sin `afterPromoClp`, el sitio no anuncia un precio posterior. Nunca se muestra tachado.
- `practice[].questionCount` es la cantidad exacta de preguntas de una prueba suelta limitada. Con `promo` y sin ese dato, el sitio no dice cuántas son.
- La cotización y el pago de varios cursos son los de «Paquetes de cursos», desde 2 cursos.

## Paquetes de cursos
Varios cursos completos en un solo pago. Todo es opcional: si `GET /api/catalog` no trae `bundles`, el sitio no los menciona. Porcentajes, paquetes y precios se configuran en la API; el sitio no calcula ningún monto.

```json
"bundles": {
  "tiers": [{ "minCourses": 2, "discountPercent": 10 }],
  "packages": [{ "packageId": "ruta-aws", "name": "Ruta AWS", "courseIds": ["clf-101", "aif-101", "saa-101"],
    "offer": { "courseIds": ["clf-101", "saa-101"], "listClp": 0, "totalClp": 0 } }]
}
```
- `tiers` y los nombres son públicos. `offer` solo llega con sesión y cubre los cursos que la persona no tiene; es `null` si le falta menos que el mínimo.
- `listClp` es la suma de los precios vigentes de esos cursos por separado. Es el único precio que el sitio muestra tachado.
- `GET /api/bundles/quote?courses=a,b`, con sesión, responde `{ courseIds, listClp, totalClp }`.
- `POST /api/checkout` con `{ courseIds, clientAmount }`. Si el precio ya no es `clientAmount`, 409 `PRICE_CHANGED` sin crear el pago; vale también para `productId`. Si ya tiene alguno de los cursos, 409 `ALREADY_ENROLLED`.
- Retorno aprobado: `/#/mi-espacio/cursos?compra=ok`. Fallido: `/#/compra/resultado?estado={estado}&paquete={courseIds separados por coma}`.
- En `orders[]` de `/api/me`: `courseIds`, `listClp` y `totalClp`.

## Mi espacio
`/mi-espacio` es el área privada de cada persona, con un menú y una pantalla por sección (`/mi-espacio/cursos`, `pruebas`, `calificaciones`, `certificados`, `compras` y `cuenta`); `/campus` y `/calificaciones` llevan ahí. El resumen muestra qué sigue en cada curso y para cuándo, pruebas de práctica con su vencimiento, resultados, certificados y compras. Cada parte carga y falla por separado. Avisa si unas pruebas vencen en 30 días o menos y si una compra de las últimas 24 horas sigue sin confirmar.

Usa lo que la API ya entrega: `/api/me`, `/api/me/access`, `/api/me/grades`, `/api/campus/dashboard` y `/api/campus/courses/:id`. Con estos campos opcionales muestra más:
- `GET /api/me`, en cada `orders[]`: `productName` (sin él, el sitio lo nombra por `courseId` o `certificationId`) y `simulated: true` si se pagó con la pasarela de prueba. No debe incluir datos de la tarjeta.
- `GET /api/me/orders/:orderId/receipt`, con sesión, para las compras pagadas o devueltas: el comprobante que se abre en `/mi-espacio/compras?comprobante={orderId}`. Con `?formato=html` entrega el archivo que se descarga. Para otra orden, 404 `RECEIPT_NOT_FOUND`. Los campos están en `ReceiptResponse` (`types.ts`); de la tarjeta, solo los últimos 4 dígitos. No es boleta ni factura, y la página lo dice.
- `GET /api/me/grades`, en cada nota: `byDomain: { "<tema>": { correct, total } }`, igual que en el intento. Con eso aparecen los «Temas para reforzar». El tema «General» no se muestra: ese cuestionario ya sale por su nombre en «Evaluaciones por repetir».

El sitio cuenta como pago simulado toda compra cuando el ingreso es el simulado (`VITE_COURSES_SIMULATED_LOGIN`). Los resultados de las pruebas de práctica se guardan en el navegador, no en la cuenta, y la página lo dice.

## Lista de contenido
- El sitio numera las clases de corrido y quita el código inicial del título («1.2b », «Clase 5: »). Talleres, cuestionarios y simulacro no llevan número.
- Un módulo con varios cuestionarios los nombra en orden en `practiceAssessmentIds`; con uno basta `practiceAssessmentId`. Los que no están en ningún bloque de `studyPlan` se listan después del plan, y la última clase lleva a ellos antes del simulacro.
- Los temas de cada clase que muestra la ficha están en `outlines.ts` (`topics`), por `lessonId`.
- La casilla solo informa. Una clase se marca cuando la API la da por completada; un cuestionario o simulacro, cuando `/api/me/grades` trae un intento aprobado. No se marca a mano, porque el avance habilita el simulacro y el certificado.
- Un taller se reconoce por `kind: "workshop"` en la clase o, si falta, por un título que empieza con «Taller» o «Actividad».
- El botón «Recursos» aparece en las clases incluidas en `resources[].lessonIds`. Los recursos sin ese campo se listan en «Material de apoyo» del curso. El archivo se guarda con el nombre de `downloadName`; `format` es solo el texto que se muestra.
- Las cifras públicas de cada curso (clases, minutos, horas y ritmo) están en `app/src/courses/outlines.ts`.

## Plan sugerido y plan personal
Todo va en `GET /api/campus/courses/:id`. Cada parte es opcional: sin ella, el sitio no la muestra.

```json
{
  "course": {
    "studyPlan": { "weeks": 12, "sessionsPerWeek": 3, "calendar": [{ "week": 1, "sessions": [{
      "kind": "lesson", "lessonId": "…", "title": "…", "minutes": 120,
      "blocks": [
        { "blockId": "s01-1", "kind": "lesson", "title": "…", "minutes": 11, "lessonId": "…" },
        { "blockId": "s01-2", "kind": "exercise", "title": "…", "minutes": 25, "resourceId": "…", "content": true, "breakAfter": 10 },
        { "blockId": "s01-3", "kind": "practice", "title": "…", "minutes": 40, "questionIds": ["…"] },
        { "blockId": "s01-4", "kind": "review", "title": "…", "minutes": 44 }
      ]
    }] }] }
  },
  "tickedBlockIds": ["s01-2"],
  "personalPlan": {
    "startDate": "2026-01-05", "limitDate": "2026-04-05", "weekdays": [1, 3, 5], "minutesPerDay": 120,
    "days": [{ "date": "2026-01-05", "blockIds": ["s01-1", "s01-2", "s01-3", "s01-4"] }]
  }
}
```

**Bloques**
- `kind`: `lesson`, `workshop`, `quiz`, `exam`, `exercise`, `practice` o `review`. En los cuatro primeros, `lessonId` o `assessmentId` indican qué abre el bloque. Un taller o cuestionario largo puede ocupar varios bloques con el mismo id.
- El avance de los cuatro primeros sale de la API: clase completada o intento aprobado. Los demás los marca la persona, quedan en `tickedBlockIds` y no cuentan para el certificado.
- `blockId` no debe repetirse en el curso ni cambiar entre versiones: planes y marcas se guardan con él.
- `practice` con `questionIds` abre una práctica solo con esas preguntas. Sin ellas, abre el banco del sitio y la persona elige.
- PMP incluye el banco del sitio (`certificationId` en `outlines.ts`), y ahí busca las `questionIds`. Los cursos de AWS no incluyen las pruebas de práctica: `practiceSold` solo enlaza las que se venden aparte. Si más adelante se incluyen, cambia `practiceSold` por `certificationId` y agrega los enlaces de `practice`. CAPM y Scrum Master no tienen: sus preguntas llegan en `GET …/blocks/:blockId`, en el orden de `questionIds`. Las respuestas se guardan en el navegador y no dan nota.
- `exercise` tiene su propia pantalla: el archivo de `resourceId` y, con `content: true`, el caso en pasos. Si además trae el `lessonId` de su clase, el sitio no lo usa.
- `GET /api/campus/courses/:id/blocks/:blockId` responde `{ body?, questions? }` y exige matrícula vigente, igual que una clase.
  - `questions`: solo en `practice` de un curso sin banco en el sitio. Usa el formato de un intento ya entregado, con `answer: null`: `{ questionId, type, stem, domain, answer, explanation, choices: [{ id, text, correct }] }`. `type` es `single`, `multiple` o `truefalse`.
  - `body`: el Markdown del bloque con `content: true`. `---` separa pasos, como en las clases, y la pauta va en el paso siguiente a cada tarea.
- `minutes` es tiempo de estudio, sin pausas. `breakAfter` son los minutos de pausa sugeridos después del bloque: se muestran en la sesión, no se marcan y no ocupan el tiempo diario del plan personal.
- Una sesión sin `blocks` es un solo bloque, con su `lessonId` o `assessmentId` como `blockId`. Un curso sin `studyPlan` usa las clases y el cuestionario de cada módulo y, al final, el simulacro (`courseBlocks` en `planBlocks.ts`).

**Plan personal**
- `personalPlan` es `null` si la persona aún no lo hizo. Si el campo no viene, el sitio no ofrece armarlo.
- `PUT /api/campus/courses/:id/plan` con `{ startDate, from, weekdays, minutesPerDay }` responde el `personalPlan` guardado. `weekdays` va de 1 (lunes) a 7 (domingo) y `from` es el primer día que se puede ocupar.
- `PUT /api/campus/courses/:id/plan/blocks/:blockId` con `{ done }` responde `{ tickedBlockIds }`.
- La API calcula los días, no los recibe. Usa las reglas de `app/src/courses/planSchedule.ts`, un archivo sin dependencias que se copia con sus pruebas: `limitOf`, `isValid` y `replan`. Cada bloque se le pasa con `session`, el número de su sesión en el calendario (`courseBlocks`): así una sesión que cabe en un día no se parte.
- Rechazos: 400 `VALIDATION` si los días, el tiempo o las fechas no sirven; 422 `PLAN_TOO_LONG` si lo pendiente no cabe hasta `limitDate`.
- Un cambio con el mismo `startDate` conserva `limitDate`. Un `startDate` distinto empieza un plan nuevo, con otro tope de 3 meses, aunque el anterior ya haya comenzado o vencido; lo hecho queda en su día. Un `startDate` nuevo y `from` no pueden ser anteriores a hoy, con un día de tolerancia por zona horaria.
- Los 3 meses son una referencia para organizarse. No cierran el curso ni las pruebas.
- `GET /api/catalog`: `personalPlan: true` en un curso muestra este beneficio en su ficha.

## Ver los logos oficiales en local
El sitio publicado muestra un emblema propio por certificación y por curso. Para ver los logos oficiales en tu equipo, déjalos en `app/logos-locales/` como `clf-c02.png`, `aif-c01.png`, `saa-c03.png`, `pmp-201.png` (certificación y curso PMP), `capm-101.png` y `sm-101.png`, y recarga `http://127.0.0.1:4173`. Solo los sirven `npm run dev` y `npm run preview`: Git ignora la carpeta y `npm run build` no la copia. Publicarlos requiere permiso de AWS, PMI y Scrum.org.
