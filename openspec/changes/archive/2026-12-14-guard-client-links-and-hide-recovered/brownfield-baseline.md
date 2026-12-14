# Línea base

Estado de `main` en `50106f5` (#262 y #222 fusionados), leído en el código.

| Pieza | Comportamiento de antes | Dónde |
|---|---|---|
| Borrar una clienta con cotizaciones o pedidos | El motor la borraba sin mirar quién la nombra | `shared/src/protocol/engine.ts`, `remove` |
| Cotización de una clienta borrada | El Worker la aceptaba | `server/src/sync.ts` |
| Fila de lo perdido al restaurar ya recapturada | Solo «Borrar …» (borra la única copia) o dejarla ahí | `app/src/sync/recovered.ts`, `DeviceScreen.tsx` (P-18 B) |

Sin datos reales: la app no ha cargado datos de MACA (D-039).
