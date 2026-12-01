Originating issue: [#143](https://github.com/IgnacioBarEsp/maca-cotizador/issues/143).

## 1. Implementación

- [x] 1.1 Verificar issue, Project y dependencias. El gate de propuesta dio 13 PASS y 0 FAIL.
- [x] 1.2 Integrar y cotejar introducción, competencias y glosario. El índice debe enlazar las tres piezas.

## 2. Calidad y cierre

- [x] 2.1 Registrar OpenSpec 18/0, 88 enlaces sin roturas, residencia PASS y sync estable.
- [x] 2.2 Registrar la revisión adversarial y corregir sus hallazgos de cierre. El registro de abajo identifica el commit de cada corrección.
- [x] 2.3 Capturar la deuda y ejecutar la compuerta de archivo. `project-os debt capture` dio PASS, resultado `clean` y cero cambios en el registro; el gate de archivo dio 17 PASS y 0 FAIL.

El 30 de noviembre de 2026, hora de Ciudad de México, se ejecutó `npm run sdd:ready:archive -- --change write-thesis-introduction-and-competencies --run-local` con las tareas completas. Resultado: 17 PASS, 0 FAIL y 0 EXCEPTION. OpenSpec 1.6.0 archivó el cambio, incorporó un requisito a `residency-thesis` y el directorio recibió la fecha local. #143 conserva el trabajo restante del capítulo VI y del PDF.

## Revisión adversarial del 30 de noviembre de 2026

La revisión independiente sobre `95c43b8` registró 0 Blockers, 1 Major, 3 Minors y 0 Questions nuevas. Se aplicaron 4 correcciones. Q1, sobre el catálogo, los casos y el entorno de medición, sigue abierta para la sesión con MACA.

| ID | Corrección o pendiente | Commit |
|---|---|---|
| A-01 | Se identificó el diseño de medición como provisional en los capítulos I y IV, se distinguieron la línea base, la medición intermedia y la decisiva, y se trasladó a la sesión con MACA la confirmación del catálogo, los casos y el entorno. La Introducción conserva la misma distinción. | `96c2a3c` |
| A-02 | Se incorporó al propósito la elaboración de cotizaciones en menos tiempo que con la hoja de cálculo, como objetivo pendiente de medición. | `96c2a3c` |
| A-03 | Se describió el cambio de veredicto de FALLA a PASA con las mismas zonas observadas en el mismo orden, y se conservaron los límites de la simulación y de las tareas distintas en competencias y en el capítulo V. | `96c2a3c` |
| A-04 | Se acotó la restricción al modelo local de la crítica de diseño con datos reales y se mantuvo el límite del catálogo real en la cuenta de prueba de QA. | `96c2a3c` |
| Q1 | Abierta para la sesión con MACA. Se confirmarán el catálogo, los casos y el entorno de cada medición del capítulo VI. | Pendiente en `96c2a3c` |
