# Línea base: antes de este change

- No hay código del Club Florece: ni conteo de flores ni canje (`grep -ri florece product` sin resultados en `main` `148d6a2`).
- `order.ts` ya da lo necesario para contar: `state` (`entregado`, `cancelado`), `itemsCents` sin envío y `orderBalance` con pagos y reversas.
- `sync.ts` (Worker) responde un segundo `create` del mismo id con `id_in_use` y el registro guardado (`gone` si el id está borrado), y una segunda reversa del mismo pago con `already_reversed`. Solo para sus entidades (`ENTITIES`, `sync.ts:28`): no hay entidad de canje.
- El motor de la app (`engine.ts`, `applyPushResults`) adopta el registro que llega con `id_in_use`, pero cuenta la operación como fallida (aviso «No se aplicó»).
- Fichas de clienta unidas: `client.mergedInto` apunta a la ficha que queda.
- Pruebas en `main`: shared 226, app 1120, server 275, todas en verde.
