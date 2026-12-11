## Why

Apartar trae la fecha de hoy y permite guardar sin haber acordado el día. Una venta de mostrador exige seguir los pasos de un pedido por entregar aunque ya se cobró y se entregó. [#238](https://github.com/IgnacioBarEsp/maca-cotizador/issues/238) concreta P-02 del [rediseño por flujos](https://github.com/IgnacioBarEsp/maca-cotizador/issues/127).

## What Changes

- Apartar empieza con la fecha vacía y abre el detalle con un aviso al guardar. El anticipo se lee junto al total.
- Venta en tienda registra el total recibido y la entrega con una acción. El detalle conserva la corrección del estado con motivo y la anulación del pago.
- El mapa de flujos y las pruebas registran los recorridos en Edge con un catálogo ficticio.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-orders` incorpora la fecha explícita y el cierre de la venta en tienda.

## Impact

Las superficies son interfaz y documentación. Se usan la conversión con pago inicial y las transiciones vigentes. La comprobación del cierre precede al aviso de éxito. Una interrupción puede dejar un pedido pagado entre transiciones y se recupera desde el mismo intento o desde el detalle.

P-01 aporta el detalle y las dos reversiones. El cambio carece de dependencias nuevas, migraciones y costos. Quedan fuera el Worker, el modelo de datos, el modo oscuro y los cambios de movimiento y sonido. Si falla el recorrido o aparece una venta con saldo o estado incorrecto, revertir el PR y abrir el pedido existente para conciliarlo. Los pedidos escritos siguen siendo legibles en la versión anterior.
