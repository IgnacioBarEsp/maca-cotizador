## Why

La ficha de respuesta lleva a Apartar el pedido y permite consultar el resumen y revertir el anticipo. El motor anterior ya gestiona pagos, preparación y entrega. La variante web del taller aún necesita el detalle de pedido de v1.17 y una forma de volver a los encargos por fecha sin buscar la cotización.

## What Changes

- Acceder a Agenda por fecha y recuperar los pedidos vinculados de la sesión. Mostrar el detalle v1.17 con folio, entrega, ramo, pagos e historial.
- Conectar registro y reversión de pagos, preparación, salida y entrega desde la misma ficha al motor de la sesión sin crear ventas paralelas. Integrar comprobante con datos mínimos y salida solo por acción de la florista.

## Capabilities

### Modified Capabilities

- `product-experience` · Agenda, pedido y entrega en la web del taller.

## Impact

[#531](https://github.com/IgnacioBarEsp/maca-cotizador/issues/531). Un pedido de la web se sigue desde la agenda hasta su entrega. La florista puede consultar lo acordado, anotar movimientos y abrir un comprobante. Pagos bancarios reales, envío de comunicaciones, integración con otra plataforma y cambios al sistema de acceso.
