## Why

La retención (#97) vence cada registro por fechas que pone el teléfono: `createdAt`, `sentAt`, `acceptedAt`, `closedAt`, `deliveredAt` y `cancelledAt`. El servidor solo rechaza fechas futuras (más de 6 horas). Si el reloj de un teléfono está atrasado, una clienta dada de alta hoy con una fecha de hace dos años se anonimiza esa misma noche. La segunda revisión de #222 lo probó con un caso que falla (H3, `nube/222-segunda-revision`).

Issue de origen [#268](https://github.com/IgnacioBarEsp/maca-cotizador/issues/268).

## What Changes

- **Esquema (`product/server/migrations/0004_record_received.sql`):** `records` gana la columna `received` (texto, nulo) y `meta` guarda el último `seq` anterior al cambio. Solo agrega.
- **Sincronización (`product/server/src/sync.ts`):** cada escritura aceptada de una clienta, cotización o pedido guarda en `received` la hora del servidor de cada fecha de retención nueva o cambiada; las que no cambian conservan su hora, y una fecha que se quita pierde la suya. Aplica a altas, ediciones, la venta en tienda (cotización nueva o borrador) y el pedido con pago inicial. `received` no viaja a los teléfonos.
- **Retención (`product/server/src/retention.ts`):** cada plazo, también el de la actividad que mantiene ocupada a una clienta, cuenta desde la más reciente entre la fecha del teléfono y su hora de llegada. Sin hora de llegada, cuenta desde la fecha del teléfono, como hoy, salvo lo que escribió un Worker revertido, que cuenta desde su escritura en `change_log`. La clienta se revisa sin actividad en la misma escritura, y las fotos se borran de KV después de anonimizar, con reintento.
- **Respaldo (`product/server/src/backup-format.ts` y `backup.ts`) y guía 06:** reaplicar un borrado deja `received` nulo; tras un Time Travel anterior a 0004 se aplican las migraciones antes de seguir. El respaldo copia `meta` después de `records`. Sin `received_since_seq` la retención se pausa y `retencion/estado` dice `sin_marcador`, un estado nuevo; la guía 06 trae el SQL que lo repone.
- **Validación compartida (`product/shared/src/domain/dictionary.ts`):** el servidor rechaza al escribirla una fecha de retención con forma válida que no existe (31 de febrero, hora 24), solo si es nueva.
- **Documentación:** la sección 6 de `10-data-model.md` dice desde cuándo corre cada plazo; evidencia E-063.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-data-model`: la retención de datos personales cuenta cada plazo desde la más reciente entre la fecha del teléfono y la hora en que el servidor la recibió.

## Impact

Superficies:
- backend: el Worker (`sync.ts`, `retention.ts`, `backup.ts` y `backup-format.ts`) y la validación compartida (`shared/src/domain/dictionary.ts`);
- datos: una columna nueva en `records` de D1 y dos claves en `meta`, que también entran en los respaldos;
- documentación.

No cambian el protocolo de sincronización, la app, las dependencias ni la configuración de wrangler. `retencion/estado` gana el valor `sin_marcador`.

Reversión: se corrige hacia adelante publicando un Worker nuevo. No se regresa a un Worker anterior a #268 ni se restaura con un restaurador anterior, y se conserva la migración 0004: los respaldos que ya traen `received` la necesitan para restaurarse ([diseño, Migration Plan](design.md#migration-plan)).
