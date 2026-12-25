# Sección Cursos

La sección Cursos muestra tres cursos (PMP, CAPM y Scrum Master) y las pruebas de práctica de cuatro certificaciones, y consume una API externa. El sitio sigue siendo estático.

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

El paso donde quedó cada persona se guarda en su navegador. La clase completada la decide la API.

## Lista de contenido
- El sitio numera las clases de corrido y quita el código inicial del título («1.2b »). Talleres, cuestionarios y simulacro no llevan número.
- La casilla solo informa. Una clase se marca cuando la API la da por completada; un cuestionario o simulacro, cuando `/api/me/grades` trae un intento aprobado. No se marca a mano, porque el avance habilita el simulacro y el certificado.
- Un taller se reconoce por `kind: "workshop"` en la clase o, si falta, por un título que empieza con «Taller» o «Actividad».
- El botón «Recursos» aparece en las clases incluidas en `resources[].lessonIds`. Los recursos sin ese campo se listan en «Material de apoyo» del curso. El archivo se guarda con el nombre de `downloadName`; `format` es solo el texto que se muestra.

## Ver los logos oficiales en local
El sitio publicado muestra un emblema propio por certificación y por curso. Para ver los logos oficiales en tu equipo, déjalos en `app/logos-locales/` como `clf-c02.png`, `aif-c01.png`, `saa-c03.png`, `pmp-201.png` (certificación y curso PMP), `capm-101.png` y `sm-101.png`, y recarga `http://127.0.0.1:4173`. Solo los sirven `npm run dev` y `npm run preview`: Git ignora la carpeta y `npm run build` no la copia. Publicarlos requiere permiso de AWS, PMI y Scrum.org.
