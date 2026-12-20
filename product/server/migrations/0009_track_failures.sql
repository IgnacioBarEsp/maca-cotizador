-- #560: intentos fallidos por folio y hora del seguimiento público (product/server/src/tracking.ts).
CREATE TABLE IF NOT EXISTS track_failures (
  folio TEXT NOT NULL,
  hour TEXT NOT NULL,
  failures INTEGER NOT NULL,
  PRIMARY KEY (folio, hour)
) WITHOUT ROWID;
-- Borra las horas viejas sin recorrer la tabla.
CREATE INDEX IF NOT EXISTS track_failures_hour ON track_failures (hour);
-- Busca un pedido por folio sin recorrer todos los registros.
CREATE INDEX IF NOT EXISTS records_order_folio ON records (json_extract(fields, '$.folio')) WHERE entity = 'order';
