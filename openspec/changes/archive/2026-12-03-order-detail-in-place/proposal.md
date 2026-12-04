## Why

El detalle vigente separa las acciones del pedido de su contexto. La florista necesita identificar el ramo al entregar, consultar el saldo y resolver el siguiente paso sin perder de vista el pedido. La alternativa A se aprobó el 1 de diciembre de 2026.

Issue de origen [#165](https://github.com/IgnacioBarEsp/maca-cotizador/issues/165).

## What Changes

- Presentar el ramo, la clienta y el saldo en el detalle aprobado.
- Abrir una acción editable a la vez dentro del pedido. Esto cubre pago, anticipo, continuar sin anticipo, entrega, cancelación y corrección de estado.
- Reunir los movimientos y mantener las acciones de comprobante y agenda.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-orders` incorpora el detalle de pedido y sus confirmaciones en el lugar.

## Impact

Superficies declaradas de documentación e interfaz. El alcance abarca OrderDetail y sus componentes de pago y resultado. Se reutilizan el catálogo privado, el repositorio de pedidos, las transiciones y la sincronización vigentes. Se excluyen la conversión, el rediseño de agenda y el esquema de almacenamiento.

La evidencia se registra en [E-023](../../../docs/residencia/evidence/E-023-order-detail-in-place.md). El retroceso consiste en revertir la versión de la app si se pierde una acción, cambia un importe o se guarda una transición distinta de la confirmada.
