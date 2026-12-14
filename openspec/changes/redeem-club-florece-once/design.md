## Context

#199 está en Parking (depende de que MACA confirme la vigencia del Club). Orquestador pidió adelantar solo la regla de dominio del canje, sin pantalla, para cerrar el riesgo de «8 de 8 se canjea dos veces».

## Decisions

1. **Las flores no se guardan.** Se calculan de pedidos y pagos, como dice #199. Solo el canje se guarda.
2. **Un canje por grupo y tarjeta, con id fijo.** `cf-<ficha titular>-<tarjeta>`, donde la ficha titular es el id menor del grupo de fichas unidas (`cardHolder`). No hace falta saber qué ficha sobrevivió a la unión: todo teléfono que conoce el mismo grupo arma el mismo id, abra la ficha que abra. El canje lleva el número de tarjeta que vio la florista; nunca se mueve a «la siguiente». Esto vuelve idempotentes el doble toque y el reintento.
   - Un teléfono que aún no sabía de la unión escribe otro id. `mergeRedemptions` agrupa por grupo y tarjeta: queda uno y el otro sale en `merged` para cancelar su regalo.
   - Quién queda, sin reloj: primero el activo, luego el que tiene el regalo entregado, luego el que tiene el id propio del grupo, luego el id menor. Copias del mismo id: gana el intento mayor y, en el mismo intento, la copia deshecha. El resultado no depende del orden de llegada.
2b. **El regalo entregado manda al juntar (revisión 199C, m1 y m2).** El merge recibe los ids de los pedidos-regalo entregados (`deliveredGiftOrderIds(orders)`: estado `entregado` y no borrado; uno cancelado no cuenta) y prefiere ese canje. Así nunca cancela el regalo que la clienta ya se llevó, ni cuando entra al grupo una ficha con id menor y su duplicado nuevo trae el id propio del grupo (m2).
   - Si los dos canjes de la misma tarjeta tienen el regalo entregado, uno queda y el otro sale en `extra`: un regalo de más, que no se cancela. `clubCard` le cobra sus 8 flores (`extraGifts`), así que nunca vuelven a contar. Con 16 flores salen 2 regalos, no 3. La app lo muestra a la tienda y no recoge el regalo (regla de #135).
   - `clubCard` y `planRedemption` ya traen los pedidos, así que ven el mismo ganador. `planUndoRedemption` exige `orders` (199D m-b) para ver ese mismo ganador: sin ellos podría deshacer un canje que perdió ante un regalo entregado.
2c. **Separar fichas después de un canje (199C m3, no programado).** Hoy nada une ni separa fichas. Al separar, las flores que pagaron un canje del grupo vuelven a ser de cada ficha y cuentan otra vez: el canje queda en la ficha titular y la otra ficha conserva sus pedidos como si nunca se hubieran usado. Regla para cuando exista la unión (tarea 3.4):
   - Separar es una operación explícita, nunca un efecto de borrar la unión. Al separar se guarda, por ficha resultante, cuántas flores del grupo ya estaban gastadas en canjes activos y regalos de más (`extraGifts`), repartidas de la más vieja a la más nueva por `createdAt` de los pedidos que contaron. Ese ajuste se guarda porque las flores no se guardan (decisión 1); se resta en `clubCard` como `owed`.
   - Cada canje activo se queda en la ficha cuyo id es su `clientId` (la titular); su id no cambia ni se vuelve a escribir.
   - Si la app no puede guardar el ajuste, no deja separar fichas con canjes activos o regalos de más: la tienda lo resuelve a mano. Nunca se separa en silencio.
3. **El regalo hereda el id.** `cf-<ficha titular>-<tarjeta>-r<intento>`. Dos teléfonos crean el mismo pedido de regalo. Como es un `order`, el Worker guarda uno solo por id (`id_in_use`, `sync.ts:238`).
3b. **El Worker no protege el canje todavía (revisión 199B).** No hay entidad `redemption` en `ENTITIES` (`sync.ts:28`), así que ningún `id_in_use` cuida el registro del canje. Opción elegida: ajustar el spec y dejar la entidad a la tarea 3.3, en vez de agregarla aquí. Por qué es la más segura y simple: agregarla pide migración, diccionario, protocolo y el orden de 134-B (app que tolera, Worker, app que escribe), con despliegue desde la PC; una entidad a medias sin pantalla que la escriba es más riesgo que ninguna. Nada escribe canjes hoy, así que no hay hueco en producción. Lo que sí garantiza este change: ids iguales en todos los teléfonos y `mergeRedemptions`.
3c. **Lo que la tarea 3.3 debe resolver.** (a) Entidad `redemption` con `baseRevision` y migración que solo agrega. (b) El motor reporta hoy el `id_in_use` como fallido (`engine.ts`, `applyPushResults`) y avisa «No se aplicó»; para un pedido-regalo `cf-…-r…` debe contarse como adoptado. (c) Un `create` sobre un id borrado devuelve `gone`: la app cancela el regalo (estado), nunca lo borra; rehacer usa otro intento y otro id. (d) Deshacer y entregar a la vez (199D m-a): un teléfono deshace el canje con el regalo en `listo` mientras otro lo marca `entregado`. Al juntarse, la copia deshecha gana (mismo id y mismo intento) y sus 8 flores vuelven aunque el regalo se entregó: con 16 flores salen 3 regalos. El dominio no lo evita hoy, porque cada teléfono decidió con lo que sabía. La entidad con `baseRevision` debe hacer chocar el deshacer con la entrega (gana la entrega y el deshacer se rechaza), o `clubCard` debe cobrar las flores de un canje deshecho cuyo regalo aparece entregado y avisar a la tienda.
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

- Si un teléfono escribe un canje con otro id, `mergeRedemptions` deja uno y reporta el otro para cancelar su regalo. Si un regalo ya se entregó, ese canje gana; si los dos se entregaron, el perdedor sale en `extra` y sus flores quedan gastadas (2b). La app avisa a la tienda (regla de #135); queda para la pantalla.
- El dominio solo sabe que un regalo se entregó si la app le pasa el pedido-regalo. Un teléfono que aún no jaló ese pedido elige con la regla anterior. Al jalarlo, la cuenta de flores (`clubCard`) vuelve a salir bien porque el merge no se guarda, pero lo que la app ya hizo con la vista vieja no se deshace: si ya canceló un regalo, ese regalo queda cancelado. Por eso la app debe cancelar regalos solo después de sincronizar y con el estado del regalo conocido; queda para la tarea 3.3 (3c).
- Sin la entidad del Worker, dos registros de la misma tarjeta pueden convivir en el servidor hasta la 3.3. El dominio los cuenta como uno.
- Preguntas abiertas de #199 (vigencia, si cuenta al pagar o al entregar, si el envío cuenta) pueden cambiar `flowerVerdict`; están en una sola función.

## Rollback

Revertir el PR: el archivo nuevo no lo usa nadie todavía.
