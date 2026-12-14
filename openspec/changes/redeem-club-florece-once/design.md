## Context

#199 está en Parking (depende de que MACA confirme la vigencia del Club). Orquestador pidió adelantar solo la regla de dominio del canje, sin pantalla, para cerrar el riesgo de «8 de 8 se canjea dos veces».

## Decisions

1. **Las flores no se guardan.** Se calculan de pedidos y pagos, como dice #199. Solo el canje se guarda.
2. **Un canje por tarjeta, con id fijo.** `cf-<clienta>-<tarjeta>`. El canje lleva el número de tarjeta que vio la florista; nunca se mueve a «la siguiente». Esto vuelve idempotentes el doble toque y el reintento.
3. **El regalo hereda el id.** `cf-<clienta>-<tarjeta>-r<intento>`. Dos teléfonos crean el mismo pedido de regalo; el Worker rechaza el segundo `create` con `id_in_use` (regla actual de `sync.ts`), así que no hace falta una tabla única nueva como `payment_reversal`.
4. **Deshacer solo la última tarjeta y antes de entregar el regalo.** Evita huecos en la numeración y regalos entregados sin canje.
5. **Pedido cancelado después del canje.** No se quita un canje ya hecho; la tarjeta siguiente debe la flor (`owed`). La app cuenta y avisa, nunca regala ni cobra por su cuenta (regla de #135).
6. **Fecha de compra.** Fecha de la tienda (`localDate`, America/Mexico_City) de `createdAt`.

## Open for the sync change (fuera de este PR)

- Entidad `redemption` en el diccionario y `ALLOWED_KINDS` (`create`, `update`), protegida con `baseRevision` como `order`, para que deshacer y rehacer en dos teléfonos choquen en vez de pisarse.
- Orden seguro de 134-B: app que tolera la entidad, Worker con migración que solo agrega, app que la escribe.
- Reglas de fecha del regalo (2 días, días no laborales, semanas de alta demanda de #135).

## Risks

- Si un teléfono viejo escribe un canje con otro id, `mergeRedemptions` deja el más antiguo y reporta el otro para cancelar su regalo.
- Preguntas abiertas de #199 (vigencia, si cuenta al pagar o al entregar, si el envío cuenta) pueden cambiar `flowerVerdict`; están en una sola función.

## Rollback

Revertir el PR: el archivo nuevo no lo usa nadie todavía.
