# Base de trabajo

Más enumera Papelera («Recuperar registros y pedidos cancelados») sin destino conectado en la web v1.17; la fila solo aparece con `hasBin`. Quitar un cliente, un ramo o un insumo manda `delete`: el servidor deja una lápida con `deleted_at` y campos vacíos, y no hay forma de recuperarla. `model` y `material` tienen `active`, que apaga sin sacar de las listas de edición.

Un pedido cancelado guarda `cancelledAt`, `cancelOutcome` y su `stateHistory`, pero `orderTransition` no permite salir de `cancelado`. La retención diaria del servidor anonimiza los datos de entrega (`PERSONAL_FIELDS.order` y `anonymizedAt`) cuando pasa `retentionRecipientDays` desde `cancelledAt` o `deliveredAt`. Las cuentas tienen el rol `admin` o `colaboradora`.

[moreMenu117.ts](../../../product/app/src/ui/moreMenu117.ts), [dictionary.ts](../../../product/shared/src/domain/dictionary.ts), [order.ts](../../../product/shared/src/domain/order.ts), [accounts.ts](../../../product/shared/src/domain/accounts.ts), [sync.ts](../../../product/server/src/sync.ts), [retention.ts](../../../product/server/src/retention.ts).
