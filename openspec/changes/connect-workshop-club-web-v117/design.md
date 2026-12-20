## Context

#199 ya resolvió el dominio: qué pedido suma una flor, la tarjeta en mano de un grupo de fichas unidas, el canje idempotente por tarjeta, el deshacer de la última tarjeta y la unión de registros de dos teléfonos. Lo que falta es guardar el canje donde los dos teléfonos lo vean, crear el pedido de regalo y llevar la pantalla «Arreglo sorpresa» de v1.17 a la web. La variante visual es la del HTML v1.17 aprobado por Ignacio, como en los demás bloques web; se registra en la galería antes de programar.

## Goals / Non-Goals

Una florista ve en la ficha web cuántos sellos lleva la clienta y, con 8 de 8, canjea el jardín por un arreglo sorpresa para recoger en un día válido. Puede deshacer el canje mientras el regalo no se entregue. Dos teléfonos que canjean o deshacen a la vez dejan un solo canje y un solo regalo.

Fuera de alcance: cambiar `flowerVerdict` o las fechas del Club, separar fichas unidas después de un canje (tarea 3.4 de `redeem-club-florece-once`), enviar el regalo a domicilio, avisar a la clienta y la tarjeta física.

## Decisions

### 1. Reutilizar el dominio

La pantalla web usa `clubCard`, `planRedemption`, `planUndoRedemption`, `mergeRedemptions` y `resolveRedemptionRace` de `club-florece.ts`, y el modelo de vista de `clubFlorece.ts` (`clubView`, `clubMotive`). Ese modelo vive en `shared/src/domain/club-florece-card.ts` y la app lo reexporta desde `clubFlorece.ts`: así las pruebas del Worker lo importan sin el tsconfig de Expo, que la CI del servidor no instala. No se escribe otra cuenta de flores. La web dice «sellos» como el HTML v1.17 («Canje · 8 sellos»), aprobado por el orquestador el 18 de diciembre; la app nativa conserva «d'tallitos». La diferencia de palabra está anotada en `descartadas.md`.

### 2. Entidad `redemption`

Nueva entidad sincronizada con id fijo `cf-<ficha titular>-<tarjeta>` y los campos de `ClubRedemption`: `clientId` (titular del grupo), `cardNumber`, `attempt`, `giftOrderId`, `redeemedAt`, `redeemedBy` y `undoneAt`, más `createdBy` y `createdAt`. Es protegida como `order`: todo `update` lleva `baseRevision`. Se escribe con el mismo permiso que un pedido; una sesión revocada o sin membresía no escribe nada. Llega con el orden seguro de 134-B: la app que tolera la entidad, el Worker con una migración que solo agrega y la app que la escribe.

### 3. Canjear en una sola escritura

El canje es un `create` de `order` (el regalo) que lleva el canje adjunto, como hoy un pedido lleva `counterQuote` o `initialPayment`. En la misma transacción el servidor:

| Comprueba | Si falla |
| --- | --- |
| Los ids: canje `cf-<titular>-<tarjeta>`, regalo `…-r<intento>`, titular = id menor del grupo de fichas unidas (`client_alias`, lo que escribe `accept_merge`) que guarda el servidor | `bad_fields:id:titular` (id o ficha de otro grupo) y `bad_redemption` (intento o regalo) |
| El jardín, con `clubCard` sobre sus propios pedidos, pagos y canjes del grupo: la tarjeta en mano es la que vio la florista y está completa, dentro de las fechas del Club | `jardin_incompleto`, `tarjeta_equivocada`, `fuera_de_fechas` |
| Que no exista un canje activo de esa tarjeta | `id_in_use` con el canje guardado |
| Que el canje llegue con su regalo: un `create` de `redemption` sin pedido no se guarda | `bad_gift` |
| Que el regalo valga cero: `itemsCents`, `shippingCents` y `totalCents` en 0, `modality` `recoleccion` | `bad_gift` |
| Que el día para recoger cumpla la regla 5 | `bad_pickup_date` |

Si un teléfono recibe `id_in_use`, adopta el canje guardado con `resolveRedemptionRace` y descarta su regalo local, que nunca llegó al servidor porque viajaba en la misma escritura. La pantalla muestra entonces «Ya no hay un jardín completo disponible.». Rehacer una tarjeta deshecha es un `update` del canje con `baseRevision`, intento siguiente y regalo nuevo, en la misma escritura.

El pedido de regalo: `origin` `propio`, la ficha titular, una línea «Arreglo sorpresa · Club Florece» a $0, `state` `confirmado` (no hay anticipo que pedir), `modality` `recoleccion`, la fecha elegida y el folio del dispositivo como cualquier pedido. `flowerVerdict` ya lo reconoce por su id y no suma flor. Agenda lo muestra como un pedido más.

### 4. Deshacer antes de entregar

Deshacer es un `update` del canje (`undoneAt`, `baseRevision`) con la cancelación del regalo adjunta (`baseRevision` del pedido), en la misma transacción. El servidor rechaza si el regalo está `entregado` (`regalo_entregado`), si hay una tarjeta posterior activa (`no_es_la_ultima`) o si alguna revisión cambió (conflicto). Como entregar un pedido `cancelado` ya es imposible, entregar y deshacer a la vez desde dos teléfonos deja siempre uno de los dos: el que llega primero. Esto cierra la carrera deshacer/entregar de 199D m-a. Cancelar o borrar el regalo desde Pedidos deshace su canje en la misma escritura y con las mismas reglas (`no_es_la_ultima`, conflicto); borrar un regalo ya entregado no devuelve los sellos. Así la tarjeta se puede volver a canjear con un `update` y nunca queda en `id_in_use`. La respuesta de cada escritura trae el canje o el regalo que cambió, para que el teléfono tenga su revisión sin esperar a la siguiente lectura. Con escrituras pendientes de enviar la app no ofrece deshacer (`regalo_desconocido`), y el servidor decide de todos modos.

### 5. Elegir el día para recoger

La regla es la de `giftDate()` del HTML v1.17. El primer día disponible es el primer día, al menos dos días de calendario después de hoy en la hora del taller, que sea de lunes a sábado, no sea descanso ni día sin envío del taller (#547) y no sea día de alta demanda de una fecha fuerte de #547. Mientras #547 no exista, los días de alta demanda son la semana de siete días que termina en cada una de las tres fechas de #199: San Valentín, Día de las Flores Amarillas y Día de las Madres. Los días bloqueados se ven en el calendario y no se pueden elegir; los avisos de alta demanda solo informan por qué, con el nombre de la fecha. El día puede caer después del cierre del Club: lo que cuenta es la fecha del canje.

El servidor repite la anticipación, el domingo, los descansos, los días sin envío y los días de alta demanda que guarda el taller; un teléfono con reloj o ajustes viejos no cuela un día prohibido.

### 6. El texto del canje y la meta del teléfono

El HTML v1.17 dice «El regalo se guarda en este teléfono». Con la entidad deja de ser cierto, y la casa no muestra un texto falso, así que la web dice «Al confirmar, inicia un jardín nuevo. El regalo queda guardado en el taller y puedes deshacer el canje antes de entregarlo.» Lo aprobó el orquestador el 18 de diciembre y la diferencia está anotada en `descartadas.md`. La hoja nativa deja de mostrar «El canje se guarda solo en este teléfono» cuando el teléfono ya subió su meta.

Al primer arranque con la entidad, la app sube cada canje activo de la meta con su regalo a $0 para recoger el primer día disponible a las 12:00, como un canje nuevo: el servidor nunca guarda un canje sin su regalo (regla 3). Un canje deshecho no gastó sellos y no se sube. Un `id_in_use` se adopta igual que en la regla 3, y una tarjeta que el servidor ya conoce no se vuelve a subir. La meta se borra solo cuando el servidor confirmó todos los activos.

### 7. Lugar en el flujo

La pantalla se abre desde el renglón «Club Florece» de la ficha web, que muestra el avance como la ficha nativa («3 de 8»). «Abrir la ficha» vuelve a esa ficha. El flujo F-10 Clientas se actualiza en `10-flujos.md` y `registry.ts`, y el canje sigue declarado como acción de dinero con «Deshacer».

## Risks / Trade-offs

Regalar dos veces: id fijo por tarjeta, conteo en el servidor y canje y regalo en una sola transacción; pruebas de dos sesiones sin red. Deshacer un regalo entregado: comprobación en la misma transacción que cancela; prueba de entregar y deshacer a la vez. Un teléfono desactualizado: el servidor cuenta el jardín con sus datos. Perder canjes de la meta: la meta se borra solo tras la confirmación. Una versión anterior de la app ignora la entidad y sigue escribiendo la meta: se publica primero la app que la tolera, y el servidor acepta la subida tardía de esa meta. Elegir una semana prohibida: regla en la app y en el servidor. Sin #547 las fechas fuertes son fijas; queda como dependencia.

## Migration Plan

Migración de D1 que solo agrega la entidad `redemption`; ningún registro existente cambia. Reversión: ocultar el renglón y la pantalla web y dejar de escribir la entidad. Los canjes y regalos guardados se conservan y la hoja nativa los sigue leyendo.

## Decisiones resueltas

El orquestador resolvió el 18 de diciembre las tres preguntas de la propuesta: el texto dice «en el taller» (regla 6), la web dice «sellos» (regla 1) y los días de alta demanda y los días sin envío bloquean la fecha del regalo como `giftDate()` de v1.17, con el servidor repitiendo la regla (regla 5). No quedan preguntas abiertas.

## Vuelta 3 (re-revisión v2, 18 de diciembre de 2026)

### 8. El grupo de fichas unidas llega también a la app (M1)

El Worker acepta cualquier id del grupo como titular del canje y normaliza el titular, el canje y el pedido de regalo al id canónico del grupo (el menor) antes de validar, de modo que una operación armada desde la ficha absorbida se guarda con los ids del titular. La app arma `clientIds` con `resolveClubClientIds`: lee los enlaces `mergedInto` de fichas sincronizadas si existen y, como `accept_merge` borra la ficha absorbida y los alias viven solo en el servidor, pide `GET /api/v1/club/group?clientId=…` (transporte `clubClientIds` del engine) y cachea el último grupo conocido para usarlo sin red. `loadClub117`, `useClubFlorece`, `redeemClub117` y `undoClub117` usan ese grupo.

### 9. La meta vieja se sube como canje histórico (M2)

Cada canje activo de `clubFloreceRedemptions` sube una sola vez con `historical: true` y su pedido de regalo a $0 ya entregado (`state: entregado`, `deliveredAt = redeemedAt`, conserva `pickup117` si existe) en la misma escritura. El Worker acepta el histórico sin validar `fuera_de_fechas` ni el día u hora de recolección, pero sigue validando titular, grupo, sellos, `id_in_use` y la forma del regalo; `historical` se guarda en la entidad `redemption` y en `toRedemption`. Un canje histórico nunca aparece en «Por recoger» ni en la agenda futura, y cancelar o borrar su regalo se rechaza con `regalo_historico` para no devolver sellos. Si el servidor rechaza la subida de una meta vieja, la app borra `clubFloreceRedemptions`, deja de contar esos sellos y muestra una sola vez «Un canje anterior de esta tarjeta no se pudo pasar. Revisa los sellos.».

### 10. Cancelar el regalo de una tarjeta anterior y campos del regalo (m-a, m-b)

Cancelar el regalo de una tarjeta anterior cuando ya hay otra activa ya no devuelve `no_es_la_ultima`: el regalo se cancela, el canje y la tarjeta nueva se conservan, y la app avisa «El canje se conserva porque ya hay una tarjeta nueva.» (`combineRedemptions` da prioridad a la entidad `redemption` sobre un pedido cancelado para no deshacer el conteo). En el servidor un pedido de regalo no puede cambiar de modalidad (`recoleccion`) ni de `shippingCents` (`0`); la fecha de recolección sí se puede mover. En Pedidos la modalidad y el envío de un regalo se muestran en solo lectura.

## Re-revisión v3 (18 de diciembre de 2026): 0 Blocker, 1 Major y 3 Minor, corregidos

### 11. Un canje histórico solo es la subida de la meta vieja (Major)

`historical` ya no salta reglas por sí solo. `checkRedemptionCreate` (shared) llama a `historicalProblem117` y el Worker le pasa su reloj (`now`); un canje marcado histórico se acepta solo si se cumple todo esto: (a) `redeemedAt` no es posterior al reloj del servidor; (b) el día de la tienda de `redeemedAt` cae dentro de `CLUB_FLORECE_WINDOW`; (c) `redeemedAt` es anterior a `CLUB_HISTORICAL_CUTOFF_117 = '2026-12-19T06:00:00.000Z'`, la salida de #566, porque la meta vieja solo la escriben teléfonos de antes; (d) el regalo se entregó al canjear (`deliveredAt = redeemedAt`); (e) es el primer canje de la tarjeta, nunca un rehacer. Titular, grupo, sellos e `id_in_use` se validan como en cualquier canje y antes que esto, así que un segundo teléfono que sube la misma meta adopta el canje guardado. Si algo falla, la respuesta es `historico_invalido` y no se guarda ni el canje ni su regalo; la app borra esa meta con su aviso de una sola vez. Un regalo con `deliveredAt` más de 6 h en el futuro sigue cayendo antes en `bad_fields:deliveredAt:futuro`. Además, deshacer ya no puede marcar `historical` (`bad_redemption`), porque un rehacer heredaría la marca. En la app solo `uploadClubMeta` marca `historical`; `planRedemption` y `redeemClubCard` nunca lo escriben.

### 12. El teléfono se queda con los ids que guardó el servidor (m-c)

Cuando el Worker normaliza un canje al titular canónico del grupo y responde `applied` (o `duplicate`) con otro id, el engine pone lápida al pedido de regalo y al canje locales con el id viejo y guarda los del servidor, así el teléfono no queda con dos regalos y dos canjes de la misma tarjeta.

### 13. Prueba con la op real de la app y huecos de migraciones (m-d, m2)

Una prueba del Worker arma el canje con las mismas funciones que `useClubFlorece` (`loadClubRedemptions`, `resolveClubClientIds`, `clubView`, `firstGiftDay` y `redeemClubCard`) sobre el almacén del teléfono ya sincronizado y lo manda al Worker de prueba de `club-sync`. El hueco 0006/0007/0009 en la numeración de migraciones queda aceptado sin cambio (m2).
