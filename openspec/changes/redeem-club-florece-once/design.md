## Context

#199 está en Parking (depende de que MACA confirme la vigencia del Club). Orquestador pidió adelantar solo la regla de dominio del canje, sin pantalla, para cerrar el riesgo de «8 de 8 se canjea dos veces».

## Decisions

1. **Las flores no se guardan.** Se calculan de pedidos y pagos, como dice #199. Solo el canje se guarda.
2. **Un canje por grupo y tarjeta, con id fijo.** `cf-<ficha titular>-<tarjeta>`, donde la ficha titular es el id menor del grupo de fichas unidas (`cardHolder`). No hace falta saber qué ficha sobrevivió a la unión: todo teléfono que conoce el mismo grupo arma el mismo id, abra la ficha que abra. El canje lleva el número de tarjeta que vio la florista; nunca se mueve a «la siguiente». Esto vuelve idempotentes el doble toque y el reintento.
   - Un teléfono que aún no sabía de la unión escribe otro id. `mergeRedemptions` agrupa por grupo y tarjeta: queda uno y el otro sale en `merged` para cancelar su regalo.
   - Quién queda, sin reloj: primero el activo, luego el que tiene el id propio del grupo, luego el id menor. Copias del mismo id: gana el intento mayor y, en el mismo intento, la copia deshecha. El resultado no depende del orden de llegada.
3. **El regalo hereda el id.** `cf-<ficha titular>-<tarjeta>-r<intento>`. Dos teléfonos crean el mismo pedido de regalo. Como es un `order`, el Worker guarda uno solo por id (`id_in_use`, `sync.ts:238`).
3b. **El Worker no protege el canje todavía (revisión 199B).** No hay entidad `redemption` en `ENTITIES` (`sync.ts:28`), así que ningún `id_in_use` cuida el registro del canje. Opción elegida: ajustar el spec y dejar la entidad a la tarea 3.3, en vez de agregarla aquí. Por qué es la más segura y simple: agregarla pide migración, diccionario, protocolo y el orden de 134-B (app que tolera, Worker, app que escribe), con despliegue desde la PC; una entidad a medias sin pantalla que la escriba es más riesgo que ninguna. Nada escribe canjes hoy, así que no hay hueco en producción. Lo que sí garantiza este change: ids iguales en todos los teléfonos y `mergeRedemptions`.
3c. **Lo que la tarea 3.3 debe resolver.** (a) Entidad `redemption` con `baseRevision` y migración que solo agrega. (b) El motor reporta hoy el `id_in_use` como fallido (`engine.ts`, `applyPushResults`) y avisa «No se aplicó»; para un pedido-regalo `cf-…-r…` debe contarse como adoptado. (c) Un `create` sobre un id borrado devuelve `gone`: la app cancela el regalo (estado), nunca lo borra; rehacer usa otro intento y otro id.
4. **Deshacer solo la última tarjeta, con el estado del regalo conocido y antes de entregarlo.** Evita regalos entregados sin canje. `null` (no se sabe) da `regalo_desconocido`; `sin_pedido` es para cuando la app revisó tras sincronizar y el pedido no existe.
4b. **Un hueco no traba la tarjeta (revisión 199B).** «Solo la última» se revisa en cada teléfono: si uno deshace la 1 mientras otro sin red canjea la 2, al juntarse queda la 2 activa y la 1 deshecha. La tarjeta en mano es la más baja sin canje activo (la 1), se puede volver a canjear (`rehacer`, intento 2) y la 2 se puede deshacer como la última. Las flores cuadran porque se cuentan los canjes activos, no el número de tarjeta.
5. **Pedido cancelado después del canje.** No se quita un canje ya hecho; la tarjeta siguiente debe la flor (`owed`). La app cuenta y avisa, nunca regala ni cobra por su cuenta (regla de #135).
6. **Fecha de compra.** Fecha de la tienda (`localDate`, America/Mexico_City) de `createdAt`.
7. **`itemsCents` es el precio sin envío.** `convertOrder` (`app/src/order/repository.ts`) guarda `itemsCents = finalPriceCents` y `totalCents = finalPriceCents + shippingCents`, y exige una cotización `aceptada` con `finalPriceCents` numérico. El diccionario de `order` pide `itemsCents` entero y el Worker revisa `totalCents = itemsCents + shippingCents`. Por eso `finalPriceCents` nunca trae envío y en un pedido nunca es null (solo puede serlo en una cotización en `borrador` o `cancelada`, que no da pedido).

## Open for the sync change (fuera de este PR)

- Entidad `redemption` en el diccionario y `ALLOWED_KINDS` (`create`, `update`), protegida con `baseRevision` como `order`, para que deshacer y rehacer en dos teléfonos choquen en vez de pisarse. Y el motor tratando el `id_in_use` del pedido-regalo como adoptado (decisión 3c).
- Orden seguro de 134-B: app que tolera la entidad, Worker con migración que solo agrega, app que la escribe.
- Reglas de fecha del regalo (2 días, días no laborales, semanas de alta demanda de #135).

## Risks

- Si un teléfono escribe un canje con otro id, `mergeRedemptions` deja uno y reporta el otro para cancelar su regalo. Si ese regalo ya se entregó, la app no lo cancela: avisa (regla de #135); queda para la pantalla.
- Sin la entidad del Worker, dos registros de la misma tarjeta pueden convivir en el servidor hasta la 3.3. El dominio los cuenta como uno.
- Preguntas abiertas de #199 (vigencia, si cuenta al pagar o al entregar, si el envío cuenta) pueden cambiar `flowerVerdict`; están en una sola función.

## Rollback

Revertir el PR: el archivo nuevo no lo usa nadie todavía.
