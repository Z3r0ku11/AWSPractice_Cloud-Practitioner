# Sección Cursos

La sección Cursos muestra tres cursos (PMP, CAPM y Scrum Master) y consume una API externa. El sitio sigue siendo estático.

## Qué es público y qué no
- **En este repositorio, que es público:** títulos de módulos, cantidades y avisos legales (`app/src/courses/outlines.ts`).
- **Solo desde la API, con sesión y matrícula vigente:** lecciones, preguntas y material. La API califica; las respuestas correctas llegan después de entregar.
- **No subas** lecciones, preguntas ni respuestas de los cursos, tampoco en pruebas. `app/e2e/courses-api.ts` usa textos inventados.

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
2. En `app/`, copia `.env.example` a `.env.local`.
3. Ejecuta `npm run build` y `npm run preview`, y abre `http://127.0.0.1:4173`.

## Antes de publicar con ventas
- Desplegar la API y admitir el dominio del sitio en `PLA_CORS_ORIGINS`.
- Crear el cliente de Cognito y registrar la dirección del sitio como retorno de ingreso y de salida.
- Pasar las variables `VITE_*` al paso de compilación de `deploy-stage.yml`, que hoy no las define.
- Confirmar precios y activar Webpay real. Ambos pasos requieren autorización del dueño.
- Resolver DT-10, que hace fallar la verificación final de `deploy-stage.yml`.

## Ver los logos oficiales en local
El sitio publicado muestra un emblema propio por certificación y por curso. Para ver los logos oficiales en tu equipo, déjalos en `app/logos-locales/` como `clf-c02.png`, `aif-c01.png`, `saa-c03.png`, `pmp-201.png` (certificación y curso PMP), `capm-101.png` y `sm-101.png`, y recarga `http://127.0.0.1:4173`. Solo los sirven `npm run dev` y `npm run preview`: Git ignora la carpeta y `npm run build` no la copia. Publicarlos requiere permiso de AWS, PMI y Scrum.org.
