-- Esquema del protocolo v1 (portado del spike del ADR-001).
-- Los campos de cada entidad los valida el diccionario (docs/residencia/10-data-model.md).

CREATE TABLE meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- The dataset epoch changes on every restore; clients run the epoch procedure when it differs.
INSERT INTO meta (key, value) VALUES ('epoch', lower(hex(randomblob(16))));
INSERT INTO meta (key, value) VALUES ('restored_at_seq', '0');

CREATE TABLE allowlist (
  uid TEXT PRIMARY KEY
);

CREATE TABLE devices (
  -- AUTOINCREMENT guarantees that a device code is never reused.
  code INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL UNIQUE,
  uid TEXT NOT NULL,
  credential_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_seen TEXT NOT NULL,
  revoked_at TEXT,
  folio_high INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE records (
  entity TEXT NOT NULL,
  id TEXT NOT NULL,
  revision INTEGER NOT NULL,
  last_op_id TEXT,
  updated_by TEXT,
  seq INTEGER NOT NULL,
  created_seq INTEGER NOT NULL,
  deleted_at TEXT,
  fields TEXT NOT NULL DEFAULT '{}',
  PRIMARY KEY (entity, id)
);

CREATE INDEX records_seq ON records (seq);

-- Metadata only: who changed which record and when, never its content.
CREATE TABLE change_log (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  entity TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  actor TEXT NOT NULL,
  at TEXT NOT NULL
);

-- Idempotency: one row per accepted op, without content; purged after 30 days.
CREATE TABLE applied_ops (
  op_id TEXT PRIMARY KEY,
  device_id TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  applied_at TEXT NOT NULL
);

CREATE TABLE order_quote (
  quote_id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL UNIQUE
);

CREATE TABLE folios (
  folio TEXT PRIMARY KEY,
  order_id TEXT NOT NULL UNIQUE
);

CREATE TABLE payment_reversal (
  reverses TEXT PRIMARY KEY,
  payment_id TEXT NOT NULL UNIQUE
);

CREATE TABLE client_alias (
  alias_id TEXT PRIMARY KEY,
  target_id TEXT NOT NULL
);

-- Inserting NULL here aborts the whole batch; used when a conditional UPDATE changed no row.
CREATE TABLE abort_guard (
  must_not_be_null INTEGER NOT NULL
);
