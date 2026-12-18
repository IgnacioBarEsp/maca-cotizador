# Base de trabajo

Agenda conserva el detalle acordado por pedido. Más y Flores e insumos muestran Compras sin el recorrido de faltantes. #496 se refiere a presentaciones de un insumo. El alcance actualizado de v1.17 añade la lista del taller sin reabrir el alcance histórico de #60.

[actions117.ts](../../../../product/app/src/order/actions117.ts), [agenda117.ts](../../../../product/app/src/order/agenda117.ts), [Materials117.web.tsx](../../../../product/app/src/ui/Materials117.web.tsx), [moreMenu117.ts](../../../../product/app/src/ui/moreMenu117.ts), [ConnectedQuote117.tsx](../../../../product/app/src/shell/ConnectedQuote117.tsx), [booking117.ts](../../../../product/shared/src/domain/booking117.ts).

En la prueba de recarga de Edge del 18 de diciembre, [el bloqueo de pestaña](../../../../product/app/src/web/web-platform.ts) rechazó la apertura aun con un único documento en uso. La lectura de la base depende de obtener ese bloqueo.
