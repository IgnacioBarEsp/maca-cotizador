## Why

El issue #128 resuelve cuatro deudas del catálogo y del cotizador antes de Pedidos. D-041 conserva verificaciones de QA que se pueden documentar con cuentas ficticias existentes.

## What Changes

- Avisar en un borrador cuando cambian las referencias de «Mis precios» y permitir aplicarlas.
- Mantener la entrada visual de un aviso al reemplazar su contenido.
- Limpiar fotos huérfanas de KV tras un periodo de gracia. Avisar cuando una foto queda solo en este dispositivo.
- Registrar los resultados de D-041 en E-018. Conservar como pendientes las verificaciones que dependen de cuentas definitivas o dispositivos ajenos al ensayo.

## Capabilities

### New Capabilities

- `product-maintenance`: mantenimiento de fotos y avisos del catálogo y el cotizador.

## Impact

Documentación, interfaz, API y evidencia de autenticación. No agrega proveedores ni dependencias. La migración D1 agrega un registro de retiros y protege las referencias nuevas a fotos que ya se retiraron.
