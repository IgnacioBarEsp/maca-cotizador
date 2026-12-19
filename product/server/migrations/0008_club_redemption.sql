-- #566: lee los pedidos, pagos y canjes de un grupo de fichas unidas (product/server/src/club.ts).
CREATE INDEX IF NOT EXISTS records_club_client ON records (json_extract(fields, '$.clientId')) WHERE entity IN ('order', 'redemption');
CREATE INDEX IF NOT EXISTS records_payment_order ON records (json_extract(fields, '$.orderId')) WHERE entity = 'payment';
