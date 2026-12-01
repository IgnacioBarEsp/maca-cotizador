## Why

El issue #128 resuelve tres deudas del catálogo y del cotizador antes de Pedidos. D-041 conserva verificaciones de QA que se pueden documentar con cuentas ficticias existentes.

## What Changes

- Avisar en un borrador cuando cambian las referencias de «Mis precios» y permitir aplicarlas.
- Mantener la entrada visual de un aviso al reemplazar su contenido.
- Avisar cuando una foto queda solo en este teléfono.
- Registrar los resultados de D-041 en E-018. Conservar como pendientes las verificaciones que dependen de cuentas definitivas o dispositivos ajenos al ensayo.

## Capabilities

### New Capabilities

- `product-maintenance`: mantenimiento de fotos y avisos del catálogo y el cotizador.

## Impact

Documentación, interfaz y evidencia de autenticación. Las pruebas de QA usan la API existente.

## No objetivos

La limpieza automática de fotos queda fuera del cambio y `debt-bd132967e1a2` sigue abierta. La revisión adversarial de #128 (B-01 y M-01) identificó riesgos para los borradores sin conexión y los respaldos de D1. [E-018](../../../../docs/residencia/evidence/E-018-pay-product-debt.md#decisión-de-la-revisión-adversarial)
