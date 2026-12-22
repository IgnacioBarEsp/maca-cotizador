# Diseño

## Decisión

Reglas de fotos y contrato de sincronización en `shared`. P-26 A2 aporta el componente visual. Su montaje en la app sigue en 2.2.

- `REFERENCE_PHOTO_LIMIT = 3`; `canAddPhoto` devuelve `canAdd` y «N de 3».
- `createReferencePhoto` recorta la nota y rechaza más de 80 caracteres; `photoAltText` usa la nota o «Foto de referencia».
- `photosToPurge(entities, today)`: pedido entregado hace 30 días o más, o cancelado; cotización cancelada, rechazada o vencida (alineado con el Worker, que purga rechazada y pedido cancelado). Una foto con algún uso vigente se conserva; la cotización aceptada no purga las fotos que su pedido ya posee.
- `shareablePayload` copia campo por campo, así que las fotos nunca llegan al PDF, el mensaje ni el enlace.

## Contradicción registrada (no resuelta)

- D-022 permite compartir la foto por elección de la usuaria. El comprobante actual exige esa elección y usa `sharePhotoKey`, una clave separada de las referencias del pedido. La regla de este change excluye las fotos de referencia de lo compartido.
- El Worker (`product/server/src/retention.ts:211-258`) cuenta instantes en UTC, no días de calendario:
  - `recipientDays` (30 en el seed): pedido entregado o cancelado, y cotización rechazada o cancelada;
  - `openQuoteDays` (90): cotización enviada o en borrador, sin mirar `validUntil`.
- El dominio purga al vencer la cotización (último día de `validUntil`) o al cancelarla o rechazarla, y 30 días después de entregar el pedido. Un pedido cancelado purga al cancelar.
- Ignacio o MACA decide el calendario de borrado. La spec activa de [modelo de datos](../../../specs/product-data-model/spec.md) exige los plazos configurables y mide la antigüedad a partir de la fecha del dispositivo y de su recepción. Los conserva el Worker para fotos y notas.

## Longitud de la nota

Un emoji compuesto cuenta varios caracteres (se cuentan puntos de código, no grafemas). El contador de la pantalla debe usar la misma unidad.

## Contrato de sincronización

- Cotizaciones y pedidos admiten `imageNotes`, un campo opcional con un objeto JSON serializado. Cada propiedad apunta a una clave de `imageKeys` y su valor es una nota de 1 a 80 puntos de código, sin espacios al inicio ni al final. El dominio ya recorta la nota y representa la nota vacía por ausencia de la propiedad.
- El Worker valida el registro resultante y copia las notas de la cotización aceptada al pedido. Una conversión que omite el campo hereda las notas del servidor. Las escrituras que solo cambian las claves conservan las notas de las fotos restantes.
- `imageNotes` sigue la misma anonimización que `imageKeys` en el Worker, en las copias de respaldo anonimizadas y en los registros locales redactados por sincronización. La eliminación de KV usa las referencias que continúan en registros vigentes.
- Antes de habilitar la escritura desde la app, hay que verificar la convivencia entre versiones. El diccionario de los clientes anteriores rechaza registros con campos desconocidos al abrir una cotización o un pedido.

## Rollback

Antes de habilitar la escritura de notas, revertir el PR. El cambio usa el JSON de los registros existentes. Si ya se guardaron notas, detener nuevas escrituras y preparar una copia autorizada y una retirada sincronizada de `imageNotes` antes de volver a una versión cuyo diccionario desconoce el campo.
