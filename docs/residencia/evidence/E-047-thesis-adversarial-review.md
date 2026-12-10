# E-047 — Revisión adversarial de la tesis (#205)

Fecha: 10 de diciembre de 2026. Issue: [#205](https://github.com/IgnacioBarEsp/maca-cotizador/issues/205). Change: `update-thesis-advisor-review`.

## Resultado

La revisión independiente CX-T01 sobre `e50cdeb..b86dbb5` y `bd44663` encontró 0 Blockers, 7 Majors, 7 Minors y 3 preguntas. CX-T01r2 revisó las correcciones `40c5e9f` y `6228a4f`: confirmó los siete Majors originales corregidos o reducidos a un Minor, y encontró 2 Majors bibliográficos, 2 Minors y una pregunta. Los informes completos se conservan fuera del repositorio.

CX-T01d cotejó las correcciones de `8de24b5` en el árbol: las citas W3C, Zetetic y SQLite señaladas corresponden a sus obras; las cinco rutas del INEGI señaladas quedaron restituidas; y la frase de CI se acotó al flujo de producto. Resultado de los Majors puntuales: **PASS**, 0 Blockers y 0 Majors abiertos en esas revisiones. Las pruebas del exportador pasaron 9/9 con `--test-isolation=none` y OpenSpec 19/19. Estas pruebas no demuestran la correspondencia integral de las citas.

## Límites y pendientes

- **SKIP — Minor 3 de CX-T01r2:** el orden APA por fecha y el cotejo integral de citas por identidad de obra siguen abiertos como `debt-552e8b45b41d`. La reasignación previa produjo referencias incorrectas; antes de cambiar sufijos se necesita un inventario verificable antes y después.
- **SKIP — Q-03:** Ignacio debe cotejar el nombre del programa en la portada del ejemplar entregado. Los originales y la maquetación final no fueron cotejados en estas revisiones.
- La revisión adversarial está realizada y sus Blockers y Majors están corregidos; esto no convierte los pendientes anteriores ni el gate de archivo en PASS.

## Rollback

Revertir el PR del change restaura la documentación y el exportador anteriores; conservar este registro si se necesita explicar la revisión histórica.

## Orden APA 7 con fechas específicas (10 dic 2026)

- Barboza Espinoza 2026: la ponencia del 24 de septiembre pasa al final de su grupo (2026x) y las letras r–w se recorren; INEGI 2025: ENDUTIH (6 de mayo) es 2025a, los Censos Económicos nacionales 2025b y Michoacán 2025c.
- Comprobación mecánica contra `8de24b5`, la versión cuyas citas verificó la revisión independiente: aplicar el mismo remapeo a esa versión reproduce línea por línea los capítulos I, II, IV y las referencias actuales, y cada letra nueva nombra el mismo título que la anterior (0 discrepancias). Cada sufijo citado tiene entrada; exportador 9/9.
- La explicación de la regla en las referencias ya describe el orden por fecha de APA 7 (hallazgo menor de la verificación CX-T01f).
