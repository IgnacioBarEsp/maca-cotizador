## Why

Ficha y Excel editan una lista de presentaciones. Dos teléfonos podrían escribir a partir de la misma versión y perder una edición. [#611](https://github.com/IgnacioBarEsp/maca-cotizador/issues/611)

## What Changes

- Aplicar revisión base y antecesor a actualizaciones de presentaciones desde app y Excel.
- Rechazar revisiones obsoletas en Worker según el mismo contrato de sincronización existente.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-data-model`: control de revisión de cambios a la lista de presentaciones.

## Impact

Operaciones de material, motor local, validación del Worker y pruebas con dos instalaciones. Este corte no escribe en producción.
