## Why

Un cliente que ignora la unidad o la temporada de la presentación puede mostrar un precio incorrecto. No debe recibir el catálogo nuevo.

## What Changes

Usar una versión de transporte nueva cuando se activen escrituras de presentaciones. Reintentar operaciones guardadas sobre el contrato anterior con sus revisiones originales. Los rechazos se conservan para revisión.

## Capabilities

### Modified Capabilities

- `product-data-model`: compatibilidad y cola.
- `release-pipeline`: preparación, prueba y reversión.

## Impact

App conectada y Worker con su verificación de respaldo. La integración final requiere #594, #611 y los flujos de #606.

[Encargo #615](https://github.com/IgnacioBarEsp/maca-cotizador/issues/615) · [E-615](../../../docs/residencia/evidence/E-615-activacion-presentaciones.md).
