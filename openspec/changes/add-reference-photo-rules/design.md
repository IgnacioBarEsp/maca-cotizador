# Diseño

## Decisión

Reglas puras en `shared`, sin almacenamiento. Diseño visual: P-26 A2, en un change posterior.

- `REFERENCE_PHOTO_LIMIT = 3`; `canAddPhoto` devuelve `canAdd` y «N de 3».
- `createReferencePhoto` recorta la nota y rechaza más de 80 caracteres; `photoAltText` usa la nota o «Foto de referencia».
- `photosToPurge(entities, today)`: pedido entregado hace 30 días o más; cotización cancelada o vencida. Una foto con algún uso vigente se conserva; la cotización aceptada no purga las fotos que su pedido ya posee.
- `shareablePayload` copia campo por campo, así que las fotos nunca llegan al PDF, el mensaje ni el enlace.

## Contradicción registrada (no resuelta)

- D-022 y el comprobante actual permiten compartir la foto si la usuaria lo elige. Esta regla la excluye siempre de lo compartido.
- El Worker (`retention.ts`) aplica plazos de retención distintos de los 30 días del dominio.
- Decide Ignacio o MACA; este change no toca ni D-022 ni el Worker.

## Pendiente

- Pantalla P-26 A2 y cableado a la app y al Worker.
- Quitar EXIF y GPS en `photo.ts`.

## Rollback

Revertir el PR. No hay datos ni esquema.
