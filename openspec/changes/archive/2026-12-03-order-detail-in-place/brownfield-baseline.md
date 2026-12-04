# Línea base de Detalle del pedido

El corte es `3a30373`, fusión de [#170](https://github.com/IgnacioBarEsp/maca-cotizador/pull/170). La DoR de #165 se comprobó en 13/13.

- `OrderDetail` reemplaza su contenido al abrir pago, entrega, cancelación, excepción de anticipo o corrección. El comprobante ya tiene pantalla propia.
- `OrderPayments` conserva los pagos originales al anular. Su botón de regreso se desactiva durante la escritura y la cabecera tiene una guarda separada.
- `OrderOutcome` llama a las operaciones vigentes de entrega y cancelación. La dirección se encuentra en el resumen de entrega.
- `OrderCard` resuelve la foto de modelo por la ruta privada existente. El pedido conserva su instantánea de descripción, líneas e importes.
- Las pruebas del corte pasaron 477 de Vitest y 9 de Node en App, y 107 de Shared. [Inventario y recepción](../../../docs/residencia/evidence/E-023-order-detail-in-place.md).
