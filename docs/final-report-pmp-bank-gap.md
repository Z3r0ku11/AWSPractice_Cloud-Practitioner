# Informe final: brecha del banco PMP 2026

Solo conteos. Estado técnico de todas las preguntas PMP: `ai-reviewed` (elaboradas con IA, sin verificación humana).

## Conteos
| Certificación | Autorizadas | En cuarentena |
|---|---|---|
| CLF-C02 | 1438 | n/d |
| AIF-C01 | 409 | n/d |
| SAA-C03 | 520 | n/d |
| PMP 2026 | 500 (antes 292) | 0 |

- Por dominio: People 165, Process 205, Business Environment 130.
- Por enfoque: predictivo 200 (40,0 %), adaptativo 163 (32,6 %), híbrido 137 (27,4 %).
- Tipo: 450 de respuesta única, 50 de respuesta múltiple. Dificultad: fácil 153, media 271, difícil 76.
- Cobertura ECO: 26/26 tareas, 138/138 facilitadores.
- Posición de la respuesta correcta (únicas): A 113, B 112, C 112, D 113.
- Opción correcta más larga: 141/500 (28,2 %); antes 97,6 % en las 292 originales.

## Calidad
pytest 68; validate_bank 0 problemas; typecheck, lint y build sin errores; vitest 189; e2e 26 aprobadas, 2 omitidas; axe sin violaciones; check_dist 0 problemas; secret_scan 0 hallazgos; npm audit 0 vulnerabilidades.

## Fuentes candidatas
Tres repositorios revisados por metadatos de la API de GitHub el 2026-12-07: 0 importados.

## Riesgos
1. Sin verificación humana experta de las preguntas de IA.
2. Licencia del contenido original pendiente de decisión del propietario.
3. Comparación con el ECO privado y páginas PMBOK 8 sin revisar.
4. Bancos AWS con sesgo de longitud sin corregir (solo informe).

## Control de versiones
Rama feature/question-bank-engine. Etiqueta v0.3.0-stage sin cambios (523be66). SHAs: ver mensaje final del paso.
