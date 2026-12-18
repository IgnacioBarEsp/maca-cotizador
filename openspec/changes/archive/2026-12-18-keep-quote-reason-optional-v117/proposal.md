## Why

D-013 y D-044, la interfaz aprobada y la ruta actual permiten continuar sin motivo de ajuste. El contrato anterior de product-quoting y los cambios #482 y #488 bloquean algunos descuentos, y los adaptadores en laboratorio lo heredan. Resolver antes de habilitar la ruta.

## What Changes

- Alinear el dominio de precios, la revisión y la recuperación de borradores con el motivo opcional de v1.17. Conservar los cálculos exactos, advertencias de costo y límites de privacidad.
- Reconciliar los escenarios contradictorios de product-quoting, documentar el descarte y verificar regresiones.

## Capabilities

### Modified Capabilities

- `product-quoting` · Motivo opcional en el precio de cotización.
- `product-data-model` · Mantener costo exacto y aviso con motivo opcional, sin cambio del formato.

## Impact

[#494](https://github.com/IgnacioBarEsp/maca-cotizador/issues/494). Corregir la política de revisión en memoria sin modificar la apariencia ni activar rutas. Se excluyen los cambios visuales en P-93, pagos, tarifas y conexiones al almacenamiento.
