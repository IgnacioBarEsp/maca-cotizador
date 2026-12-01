Originating issue: [#143](https://github.com/IgnacioBarEsp/maca-cotizador/issues/143).

Plan maestro: Residencia MACA 2026, [backlog y horas](../../../../docs/residencia/05-backlog-and-hours.md) y [plan de tesis](../../../../docs/residencia/tesis/README.md). El capítulo IV (#122) se integró en [#156](https://github.com/IgnacioBarEsp/maca-cotizador/pull/156).

## Why

El desarrollo del sistema requiere un capítulo trazable al rubro 12 del Anexo XXVIII. La evidencia de software, las decisiones de diseño y las actividades previstas se distinguen por su alcance al corte documental del 30 de noviembre de 2026.

## What Changes

- Incorporar el capítulo V con requisitos, arquitectura, modelo de datos, diseño de experiencia e implementación por bloques.
- Actualizar su índice, referencias y trazabilidad de residencia. Incorporar ocho figuras revisadas, entre diagramas, comparaciones y capturas sanitizadas.
- Registrar E1, los nombres por porcentaje real y G1 de #121 como parciales, y 134-A como pendiente de programación. Documentar el ajuste del protocolo a partir de #150, #152 y #154.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `residency-thesis`: incorpora el alcance, la trazabilidad, los estados de evidencia y las reglas de figuras del capítulo V.

## Impact

- Superficie `documentation`. Los riesgos son atribuir a producción resultados de QA y trasladar datos privados al texto o a las figuras. Se cotejarán fuentes y entornos y se inspeccionará cada figura.
- La revisión adversarial identificó correcciones de trazabilidad, alcance y privacidad. La elección de catálogo, casos y entorno para la medición queda abierta para la sesión con MACA.
- Para revertir, se revierten los commits documentales y se comprueban los enlaces y el estado de residencia.
- El capítulo VI, las mediciones con MACA, el piloto, el PDF final y la implementación de producto quedan fuera de alcance.
