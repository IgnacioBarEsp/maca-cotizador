# Línea base: antes de este change

- No hay código del Club Florece: ni conteo de flores ni canje (`grep -ri florece product` sin resultados en `main` `148d6a2`).
- `order.ts` ya da lo necesario para contar: `state` (`entregado`, `cancelado`), `itemsCents` sin envío y `orderBalance` con pagos y reversas.
- `sync.ts` (Worker) ya responde un segundo `create` del mismo id con `id_in_use` y el registro guardado, y una segunda reversa del mismo pago con `already_reversed`.
- Pruebas en `main`: shared 226, app 1120, server 275, todas en verde.
