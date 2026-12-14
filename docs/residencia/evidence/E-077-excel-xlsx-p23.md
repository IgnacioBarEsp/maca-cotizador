# E-077 — Importar Excel XLSX, P-23 (#261)

Evidencia del Orquestador para [#261](https://github.com/IgnacioBarEsp/maca-cotizador/issues/261) y el [change import-flexible-excel](../../../openspec/changes/import-flexible-excel/tasks.md).

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Pruebas de la app | PASS · Vitest | 1111 pruebas. |
| Pruebas de shared | PASS · Vitest | 226 pruebas. |
| TypeScript | PASS | App y shared sin errores de tsc. |
| Recuperación en Edge | PASS · Edge | `test-excel-import-recovery`: 1 de 1. |
| Catálogo en Edge | PASS · Edge | `test-catalog-flow`: 9 de 9. |
| Vista previa XLSX en Edge | pendiente | `test-excel-xlsx-preview.mjs` en curso. |
| Revisión adversarial (Sonnet) | Hallazgos corregidos | Ronda 1: 3 Major (vista previa sin columnas, sinónimos de precio y textos) y 4 Minor. En la ronda 2 quedaron 1 Major (motivo con nombre interno) y 1 Minor de diseño (muro de texto). Ambos se cerraron en `dd2cade4` con P-23 B. |
| Revisión adversarial final | pendiente | Falta revisar el resultado de `dd2cade4`. |
| Biblioteca XLSX | PASS | `read-excel-file` 9.3.25, licencia MIT. Lectura del archivo sin red. |
| TalkBack y S21 | SKIP | Sin medir. Seguimiento en [#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254). |

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-23 B, registrado en [la galería](../ux/11-galeria.md). Textos de error como nota local. |
| Huecos y distancia | Se corrigió el muro de texto de la ronda 2 en `dd2cade4`. |
| Alcance de los patrones | P-23 B para la vista previa. Los textos de error se registraron como nota local. |
| Símbolos | Pendiente de comprobación en el recorrido de la vista previa. |
| Familia | Importación desde Excel en Catálogo. |

## Límites conocidos

- Pendientes el recorrido de la vista previa XLSX y la revisión final.
- TalkBack y S21 quedan en #254 (SKIP).
