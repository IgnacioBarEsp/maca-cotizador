-- #566: lee los pedidos, pagos y canjes de un grupo de fichas unidas (product/server/src/club.ts).
-- Un índice parcial por entidad: SQLite solo usa un índice parcial cuando la consulta repite su WHERE, y
-- `entity IN ('order', 'redemption')` no lo cubre una consulta con `entity = 'order'`.
CREATE INDEX IF NOT EXISTS records_club_order_client ON records (json_extract(fields, '$.clientId')) WHERE entity = 'order';
CREATE INDEX IF NOT EXISTS records_club_redemption_client ON records (json_extract(fields, '$.clientId')) WHERE entity = 'redemption';
CREATE INDEX IF NOT EXISTS records_payment_order ON records (json_extract(fields, '$.orderId')) WHERE entity = 'payment';
-- El grupo sigue `client_alias` en los dos sentidos; `alias_id` ya es la llave primaria.
CREATE INDEX IF NOT EXISTS client_alias_target ON client_alias (target_id);
