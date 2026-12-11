# Base del cambio

Base: `b1174c2` (`origin/main`, 11 dic 2026, con P-06 integrado).

- `product/server/src/retention.ts`: `orderCandidates` vence por `deliveredAt` y `cancelledAt`; `quoteCandidates` por `closedAt`, `sentAt`, `createdAt` y `COALESCE(acceptedAt, createdAt)`; `clientCandidates` por `createdAt` de la clienta y, para saber si su grupo está ocupado, por `createdAt`, `sentAt` y `deliveredAt` de sus cotizaciones y pedidos. Todas son fechas del teléfono, leídas con `json_extract` de `fields`.
- `product/server/src/sync.ts`: `auditDateProblem`, `quoteDates` y `orderAuditProblem` solo rechazan fechas futuras (margen `FUTURE_DATE_MARGIN_MS`, 6 horas; `deliveredAt` sin margen). Una fecha pasada, de cualquier antigüedad, se acepta.
- `records` (migración `0001_init.sql`) no guarda ninguna hora del servidor por registro; `change_log.at` sí es hora del servidor, pero no dice qué fecha cambió en cada entrada.
- Respaldo: `backup.ts` copia `records` con `SELECT *` y `backup-format.ts` restaura por nombre de columna, así que una columna nueva viaja sola.
- Línea base de pruebas del servidor en `b1174c2`: `tsc --noEmit` PASS; Vitest 18 archivos y 164 pruebas PASS, con el aviso conocido de workerd «code had hung» (también en la segunda revisión de #222).
