## Context

Los guardados web del taller dependían de que el `ctx` del catálogo siguiera siendo el mismo. Cuando una sincronización terminaba a mitad de un guardado, `refresh` creaba un `ctx` nuevo y la comprobación de vigencia rechazaba la escritura o la pantalla quedaba ocupada. #547 ya había resuelto la carrera de Fechas con un guard local; falta generalizarlo al resto de las familias y dejar de reportar fallos después de encolar.

## Goals / Non-Goals

Todo guardado web sigue siendo válido mientras sigan activos el mismo `store`, `engine`, `author` y `dataScope`, la florista conserve su permiso y la fase no esté bloqueada ni pida frase. Cada familia pide su permiso de cuenta: cotizar y clientas no piden permiso extra; pedidos y pagos piden `pedidos`; catálogo, precios, reglas, fechas, compras y hoja piden `catalogo`. Las lecturas de Agenda, Fechas, Alertas y Compras no piden permiso de escritura. Una escritura ya encolada nunca se informa como fallo aunque cambie la vista o el `current`; la revisión de Apartar sobrevive a un `ctx` nuevo con la misma sesión, store y taller.

Fuera de alcance: cambiar el protocolo, el motor de sincronización, el modelo de datos, los permisos, las pantallas o el diseño visual; y corregir carreras ajenas a los guardados web enumerados en #574.

## Decisions

El guard estable `writeLive117` compara `store`, `engine`, `author` y `dataScope` del inicio contra la sesión actual, consulta el permiso vigente de la familia y rechaza antes de encolar cuando la fase es `bloqueada` o `frase`. No depende de `ctx`, `viewStale` ni `phase` de lista. `writeChange117` repite la comprobación dentro de `api.change` para que un permiso o fase retirados entre abrir la operación y entrar a escribir tampoco encolen, y entrega un `live()` estable a los stores.

`ConnectedQuote117` construye el guard desde la sesión y el permiso de cada familia; `reviewFactory117` y `guardQuote117` usan el mismo guard. `QuoteDesk117` conserva la revisión cuando `sameReviewScope117` confirma misma sesión, store, engine, autor y taller. `applyOrder117`, `reverseBook117`, los stores de cliente, inventario, fechas y hoja devuelven el resultado guardado cuando el chequeo posterior falla. `useBooking117` conserva el pedido o la reversa guardados y libera `busy`; `useOrders117` muestra el pedido actualizado aunque `current` cambie al encolar.

## Risks / Trade-offs

Un guard demasiado laxo permitiría guardar tras cerrar sesión, cambiar de cuenta o retirar un permiso; se cubre con pruebas negativas antes de encolar. Un guard demasiado estricto volvería a fallar cuando una sincronización cambia el `ctx`; las pruebas reproducen el refresh a mitad de cada familia. Evitar fallos posteriores a la cola no debe ocultar errores previos; solo se conserva el resultado cuando la escritura ya quedó encolada.

## Migration Plan

Sin migración de datos ni campos nuevos. Revertir el cambio de los guardados y sus pruebas conserva las escrituras ya encoladas en el store local y su sincronización; no hay nada que deshacer en el servidor.
