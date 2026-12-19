## Why

Los Minor de la revisión de Fechas web v1.17 (#547) dejan sin aviso la lista llena de días sin envío, permiten que una respuesta escriba el JSON completo sobre cambios del otro teléfono, mantienen preguntas viejas que pueden revivir filas borradas y presentan el aviso con un texto y un anuncio mejorables.

## What Changes

- Mostrar en Fechas la pregunta de lista llena de días sin envío con su texto y sus botones.
- Responder las preguntas de calendario sin escribir el JSON completo sobre cambios ajenos; rechazar con aviso claro al llegar a 30 fechas propias.
- Caducar las preguntas cuando su fila cambia o desaparece, conservar como máximo 20 y descartar las más viejas.
- Decir «En el otro teléfono se quitó X.» y explicar «Quitarla también» / «Conservarla» cuando falta una fila.
- Usar un anuncio cortés que se lea una sola vez y mantener el filete entre secciones.
- Corregir el comentario de `dateStore117.ts` sobre la recarga inexistente.

## Capabilities

### Modified Capabilities

- `product-experience` · Preguntas y avisos de Fechas web v1.17.

## Impact

[#572](https://github.com/IgnacioBarEsp/maca-cotizador/issues/572). Afecta al motor compartido de sincronización, la pantalla web de Fechas, sus textos y pruebas. No cambia el formato de los ajustes ni la versión nativa. Queda fuera el `load` de Dates con `isCurrent` (#574).
