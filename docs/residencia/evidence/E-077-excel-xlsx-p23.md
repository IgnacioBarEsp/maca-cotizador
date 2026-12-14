# E-077 — Importar Excel XLSX, P-23 (#261)

Evidencia del Orquestador para [#261](https://github.com/IgnacioBarEsp/maca-cotizador/issues/261) y el [change import-flexible-excel](../../../openspec/changes/archive/2026-12-14-import-flexible-excel/tasks.md).

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Pruebas de la app | PASS · Vitest | 1111 pruebas. |
| Pruebas de shared | PASS · Vitest | 226 pruebas. |
| TypeScript | PASS | App y shared sin errores de tsc. |
| Recuperación en Edge | PASS · Edge | `test-excel-import-recovery`: 1 de 1. |
| Catálogo en Edge | PASS · Edge | `test-catalog-flow`: 9 de 9. |
| Vista previa XLSX en Edge | PASS | `test-excel-xlsx-preview.mjs` 1/1 (d3a17929): .xlsx real a 360 × 800 y 1280 × 800, texto al 100 y al 200 % (`setTextSize`, barra de pestañas incluida), sin desborde; «Usé:» y «Dejé fuera:» sin identificadores internos. |
| Revisión adversarial (Sonnet) | Hallazgos corregidos | Ronda 1: 3 Major (vista previa sin columnas, sinónimos de precio y textos) y 4 Minor. En la ronda 2 quedaron 1 Major (motivo con nombre interno) y 1 Minor de diseño (muro de texto). Ambos se cerraron en `dd2cade4` con P-23 B. |
| Revisión adversarial final | PASS | Sonnet sobre d3a17929 con capturas a 360: 0 Blocker, 0 Major. Cerrados los rótulos de grupo (`type.strong`), el `gap` fuera de escala y la superposición al 200 % (era del método simulado). |
| Biblioteca XLSX | PASS | `read-excel-file` 9.3.25, licencia MIT. Lectura del archivo sin red. |
| TalkBack y S21 | SKIP | Sin medir. Seguimiento en [#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254). |

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-23 B, registrado en [la galería](../ux/11-galeria.md). Textos de error como nota local. |
| Huecos y distancia | Se corrigió el muro de texto de la ronda 2 en `dd2cade4`. |
| Alcance de los patrones | P-23 B para la vista previa. Los textos de error se registraron como nota local. |
| Símbolos | La flecha «→» solo significa «va a» (columna del archivo → dato de la app); no se usa con otro significado. |
| Familia | Importación desde Excel en Catálogo. |

## Límites conocidos

- El selector de archivos en el teléfono real, TalkBack y el S21 quedan en SKIP para el lote #254.
- `type.strong` no escala con el texto del sistema (`theme.ts:57`); ya era así en la app y queda como seguimiento aparte.
- TalkBack y S21 quedan en #254 (SKIP).
