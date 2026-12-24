# Informe de QA, Sprint 01 (FEAT-004)

Entorno: Windows, Node 26.3.1, Python 3.13.14. Vite 8.4.1, Vitest 5.1.2 y Playwright 1.65.2 funcionan en Node 26.3.1 sin cambios al entorno.
Este informe contiene conteos y resultados. No incluye texto de preguntas.

## Resultados

| Comprobación | Comando | Resultado |
| --- | --- | --- |
| Pipeline de datos | `python -m pytest scripts/tests` | 33 pruebas, todas pasan |
| Tipos | `npm run typecheck` (en `app/`) | Sin errores |
| Lint | `npm run lint` | Sin errores ni avisos |
| Pruebas unitarias y de componentes | `npm test` | 13 archivos, 91 pruebas, todas pasan |
| Build | `npm run build` | Correcto. `index` 303 kB (96 kB gzip) y `Dashboard` 380 kB (110 kB gzip), cargado bajo demanda |
| E2E | `npm run e2e` (Chromium, `vite preview` en 127.0.0.1:4173) | 13 pruebas, todas pasan |
| Escaneo de secretos | `python scripts/validators/secret_scan.py` | 0 hallazgos en los archivos rastreados y en `app/dist` |
| Contenido desplegable | `python scripts/validators/check_dist.py` y `python scripts/scan_dist_quarantine.py` | 0 problemas. 1867 preguntas publicadas (CLF-C02 1438, AIF-C01 409, SAA-C03 20), 1880 ids en cuarentena comprobados, ninguno en `app/dist` |
| Auditoría de dependencias | `npm audit` | 0 vulnerabilidades (solo informativo) |
| Borrador de workflow | `yaml.safe_load` de `.github/workflows/deploy-stage.yml.draft` | Parsea. No hay `.yml` ni `.yaml` activos en `.github/workflows` |

## Cobertura de las pruebas E2E

- Catálogo con conteos reales (leídos de `catalog-counts.json`) y disponibilidad: CLF-C02 y AIF-C01 "Disponible", SAA-C03 "Muestra limitada (20)", PMP "En preparación: sin banco autorizado". Pie de página con el aviso de que no es material oficial.
- Los ocho enlaces de navegación abren su página. "Mi estudio" y "Guía del examen" muestran "Próximamente".
- El panel muestra "Sin datos" y ningún "0 %" antes de responder.
- Práctica: 40 preguntas con respuesta única y múltiple y comprobación inmediata (la prueba exige haber visto ambos tipos).
- Simulacro: sin retroalimentación hasta finalizar. Sin cuenta atrás cuando la duración del examen es `null` (CLF-C02 y SAA-C03): se muestra el tiempo transcurrido. Confirmación al finalizar y resultados.
- Recarga: la sesión guardada se reanuda en la misma pregunta.
- Marcar para revisar y favoritas.
- Exportar progreso, borrar LocalStorage, importar el archivo. Un archivo inválido se rechaza sin escribir nada.
- Tema oscuro: se aplica y persiste tras recargar.
- Viewport de 375 px sin desplazamiento horizontal en Inicio, Certificaciones, Práctica, panel, Historial y Quiz.
- axe (`@axe-core/playwright`) sin violaciones en Inicio y Quiz (tema claro).

## Comprobaciones de contenido del sitio construido

`secret_scan.py` también comprueba `app/dist`: sin `.env`, `.pdf`, claves, rutas de cuarentena ni `private-docs`; sin referencias a `awsPractice` en los JSON de datos; y ningún `questionId` en cuarentena (`C:\AWSPractice\quarantine\*\quarantine.json`) aparece en `dist/data`. `dist/data` contiene solo `clf-c02.json`, `aif-c01.json`, `saa-c03.json` y `catalog-counts.json`.

## Limitaciones conocidas

- axe cubre solo Inicio y Quiz en tema claro. Una auditoría WCAG completa y Lighthouse quedan para un sprint posterior.
- El progreso por pregunta se registra al finalizar la sesión. Las preguntas sin responder no se registran. Una sesión abandonada sin finalizar no actualiza las métricas.
- En modo práctica, las preguntas de respuesta única se comprueban al seleccionar la opción. Las de respuesta múltiple necesitan "Comprobar respuesta".
- El límite de tiempo del simulacro se calcula de forma proporcional con el tiempo y el número de preguntas de la configuración de la certificación. Esos valores vienen de la guía oficial según el registro de certificaciones y están marcados "verificar antes de publicar". El simulador oficial queda diferido.
- La prueba E2E de práctica depende de que 40 preguntas aleatorias incluyan ambos tipos. Con la proporción real del banco CLF-C02 (280 múltiples de 1438) la probabilidad de no ver ninguna múltiple es de unas 1,7 en 10.000 (0,805^40).
- No se ejecutó ningún comando de AWS ni despliegue. El workflow de STAGE es solo un borrador `.draft`.

## Addendum — Brecha del banco PMP
Resultados con 500 preguntas PMP: pytest 68 aprobadas; validate_bank 0 problemas; typecheck y lint sin errores; vitest 189; e2e 26 aprobadas y 2 omitidas (solo STAGE); axe sin violaciones en Inicio y Quiz; check_dist 0 problemas (2867 preguntas publicadas); secret_scan 0 hallazgos; npm audit 0 vulnerabilidades.
