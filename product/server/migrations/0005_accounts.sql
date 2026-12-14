-- Cuentas con rol (P-21, change account-roles). El acceso sigue siendo `allowlist`: una cuenta ahí vincula teléfonos.
-- `accounts` dice quién es cada cuenta, su rol y qué puede cambiar, y guarda las solicitudes que esperan aprobación.
-- Solo crea y copia: no borra ni cambia filas existentes.

CREATE TABLE accounts (
  uid TEXT PRIMARY KEY,
  -- Nombre y correo son datos personales: una solicitud pendiente se olvida a los 30 días.
  email TEXT,
  name TEXT,
  email_verified INTEGER NOT NULL DEFAULT 0,
  role TEXT NOT NULL DEFAULT 'colaboradora' CHECK (role IN ('admin', 'colaboradora')),
  status TEXT NOT NULL CHECK (status IN ('pendiente', 'activa')),
  -- Lista JSON de permisos ('catalogo', 'pedidos'); una administradora los tiene todos.
  permissions TEXT NOT NULL DEFAULT '[]',
  requested_at TEXT,
  decided_at TEXT,
  decided_by TEXT
);

CREATE INDEX accounts_status ON accounts (status, requested_at);

-- Las cuentas que ya tenían acceso son las fundadoras: administradoras activas.
INSERT INTO accounts (uid, role, status, decided_at)
SELECT uid, 'admin', 'activa', strftime('%Y-%m-%dT%H:%M:%fZ', 'now') FROM allowlist;
