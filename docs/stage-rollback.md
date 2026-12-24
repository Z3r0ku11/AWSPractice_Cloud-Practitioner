# Rollback de STAGE

El rol `GitHubActions-CertificationPracticeHub-Stage` no puede leer versiones de objetos ni borrar objetos (mínimo privilegio), así que el rollback es manual, con un perfil de AWS autorizado por el usuario.

1. Abre el resumen del job `deploy-stage` y anota los `VersionId` previos de `index.html` y `version.json` (paso "Record previous release").
2. Restaura cada objeto copiando la versión anterior sobre la actual:
   `aws s3api copy-object --bucket awspractice-clf-c02-stage-664858858204 --key index.html --copy-source "awspractice-clf-c02-stage-664858858204/index.html?versionId=<ID>" --cache-control no-cache --metadata-directive REPLACE --content-type text/html`
   Repite para `version.json` (`--content-type application/json`) y, si cambiaron, para `data/*.json` (`--cache-control public,max-age=300`).
3. Invalida: `aws cloudfront create-invalidation --distribution-id E2BHNNKBSF6E1Q --paths "/index.html" "/version.json" "/data/*" "/"` y espera con `aws cloudfront wait invalidation-completed`.
4. Verifica que `https://d30flk7k96ucdd.cloudfront.net/version.json` devuelve el commit anterior.

Los archivos de `assets/` llevan hash en el nombre y nunca se borran, por lo que el `index.html` anterior sigue funcionando.
