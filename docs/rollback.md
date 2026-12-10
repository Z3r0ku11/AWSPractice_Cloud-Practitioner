# Rollback de STAGE

Estado: documento de procedimiento. No se ha ejecutado ningún despliegue ni comando de AWS en el Sprint 01, y el
ensayo de rollback queda pendiente para un sprint posterior. Los comandos de abajo los ejecuta una persona
autorizada, nunca un agente automático.

## Datos de referencia (solo lectura)

| Elemento | Valor |
| --- | --- |
| Cuenta | 664858858204 |
| Región | us-east-1 |
| Stack | awspractice-clf-c02-stage |
| Bucket | awspractice-clf-c02-stage-664858858204 (privado, versionado, AES256) |
| Distribución | E2BHNNKBSF6E1Q |
| URL | https://d30flk7k96ucdd.cloudfront.net |

## Por qué se puede volver atrás

- El workflow (`.github/workflows/deploy-stage.yml.draft`) sube artefactos nombrados con el SHA del commit y nunca usa
  `--delete`, así que la versión anterior sigue en el bucket.
- El versionamiento de S3 conserva cada versión anterior de `index.html`, `version.json` y `data/*.json`.
- Los archivos de `assets/` llevan hash en el nombre: la versión anterior y la nueva conviven.

## Opción A: volver a publicar un artefacto anterior (recomendada)

1. Identifica el SHA de la última versión buena (`git log` o el historial de ejecuciones del workflow).
2. Ejecuta el workflow de STAGE sobre ese SHA (el artefacto `cph-app-dist-<sha>` se reconstruye desde ese commit).
3. Comprueba el resultado con el paso de verificación del workflow (HTTPS 200 y `version.json` con el SHA esperado).

## Opción B: restaurar versiones de objeto en S3

Solo para una emergencia y con autorización explícita. Sustituye los marcadores entre `<>`.

```powershell
# 1. Listar versiones de los archivos de entrada.
aws s3api list-object-versions --bucket awspractice-clf-c02-stage-664858858204 --prefix index.html
# 2. Copiar la versión buena encima de la actual (crea una versión nueva, no borra nada).
aws s3api copy-object --bucket awspractice-clf-c02-stage-664858858204 --key index.html `
  --copy-source "awspractice-clf-c02-stage-664858858204/index.html?versionId=<VERSION_BUENA>" `
  --cache-control "no-cache" --metadata-directive REPLACE --content-type "text/html"
# 3. Repetir para version.json y los archivos de data/ afectados.
# 4. Invalidar la caché.
aws cloudfront create-invalidation --distribution-id E2BHNNKBSF6E1Q --paths "/index.html" "/version.json" "/data/*"
```

## Verificación después de un rollback

- `https://d30flk7k96ucdd.cloudfront.net/` responde 200 por HTTPS.
- `https://d30flk7k96ucdd.cloudfront.net/version.json` muestra el SHA esperado.
- La página Inicio muestra los conteos del catálogo.

## Pendiente

- Crear el rol OIDC de STAGE y configurar el entorno `stage` con aprobación manual.
- Ensayar el rollback en STAGE con autorización del usuario.
