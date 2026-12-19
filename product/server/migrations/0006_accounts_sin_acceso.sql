-- #557: las cuentas quitadas quedan en «Sin acceso» 90 días para poder devolverles el acceso.
-- SQLite no cambia un CHECK con ALTER: se recrea la tabla y se copian las filas tal cual.

CREATE TABLE accounts_sin_acceso (
  uid TEXT PRIMARY KEY,
  email TEXT,
  name TEXT,
  email_verified INTEGER NOT NULL DEFAULT 0,
  role TEXT NOT NULL DEFAULT 'colaboradora' CHECK (role IN ('admin', 'colaboradora')),
  status TEXT NOT NULL CHECK (status IN ('pendiente', 'activa', 'sin_acceso')),
  permissions TEXT NOT NULL DEFAULT '[]',
  requested_at TEXT,
  decided_at TEXT,
  decided_by TEXT
);

INSERT INTO accounts_sin_acceso
  (uid, email, name, email_verified, role, status, permissions, requested_at, decided_at, decided_by)
SELECT uid, email, name, email_verified, role, status, permissions, requested_at, decided_at, decided_by
FROM accounts;

DROP TABLE accounts;
ALTER TABLE accounts_sin_acceso RENAME TO accounts;
CREATE INDEX accounts_status ON accounts (status, requested_at);
