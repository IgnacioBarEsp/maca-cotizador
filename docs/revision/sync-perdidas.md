# Pérdida de datos al sincronizar · pedidos y pagos

- Repo: IgnacioBarEsp/maca-cotizador, `main` en 715a1b0 (11 dic, 23:41 CDMX).
- Leído a fondo: `product/shared/src/protocol/engine.ts` y `product/server/src/sync.ts`. Para seguir cada rechazo hasta la pantalla leí también `store.ts`, `memory-store.ts`, `app/src/storage/sqlite-store.ts`, `indexeddb-store.ts` (purga), `ui/deviceNotices.ts`, `ui/DeviceScreen.tsx`, `ui/OrdersScreen.tsx`, `ui/OrderPayments.tsx`, `order/payments.ts`, `order/repository.ts`, `order/state.ts`, `order/storeSale.ts`, `quote/repository.ts`, `ui/QuoteShareScreen.tsx`, `shell/Root.tsx`, `shell/useSession.ts`, `ui/saveStatus.ts`, `server/src/index.ts`, `server/src/auth.ts` y `docs/residencia/08-architecture-decision.md`.
- Rama `sdd/issue-253-quote-flow` en 45d5a33: solo cambia `validateQuoteUpdate` y `quoteShareSnapshot` en `sync.ts`. Todavía no toca `engine.ts`, `deviceNotices.ts` ni la vista de pedidos, así que el arreglo del caso `quote_not_accepted` no se puede revisar aún.
- Rama con pruebas que fallan: `nube/sync-perdidas` (desde `main` 715a1b0). Sin PR, sin comentarios, sin despliegues, sin datos reales.
- Pruebas: en `main` pasan 116 de shared, 675 de la app y 155 del Worker. La rama agrega 9 pruebas, y las 9 fallan por el motivo esperado; `tsc --noEmit` pasa en shared, app y server.

## Resumen

El servidor nunca pierde nada que haya aceptado, y los errores de toda la petición (sin internet, 429, 5xx, contraseña, versión) conservan el outbox. La pérdida está en el teléfono, en cuatro sitios:

1. **B1.** Cualquier rechazo `invalid` de la creación de un pedido (hay más de 20 motivos, no solo `quote_not_accepted`) borra el pedido del teléfono, y su captura solo sobrevive dentro de la lista de fallidos, que ninguna pantalla muestra para esos motivos. Solo el motivo `gone` tiene pantalla de recuperación.
2. **M1.** Un cambio de pedido rechazado (entrega, cancelación, cambio de estado) se revierte al estado del servidor y el aviso dice solo «Pedido.», sin folio. El cambio solo queda en el aviso, y «Quitar aviso» lo borra.
3. **M2.** Un pago rechazado como `invalid` desaparece del pedido, no entra en «Pagos por revisar» y el aviso dice solo «Pago.», sin importe.
4. **M3.** Tras una restauración del servidor (`epoch_changed`), los pedidos y pagos confirmados después del punto restaurado pasan a «recuperados», y ninguna parte de la app lee esa lista.

## Cómo decide el teléfono (para leer la tabla)

- `engine.ts:432-437`: van a la lista de fallidos (visible, la retiene hasta que la florista la quita) todo `invalid`, el `gone` de un pago o de la creación de un pedido, y `missing_order_payment`. Lo demás (`conflict`, el resto de `gone`) sale del outbox; un `conflict` queda en la lista de conflictos.
- `engine.ts:449-450`: el registro del servidor que trae el resultado reemplaza la vista local, salvo que queden operaciones posteriores del mismo registro (`471-482`).
- `engine.ts:453-467`: se escribe un tombstone local para: una creación que el servidor no guardó (`conflict`/`gone` con otro id); la creación de pedido o el pago `invalid` sin registro; la cotización de mostrador (`counterQuote`) ante `invalid`/`conflict`/`gone`; y el anticipo (`initialPayment`) ante cualquier rechazo.
- `engine.ts:326-331`: tras un fallido, las operaciones siguientes del mismo registro se retienen hasta que se quita el aviso.
- Pantallas: Ajustes › «Tu cuenta y este teléfono» lista fallidos y conflictos (`DeviceScreen.tsx:69-104`). Pedidos muestra «Pedidos por revisar» solo para `gone` (`OrdersScreen.tsx:43-68`, `repository.ts:121-125`) y «Pagos por revisar» para el anticipo de un pedido rechazado (salvo `gone`), y para un pago `gone`, `unknown_order` o `id_in_use` (`payments.ts:130-175`). La barra dice «N avisos por revisar» (`saveStatus.ts:22`).

## Tabla de rechazos

Clase: B = Blocker, M = Major, m = Minor, Q = Question, OK = sin pérdida.

### Crear pedido (con o sin anticipo, y venta en tienda)

| Rechazo del servidor | Qué se borra en el teléfono | Qué ve la florista | ¿Lo recupera? | Clase |
|---|---|---|---|---|
| `quote_not_accepted` (`sync.ts:463`) | Pedido y anticipo con tombstone (`engine.ts:457-459`, `464-467`); en venta en tienda, también la cotización (`460-463`). La captura solo queda en el fallido. | Desaparece de la agenda. Ajustes: «Pedido. Abre lo que estabas editando, revisa tus cambios y vuelve a guardar.» (no hay qué abrir). Con anticipo: «Pagos por revisar» con importe. Sin anticipo: nada en Pedidos. La cotización queda bloqueada para convertirse otra vez (`repository.ts:136`, `QuoteShareScreen.tsx:274`). | Anticipo sí, anotándolo en otro pedido ya existente. Fecha, entrega, domicilio, quien recibe y tarjeta no: no hay vista. «Ya lo revisé por separado» o «Quitar aviso» borran la captura. | **B1** |
| Los demás `invalid` de crear pedido: `unknown_quote` (`462`), `missing_quote` (`401`), `origin_not_enabled` (`400`), `bad_state_transition` (`402`, `432`), `advance_reason_required` (`414`), `bad_initial_payment` (`412`), problemas del anticipo (`411`), `bad_fields:createdAt:futuro` (`406`), `bad_fields:createdBy:autor` (`222`), `quote_snapshot:*` (`467`), `bad_quote_origin` (`430`, `439`, `464`), `stale_quote_revision` (`436`), `anonymized` (`434`), validación de la venta en tienda (`446`), `bad_folio` (`220`, `470`), `folio_exhausted` (`483`) y los de `validate()` (`498-518`: `device_mismatch`, `bad_fields`, `server_only_field`, `bad_conversion`…) | Igual que la fila anterior. | Igual: aviso genérico y sin folio. | Igual. | **B1** |
| `payment_id_in_use` (`sync.ts:158`) | Pedido con tombstone; el pago local toma el del servidor. | «Pagos por revisar: Pago ya anotado». | El pago sí; el pedido no. | m |
| `gone`: cotización borrada sin ganador (`425`) o mismo id ya borrado (`218`) | Pedido y anticipo con tombstone. | «Pedidos por revisar» con la captura completa, «Recuperar en una cotización» y «Descartar captura». El anticipo sale solo como texto. | Sí, a mano: la recuperación crea un borrador de cotización sin la entrega (`Root.tsx:215-226`) y el anticipo no entra en «Pagos por revisar» (`payments.ts:133`). | m |
| `conflict` `order_exists` (`423`): otro teléfono ya convirtió la cotización | Pedido perdedor y anticipo con tombstone (`engine.ts:453-456`, `464-467`). Su captura queda en el conflicto. | «Pedido. Se guardó la versión que llegó primero…» y el anticipo en «Pagos por revisar». Al abrir el pedido se abre el ganador (`Root.tsx:234`). | Anticipo sí (anotarlo en el ganador). Lo que el perdedor capturó distinto (entrega, quien recibe) no se ve. | m / Q |
| `missing_order_payment` (`engine.ts:428-433`) | Pedido aplicado, pero el anticipo con tombstone hasta el pull; las operaciones siguientes del pedido quedan retenidas. | «Pagos por revisar». | Sí: el pull trae el pago y lo marca «Pago ya anotado». | m |
| `duplicate` (`sync.ts:145-149`) | Nada. | Nada. | — | OK |

### Cambiar pedido (estado, entrega, cancelación, reprogramar)

| Rechazo | Qué se borra | Qué ve | ¿Recupera? | Clase |
|---|---|---|---|---|
| `invalid` con registro: `immutable_field:*` (`279`, `590`), `anonymized` (`281`), validación (`290`), `bad_state_transition` (`600`), `advance_reason_required` (`608`), `bad_fields:stateHistory:auditoria` (`595`, `601`), `bad_fields:deliveredAt:futuro` (`571`), `missing_revision` (`271`) | La vista local vuelve a la del servidor (`engine.ts:449`). El cambio solo queda en el fallido; las operaciones siguientes se retienen. | Ajustes: «Pedido. Abre lo que estabas editando…», sin folio ni qué cambió (`deviceNotices.ts:16`: busca `name` y los pedidos no tienen). | No: «Quitar aviso» borra el cambio sin mostrarlo. Hay que recordar quién recibió, la hora o el motivo. | **M1** |
| `conflict` `stale_revision` (`275`) | La vista local toma el servidor; el cambio solo queda en el conflicto. | «Pedido. Se guardó la versión que llegó primero…», sin folio. | No («Entendido» lo borra). La regla es por diseño. | m |
| `gone` (`262`): la socia borró el pedido | Tombstone local; sale del outbox. | Nada: `report.gone` no llega a ninguna pantalla. | No. Por diseño (borrado gana). | Q |
| `unknown_record` (`261`) | Nada hasta quitar el aviso; luego tombstone (`engine.ts:302`). | Aviso genérico. | — | m |
| Operaciones retenidas tras un fallido (`engine.ts:329-331`) | Siguen en el outbox; al quitar el aviso suben con revisión vieja y suelen volver como `conflict` o `unknown_record`. | Un segundo y un tercer aviso «Pedido.». En venta en tienda pasa siempre: `continueStoreSale` encola los cambios a listo y entregado. | — | m |

### Anotar o anular pago

| Rechazo | Qué se borra | Qué ve | ¿Recupera? | Clase |
|---|---|---|---|---|
| `invalid` sin registro: `bad_fields:effectiveDate:futuro` (`555`), `bad_fields:createdAt:futuro` (`552`), `bad_fields:createdBy:autor` (`554`), `bad_payment` (`339`), `unknown_payment` (`347`), `reversal_mismatch` (`350`) y los de `validate()` | Pago o anulación con tombstone (`engine.ts:457-459`): sale del pedido y del saldo. | Ajustes: «Pago. Abre lo que estabas editando, revisa tus cambios y vuelve a guardar.», sin importe ni pedido (`effectiveDate` no tiene etiqueta, así que cae en el texto genérico). No entra en «Pagos por revisar» (`payments.ts:147`). | No: el importe no se muestra y «Quitar aviso» lo borra. Si era una anulación, el pago original sigue sumando y el saldo queda inflado. | **M2** |
| `unknown_order` (`341`) | Tombstone. | «Pagos por revisar» con importe y fecha, y selector de pedido. | Sí. | OK |
| `gone`: pedido borrado (`343`) o id borrado (`335`) | Tombstone. | «Pagos por revisar». | Sí (el selector oculta los cancelados, `OrderPayments.tsx:283`). | OK |
| `id_in_use` (`335`) | El pago local toma el del servidor. | «Pago ya anotado». | Sí. | OK |
| `conflict` `already_reversed` (`353`) | La anulación duplicada con tombstone. | «Pago. Se guardó la versión que llegó primero…». | No hace falta: la socia ya anuló. | m (texto) |

### Errores de toda la petición

| Error | Qué se borra | Qué ve | ¿Recupera? | Clase |
|---|---|---|---|---|
| `device_revoked`, incluido quitar la cuenta de la allowlist (`auth.ts:159`, `engine.ts:494-495`, `507-513`) | Todo el almacén, outbox incluido: pedidos y pagos sin subir. | «Este teléfono se desconectó de tu cuenta y se borró lo guardado en él.» (`useSession.ts:355`). | No. | Q |
| `epoch_changed` (`index.ts:51`, `engine.ts:496-499`, `521-557`) | Lo confirmado después del punto restaurado pasa a «recuperados» (`META.recovered`) y sus operaciones salen del outbox. Los pedidos nuevos que dependían de una cotización perdida suben y caen en `unknown_quote` (B1). | Nada: ninguna parte de `app/src` lee `META.recovered`. | No desde la app (los datos siguen en el teléfono). | **M3** |
| `unauthenticated`, `device_expired` | Nada; outbox intacto. | «Escribe otra vez tu contraseña…». | — | OK |
| `protocol_unsupported` (426) | Nada. | «Actualiza la app…». | — | OK |
| 429, 5xx de contención (`sync.ts:180`), respuesta vacía o más larga que el lote (`engine.ts:344`) | Nada; se reintenta. | «N por enviar al tener internet». | — | OK |
| 400 o 413 permanentes para un lote (`index.ts:54`, `http.ts:52`) | Nada, pero `engine.ts:340` sale antes del pull: ese lote bloquea la subida y la bajada para siempre. | «N por enviar al tener internet». | — | m / Q (hoy es teórico) |

## Hallazgos

### B1. Una creación de pedido rechazada como `invalid` borra el pedido y no hay dónde verlo
- Dónde: `engine.ts:457-467` (tombstone del pedido, anticipo y cotización de mostrador), `repository.ts:121-125` (la captura solo se muestra para `gone`), `deviceNotices.ts:16` y `45` (aviso sin folio), `payments.ts:133` (el anticipo sí va a revisión, salvo con `gone`).
- No es solo P-06. Disparadores realistas además del choque de «No la mandé»:
  - La aceptación de la cotización es una operación aparte (`quote/repository.ts:621-634`) y la creación del pedido no espera por ella, porque la retención es por registro y el pedido tiene otra clave (`engine.ts:329-331`). Si la aceptación vuelve como `conflict` (la socia cambió el estado) o `invalid`, el pedido del mismo lote cae en `quote_not_accepted`.
  - Reloj del teléfono adelantado: `effectiveDate` del anticipo no tiene margen (`sync.ts:555`), y la venta en tienda la toma de la fecha local (`storeSale.ts`, `defaultDelivery`). Un teléfono 5 minutos adelantado que cobra a las 23:58 pierde la venta completa. `createdAt` sí tiene 6 h de margen (`sync.ts:651`).
  - Tras una restauración, pedidos nuevos sobre cotizaciones perdidas (M3).
- Efecto: el pedido sale de la agenda al instante. Sin anticipo, Pedidos no muestra nada; el único rastro es un aviso en Ajustes que dice «Pedido.» y pide abrir algo que ya no existe. Con anticipo, el importe se puede anotar, pero solo en un pedido existente, y el pedido no existe. Mientras siga el aviso, la cotización no se puede volver a convertir.
- Arreglo sugerido:
  1. Tratar todo rechazo de crear pedido (`invalid` y `conflict`) como captura recuperable, igual que `gone`: ampliar `rejectedOrderCapture` y dar a «Pedidos por revisar» un texto por motivo (hoy dice siempre «Se borró la cotización»).
  2. En la recuperación, conservar la entrega y llevar el anticipo a «Pagos por revisar» también con `gone`.
  3. En el motor, retener la creación de un pedido mientras su `quoteId` tenga una operación pendiente o fallida (añadir la clave de la cotización al conjunto `held` para `order create`).
  4. No poner tombstone a la cotización de mostrador cuando el servidor sí la tiene (`counter.baseRevision > 0`). Hoy el borrador desaparece de este teléfono aunque siga en la cuenta, hasta que alguien lo vuelva a cambiar.
- Prueba sugerida en `shared/test/engine.test.ts`: lote [aceptar cotización → `conflict`, crear pedido con anticipo]; exigir que la captura y el anticipo sigan a la vista.

### M1. Un cambio de pedido rechazado se pierde y el aviso no dice cuál
- Dónde: `engine.ts:449` (la vista vuelve al servidor), `deviceNotices.ts:16` (busca `name`; los pedidos y pagos no tienen, así que dice «Pedido.» o «Pago.»), `DeviceScreen.tsx:80-81` («Quitar aviso» sin confirmar).
- Ejemplo: la florista marca «Entregado» con quien recibió y la hora; el servidor lo rechaza (`advance_reason_required` porque el pago de ese lote falló antes, o `deliveredAt` futuro por el reloj). El pedido vuelve a «Listo» y el aviso no dice cuál pedido ni qué se perdió.
- Arreglo: en `subject()`, usar folio y descripción del pedido (del `record` o de la vista local) y, para pagos, importe y fecha; mostrar en el aviso el cambio rechazado (estado destino, entrega, motivo de cancelación) y pedir confirmación antes de quitarlo.

### M2. Un pago rechazado como `invalid` sale del saldo y no entra a revisión
- Dónde: `engine.ts:457-459`, `payments.ts:147` (solo `gone`, `unknown_order` e `id_in_use`), `deviceNotices.ts:35-62`.
- Arreglo: incluir en `paymentReviews` todo pago fallido con su motivo; para una anulación, mostrar «La anulación no se guardó; el pago original sigue sumando». Dar a `effectiveDate` el mismo margen que `createdAt`, o comparar con la fecha local del teléfono dentro del margen.

### M3. «Recuperados» no tiene pantalla
- Dónde: `engine.ts:521-557` escribe `META.recovered`; en `app/src` nadie lo lee (busqué `META.recovered` y la clave `'recovered'`). `08-architecture-decision.md:183` promete guardarlos «para volver a capturarlos a mano».
- Efecto: tras restaurar el servidor, los pedidos y pagos recientes desaparecen sin aviso. Además, una purga por tombstone los borra de esa lista (`engine.ts:228-230`, `369-375`).
- Arreglo: una sección en Pedidos (o en Ajustes) con los recuperados de pedidos y pagos y una acción para recapturarlos, o como mínimo un aviso con el conteo. Hay que probarlo en el ensayo de restauración.

### Minor
- m5 (de la revisión de P-07). Borrar una clienta (`engine.remove`, `engine.ts:220`) no mira las cotizaciones ni pedidos que dependen de ella, y el Worker acepta una cotización con un `clientId` borrado. Ojo: las pruebas actuales del Worker crean cotizaciones con `clientId: 'cliente-ficticio'` sin ficha, así que validar `clientId` en el servidor obliga a ajustarlas.
- m1. La recuperación de un `gone` deja fuera la entrega y el anticipo (`Root.tsx:215-226`, `payments.ts:133`); si la florista descarta antes de recapturar, el importe se pierde.
- m2. Venta en tienda rechazada: los cambios encolados a listo y entregado quedan retenidos y producen dos o tres avisos más al quitar el primero.
- m3. El perdedor de `order_exists` pierde lo que capturó distinto del ganador sin verlo.
- m4. Un lote con 400 o 413 permanente bloquea también el pull (`engine.ts:340`). Hoy es teórico: el lote es de 20 y cada campo pesa menos de 16 KB.

### Questions
- Q1. Quitar una cuenta de la allowlist da `device_revoked` y borra el outbox de todos sus teléfonos (`auth.ts:159`). ¿Es intencional, o debería distinguirse de una revocación y avisar cuántos cambios se perderán?
- Q2. Un cambio a un pedido que la socia borró se descarta sin aviso (`gone` en `sync.ts:262`). ¿Basta con que el pedido desaparezca?
- Q3. En `order_exists`, ¿pueden dos socias capturar entregas distintas para la misma cotización, o siempre es la misma clienta y entrega?

## Lo que revisé y está bien
- Idempotencia: el reintento tras una respuesta perdida vuelve como `duplicate` con el anticipo en `related` (`sync.ts:145-149`), y el motor no lo marca como faltante.
- Los errores de toda la petición conservan el outbox, salvo `device_revoked`.
- Un pull no pisa registros con operaciones pendientes (`engine.ts:360-361`).
- La purga D-019 conserva los fallidos y conflictos que trae el mismo resultado de push (`sqlite-store.ts:252-253`, igual en memoria e IndexedDB).
- Un pago a un pedido inexistente o borrado sí llega a «Pagos por revisar» con selector, y el doble registro se evita con `reconcilePaymentWrite` dentro del mismo candado del motor.

## Pruebas que fallan (rama `nube/sync-perdidas`)
| Prueba | Archivo | Hallazgo | Falla porque |
|---|---|---|---|
| El alta del pedido espera la aceptación pendiente de su cotización | `product/shared/test/sync-perdidas.test.ts` | B1 (causa) | aceptación y alta salen en el mismo lote |
| Venta en tienda rechazada no borra el borrador del servidor | `product/shared/test/sync-perdidas.test.ts` | B1 | el motor entierra la cotización q2 |
| No se borra una clienta con cotizaciones | `product/shared/test/sync-perdidas.test.ts` | m5 | `remove('client')` no revisa dependientes |
| Pedido `invalid` (`quote_not_accepted`) entra a «Pedidos por revisar» | `product/app/src/sync/sync-perdidas.test.ts` | B1 | `rejectedOrderCapture` solo acepta `gone` |
| Anticipo de un pedido `gone` entra a «Pagos por revisar» | `product/app/src/sync/sync-perdidas.test.ts` | m1 | `paymentReviews` lo excluye |
| Aviso de cambio de pedido rechazado incluye el folio | `product/app/src/sync/sync-perdidas.test.ts` | M1 | el aviso dice solo «Pedido.» |
| Pago `invalid` entra a «Pagos por revisar» | `product/app/src/sync/sync-perdidas.test.ts` | M2 | solo se revisan gone, unknown_order e id_in_use |
| Alguna pantalla lee `META.recovered` | `product/app/src/sync/sync-perdidas.test.ts` | M3 | ningún archivo de la app la lee |
| El Worker no acepta cotización de clienta borrada | `product/server/test/sync-perdidas.test.ts` | m5 | responde `applied` |

Las pruebas describen el resultado esperado, no una implementación: quien arregle puede ajustar el detalle (por ejemplo, retener el alta o reintentarla) mientras no se pierdan pedido ni anticipo.

## Arreglos (rama `nube/sync-perdidas-arreglo`, 11 dic)

Parte de `main` en 1bd5eb6 (no del 715a1b0 original), porque `main` ya había cambiado el motor, los avisos y los pagos. Un commit por pérdida. Sin PR, sin fusionar, sin tocar QA ni producción.

| Hallazgo | Estado | Qué cambió |
|---|---|---|
| B1 pedido `invalid` borrado | Ya resuelto en `main` (P-07) | `isRejectedOrder` guarda la captura con su anticipo en «Pedidos por revisar». Mi idea de retener el alta tras la aceptación era errónea: el servidor aplica el lote en orden, y `quote.test.ts` exige a propósito que el pedido se rechace. Quité ese arreglo y la prueba ahora revisa la captura. |
| B1 venta en tienda sobre borrador | Descartado | `createOrder` nunca arma una venta en tienda sobre una cotización existente; no se puede dar. Se quitó la prueba. |
| M1 aviso sin folio | Arreglado (af04a4b) | El aviso dice «Pedido D1-0007.». |
| M2 pago `invalid` | Arreglado (460a180) | Todo pago rechazado entra a «Pagos por revisar» y su aviso dice que no se sumó. |
| M3 recuperados | Arreglado (2b8fcba) | Ajustes › Tu cuenta y este teléfono muestra «Por volver a capturar» con folio, descripción y entrega de cada pedido, e importe y fecha de cada pago. Solo lectura. |
| m1 anticipo de `gone` | Ya resuelto en `main` | `paymentReviews` lo incluye con `rejectedOrder`. |
| m5 clienta borrada | Arreglado (807e067) | El motor no borra una clienta usada; el Worker rechaza una cotización con clienta borrada (`bad_fields:clientId:borrada`). |

Decisiones tomadas por seguridad de datos:
- «Por volver a capturar» tiene botón «Ya lo capturé» (decidido por Claude, Ignacio puede corregirlo): solo oculta la línea (`META.recoveredHidden`); el registro se queda en `META.recovered` y nada se borra. Si otra restauración vuelve a perder ese registro, la línea vuelve a salir.
- El Worker solo rechaza clientas borradas, no clientas que nunca vio: las pruebas y teléfonos anteriores mandan cotizaciones con clientas que solo existen en el teléfono.
- La revisión de clienta cuesta una lectura: «cotización: enviar» pasa de 8 a 9 sentencias (reserva 12). La lectura y la escritura no van en la misma transacción: un borrado justo al mismo tiempo todavía puede colarse.

Pruebas en la rama: shared 128, app 821 y Worker 165 pasan; `tsc --noEmit` limpio en las tres.

Choque con el PR borrador #282 (`nube/268-retencion-hora-servidor`, último commit 52586b0): los dos cambian `server/src/sync.ts`. #282 toca `planOperation` (alta y edición de cotización y pedido), `prepareOrder`, `paymentProblem` y la consulta de `readRow`; esta rama agrega `deletedClientProblem` (usa `readRow`) y lo llama al crear o editar cotización en `planOperation`. Hoy `git merge-tree` los fusiona sin conflicto de texto. Quien fusione segundo debe correr las pruebas del Worker: `budget.test.ts` («cotización: enviar» pasa de 8 a 9 aquí) y `quote.test.ts` son las que pueden moverse.

## Lo que no pude revisar
- No corrí el simulador ni probé en teléfono.
- `http-transport.ts`: no verifiqué uno por uno qué códigos convierte en `NetworkError`.
- El arreglo de la rama 253 para `quote_not_accepted`: en 45d5a33 todavía no toca el motor ni las pantallas.
- Cotizaciones, clientas y precios solo en lo que tocan pedidos y pagos.
