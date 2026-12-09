Originating issue: [#205](https://github.com/IgnacioBarEsp/maca-cotizador/issues/205).

Dependencias: capítulos I a V, conclusiones y resumen archivados; evidencias E-020 a E-036; D-050 y #23.

## Why

El asesor interno pidió revisar el avance de la tesis. El capítulo V se quedó en el corte del 30 de noviembre y presenta como pendientes bloques ya integrados, y el capítulo VI solo tiene un apartado. Sin actualizar, el asesor revisaría un estado que ya no es real.

## What Changes

- Capítulo V con corte al 8 de diciembre: Tabla 5.6 actualizada y apartados nuevos para precios y clientes, acciones en el lugar, Catálogo B, texto al 200 % y confirmaciones de la casa, y los pendientes para el cierre.
- Capítulo VI con la verificación técnica (suites actuales), la comparación con la hoja, accesibilidad, la línea base parcial de tiempo y los resultados pendientes con MACA.
- Resumen, sección 4.8.1, conclusiones de los objetivos 3, 4, 5 y 8, introducción general e índice de la tesis al mismo corte.
- Nombre de la carrera como en la carta de presentación del ITESZ.
- Lenguaje llano sin formato de código ni diagramas con guiones; Figuras 2.1, 2.2 y 4.1 como imágenes; formulario, propuesta de agosto y opiniones de las floristas citadas por rol; tabla de problemas y soluciones (§5.6); uso de asistentes de inteligencia artificial (§4.5.3); metodología ágil (§4.2.1) y Project Engineering OS como base del repositorio (§4.2.2).
- Formato de la tesis de ejemplo del ITESZ en el exportador: portada con etiquetas y logotipos privados, página propia por capítulo, sangría y pies en 10 puntos; Anexos con el glosario y los rubros 13, 17 y 18 marcados como pendientes.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `residency-thesis`: estado del capítulo V, contenido del capítulo VI y formato del exportador.

## Impact

- **Documentación:** capítulos IV, V y VI, introducción, conclusiones, competencias, anexos, resumen e índice de la tesis.
- **Exportador:** `scripts/thesis/` (plantilla, portada, maquetación y pruebas).
- **Fuentes:** evidencias E-012 a E-036, D-050, #23 y la carta de presentación del ITESZ.
- **Riesgos:** presentar trabajo técnico como impacto, o exponer datos privados.
- **Rollback:** revertir el PR; no toca el producto, datos ni servicios.
- **No objetivos:** resultados con MACA, agradecimientos, contenido de los anexos B a D, portada al estilo de las clases, entrega en Classroom (#71) y producto.
