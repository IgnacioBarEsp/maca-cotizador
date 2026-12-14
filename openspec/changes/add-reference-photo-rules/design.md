# Diseño

## Decisión

Reglas puras en `shared`, sin almacenamiento. Diseño visual: P-26 A2, en un change posterior.

- `REFERENCE_PHOTO_LIMIT = 3`; `canAddPhoto` devuelve `canAdd` y «N de 3».
- `createReferencePhoto` recorta la nota y rechaza más de 80 caracteres; `photoAltText` usa la nota o «Foto de referencia».
- `photosToPurge(entities, today)`: pedido entregado hace 30 días o más, o cancelado; cotización cancelada, rechazada o vencida (alineado con el Worker, que purga rechazada y pedido cancelado). Una foto con algún uso vigente se conserva; la cotización aceptada no purga las fotos que su pedido ya posee.
- `shareablePayload` copia campo por campo, así que las fotos nunca llegan al PDF, el mensaje ni el enlace.

## Contradicción registrada (no resuelta)

- D-022 y el comprobante actual permiten compartir la foto si la usuaria lo elige. Esta regla la excluye siempre de lo compartido.
- El Worker (`product/server/src/retention.ts:211-258`) cuenta instantes en UTC, no días de calendario:
  - `recipientDays` (30 en el seed): pedido entregado o cancelado, y cotización rechazada o cancelada;
  - `openQuoteDays` (90): cotización enviada o en borrador, sin mirar `validUntil`.
- El dominio purga al vencer la cotización (último día de `validUntil`) o al cancelarla o rechazarla, y 30 días después de entregar el pedido. Un pedido cancelado purga al cancelar.
- Decide Ignacio o MACA; este change no toca ni D-022 ni el Worker.

## Longitud de la nota

Un emoji compuesto cuenta varios caracteres (se cuentan puntos de código, no grafemas). El contador de la pantalla debe usar la misma unidad.

## Pendiente

- Pantalla P-26 A2 y cableado a la app y al Worker.
- Quitar EXIF y GPS en `photo.ts`.

## Rollback

Revertir el PR. No hay datos ni esquema.
