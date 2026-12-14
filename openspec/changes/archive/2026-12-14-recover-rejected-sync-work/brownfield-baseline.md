# Línea base de #262

Estado de `main` antes de #262 (`465f043`, y `78d7a53` tras #268), leído en el código y en la revisión de Codex sobre `68bafea`.

| Pieza | Comportamiento de antes | Dónde |
|---|---|---|
| Aviso de pedido rechazado | Decía «Pedido.», sin folio | avisos de «Tu cuenta» |
| Pago rechazado por inválido | Se descartaba del aviso; no llegaba a «Pagos por revisar» | revisión de pagos |
| Pago con fecha futura | Al anotarlo volvía a fallar con la misma fecha | `reconcilePayment` |
| Lo perdido al restaurar (`recovered`) | Se guardaba y nadie lo mostraba | `engine.ts`, pantalla de la cuenta |
| Aceptación tras «No la mandé» | Caía en conflicto aunque la versión fuera la misma | `sync.ts` |
| Cambio de cuenta | Borraba la base y luego escribía la copia en `meta` | sesión |
| Revocación | Borraba todo; no distinguía teléfono de cuenta | `auth.ts`, `engine.ts` |

Sin datos reales: la app no ha cargado datos de MACA (D-039). P-13 nunca se publicó, así que no hay copias en `meta` que migrar.
