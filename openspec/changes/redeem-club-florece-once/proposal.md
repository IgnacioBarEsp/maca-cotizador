Issue: [#199](https://github.com/IgnacioBarEsp/maca-cotizador/issues/199).

## Why

#199 describe el Club Florece MACA: 1 pedido de $500 o más es una flor, 8 flores llenan el jardín y el jardín se cambia por un regalo. Con 8 de 8, nada impide canjear la misma tarjeta dos veces: un segundo toque, o un segundo teléfono que canjea sin conexión y sincroniza después, crearía un segundo pedido de regalo.

## What Changes

- `product/shared/src/domain/club-florece.ts`, solo dominio:
  - **Qué cuenta.** `flowerVerdict`: un pedido entregado, pagado completo, con $500 o más sin envío (`itemsCents`), comprado dentro de las fechas del Club (fecha de la tienda de `createdAt`) y que no es regalo. Un pedido cancelado o con pagos revertidos deja de contar. Un pedido da una flor aunque sea mayor.
  - **La tarjeta.** `clubCard`: flores ganadas, tarjetas canjeadas, flores en la tarjeta actual, flores debidas y si se puede canjear hoy. Las fichas unidas suman (`clientIds`).
  - **Canje idempotente.** El canje lleva el número de tarjeta que vio la florista y un id fijo (`cf-<clienta>-<tarjeta>`); el pedido de regalo también (`…-r<intento>`). Un segundo toque recibe `ya_canjeada`. Dos teléfonos escriben los mismos ids, y el Worker ya contesta un segundo `create` con `id_in_use` y el registro guardado (como `already_reversed` en las reversas de pagos): el segundo teléfono adopta el primero (`resolveRedemptionRace`) y no hay segundo regalo. `mergeRedemptions` deja uno por tarjeta aunque lleguen dos ids distintos.
  - **Deshacer.** `planUndoRedemption`: solo la última tarjeta activa y solo si el regalo no se entregó; las 8 flores vuelven y la app cancela el regalo. Volver a canjear la misma tarjeta sube el intento y el id del regalo.
  - **Cancelar un pedido que ya contó.** Antes del canje, la flor sale de la tarjeta. Después del canje, la tarjeta siguiente la debe (`owed`).
- `product/shared/test/club-florece.test.ts`: dos toques, dos teléfonos, cancelar un pedido que ya contó, deshacer, fechas, envío, fichas unidas e ids.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-orders`: el canje del Club Florece se registra una sola vez por tarjeta.

## Impact

- **Shared:** archivo nuevo de dominio y su prueba; `src/index.ts` lo exporta.
- **Server y app:** sin cambios. Sus pruebas y `tsc` pasan igual.
- **Dependencias:** ninguna nueva. Solo datos ficticios.
