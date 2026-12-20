## Context

`ConnectedQuote117` recibe `review` desde Más y emite el aviso genérico. `Orders117` presenta `PaymentReview117` únicamente con un pedido seleccionado. En el HTML, «Pagos por revisar» abre la bandeja global con `go review`.

## Goals / Non-Goals

Volver a habilitar la entrada prevista por v1.17 con el mismo diseño P-115. Mantener cobros, reglas, permisos, persistencia y confirmaciones de #550. Fuera de alcance editar entregas y sistema de Avisos.

## Decisions

Más → Pagos por revisar → bandeja v1.17 → Volver → Más. El caso largo abre un pedido desde una fila y utiliza la navegación existente del detalle. Pedidos → detalle → revisión → Volver → detalle continúa igual. Aislar la ruta por sesión y taller. Reusar autorización de pedidos y reglas de mutación. Conservar confirmación y Deshacer.

## Risks / Trade-offs

No dejar acciones o datos de otro taller durante cambios de sesión. No confundir bandeja vacía con error. Comprobar CTA de regreso con teclado en WebKit y Edge y los casos de lectura, revocación y permiso.

## Migration Plan

No se migran datos. Revertir y republicar ante un regreso erróneo o ante una regresión en revisión de pagos.
