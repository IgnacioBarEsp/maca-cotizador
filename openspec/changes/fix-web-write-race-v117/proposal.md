## TLDR

Generalizar el guard estable de `datesWrite117` como `writeLive117` y usarlo en todos los guardados web del taller, en Apartar y en la carga de Fechas, para que una sincronización que termina a mitad de un guardado no produzca un error falso ni deje la pantalla ocupada. Ningún store debe reportar fallo después de encolar.

## Baseline

- `ConnectedQuote117.tsx` usa `isCurrent()` para decidir si una escritura sigue vigente; depende del catálogo (`ctx`), de `phase === 'lista'` y de `!viewStale`.
- Si una sync termina durante un guardado, `refresh` crea un `ctx` nuevo y esos predicados devuelven `false` a mitad del guardado: `api.change` traga el error y la pantalla dice «No se pudo guardar», o queda ocupada.
- `dateStore117` ya corrigió en #547 el chequeo posterior a la cola, con la prueba de `datesWrite117`.
- `shelfStore117` todavía lanza después de encolar el `update`; `useBooking117` descarta el pedido guardado si `current()` cambia y no libera `busy` en ese caso; `reviewFactory117` y la carga de Fechas usan predicados atados al `ctx`.

## What Changes

- Crear `writeLive117` con el guard estable: mismo `store`, `engine`, `author` y `dataScope` que al inicio, más el permiso de la familia leído en su valor actual (cliente y cotización sin permiso extra; pedidos y pagos con `pedidos`; catálogo y ajustes con `catalogo`; las lecturas sin permiso de escritura); sin `ctx` ni `viewStale`, y rechazando solo las fases `bloqueada` y `frase`.
- Usarlo en `mutateOrders` (pedidos y agenda), cliente, ramo, favorito, compras, hoja (aplicar y deshacer), material, el `current` que recibe `Orders117`, `reviewFactory117` (apartar) y el `load` de `Dates117`.
- En `useBooking117`, fijar `saved` aunque `current()` cambie cuando el pedido ya se guardó, y liberar `busy` siempre que el componente siga montado.
- Evitar que los stores reporten fallo con la escritura ya en cola (`shelfStore117`, reserva de folio, guardado de reserva y reversa, y escrituras de revisión/editor que revisan después de encolar).

## Non-goals

- No cambia el protocolo, el motor de sync ni el modelo de datos.
- No cambia las pantallas ni el diseño visual.
- No añade permisos, roles ni reglas de negocio nuevas.
- No corrige carreras ajenas a los guardados web v1.17 enumerados aquí.

## Capabilities

### Modified Capabilities

- `product-experience` · Guardados web estables ante refresh y sync.

## Impact

[#574](https://github.com/IgnacioBarEsp/maca-cotizador/issues/574). Toca el guardado de la app web y sus pruebas; el servidor y el protocolo no cambian.

## Rollback

Revertir el cambio de los guardados y las pruebas asociadas. Las escrituras ya encoladas en el store local se conservan y sincronizan igual; no hay migración ni dato nuevo que deshacer.

## Risks

- Un guard demasiado laxo dejaría guardar tras cerrar sesión o retirar un permiso; los escenarios negativos fijan que el rechazo ocurre antes de encolar.
- Un guard demasiado estricto volvería a fallar cuando una sync cambia el `ctx`; las pruebas reproducen el refresh a mitad del guardado.
- Tocar los chequeos posteriores a la cola podría ocultar errores reales; solo se evita el fallo cuando la escritura ya quedó encolada.
