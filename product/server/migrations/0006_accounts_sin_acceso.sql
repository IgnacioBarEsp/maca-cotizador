-- #557 · migración aditiva (auditoría de publicación): añade las columnas de baja para «Sin acceso» sin recrear la tabla, sin borrar filas ni tocar el CHECK de status.
-- Una cuenta quitada queda con removed_at (instante) y removed_by (quién la quitó); status sigue siendo 'pendiente' o 'activa'.

ALTER TABLE accounts ADD COLUMN removed_at TEXT;
ALTER TABLE accounts ADD COLUMN removed_by TEXT;
CREATE INDEX IF NOT EXISTS accounts_removed_at ON accounts (removed_at);
