## Why

Cuando el taller exige recuperar la credencial o actualizar el protocolo, la web puede montar la interfaz anterior. #595 protege la entrada pero deja recuperación incompleta. [#594](https://github.com/IgnacioBarEsp/maca-cotizador/issues/594)

## What Changes

- Mantener el estado y la acción de recuperación en la entrada v1.17.
- Conservar pendientes y permisos en acciones de reingreso, actualización y revocación.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-experience`: recuperación de cuenta o versión desde la entrada web v1.17.

## Impact

Entrada web, sincronización y textos de recuperación. Protege el recorrido asociado a activar un protocolo compatible con #606.
