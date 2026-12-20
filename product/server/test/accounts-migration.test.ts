import { applyD1Migrations, env } from 'cloudflare:test';
import { beforeAll, describe, expect, it } from 'vitest';
import migration0006 from '../migrations/0006_accounts_sin_acceso.sql?raw';

describe('migración 0006 aditiva de cuentas (#557)', () => {
  beforeAll(async () => {
    // Isolate 0006 from the later 0007 profile migration so its prior schema stays at the 10 original columns.
    const before0006 = env.TEST_MIGRATIONS.filter((migration) => !migration.name.includes('0006') && !migration.name.includes('0007'));
    await applyD1Migrations(env.OTHER_DB, before0006);
  });

  it('aplica 0001..0006 sobre cuentas existentes, conserva todas las filas y columnas, y 0006 no borra, renombra ni elimina', async () => {
    const db = env.OTHER_DB;
    const beforeColumns = ((await db.prepare('PRAGMA table_info(accounts)').all<{ name: string }>()).results).map((column) => column.name);
    expect(beforeColumns).toEqual(['uid', 'email', 'name', 'email_verified', 'role', 'status', 'permissions', 'requested_at', 'decided_at', 'decided_by']);

    await db.batch([
      db.prepare("INSERT INTO allowlist (uid) VALUES ('uid-admin-activa'), ('uid-colaboradora-activa'), ('uid-pendiente')"),
      db.prepare(`INSERT INTO accounts (uid, email, name, email_verified, role, status, permissions, requested_at, decided_at, decided_by)
        VALUES ('uid-admin-activa', 'admin@ejemplo.test', 'Admin Ficticia', 1, 'admin', 'activa', '[]', '2026-12-01T10:00:00.000Z', '2026-12-01T11:00:00.000Z', 'uid-admin-activa')`),
      db.prepare(`INSERT INTO accounts (uid, email, name, email_verified, role, status, permissions, requested_at, decided_at, decided_by)
        VALUES ('uid-colaboradora-activa', 'colab@ejemplo.test', 'Colaboradora Ficticia', 1, 'colaboradora', 'activa', '["catalogo"]', '2026-12-02T10:00:00.000Z', '2026-12-02T11:00:00.000Z', 'uid-admin-activa')`),
      db.prepare(`INSERT INTO accounts (uid, email, name, email_verified, role, status, permissions, requested_at)
        VALUES ('uid-pendiente', 'pendiente@ejemplo.test', 'Pendiente Ficticia', 0, 'colaboradora', 'pendiente', '[]', '2026-12-03T10:00:00.000Z')`),
    ]);
    const rowsBefore = (await db.prepare('SELECT * FROM accounts ORDER BY uid').all<Record<string, unknown>>()).results;
    expect(rowsBefore).toHaveLength(3);

    const migration = env.TEST_MIGRATIONS.find((item) => item.name.includes('0006'));
    expect(migration).toBeDefined();
    await applyD1Migrations(db, [migration!]);

    const afterColumns = ((await db.prepare('PRAGMA table_info(accounts)').all<{ name: string }>()).results).map((column) => column.name);
    expect(afterColumns).toEqual([...beforeColumns, 'removed_at', 'removed_by']);

    const rowsAfter = (await db.prepare('SELECT * FROM accounts ORDER BY uid').all<Record<string, unknown>>()).results;
    expect(rowsAfter).toHaveLength(rowsBefore.length);
    for (const before of rowsBefore) {
      expect(rowsAfter.find((row) => row.uid === before.uid)).toEqual({ ...before, removed_at: null, removed_by: null });
    }
    const indexes = (await db.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'accounts' ORDER BY name").all<{ name: string }>()).results;
    expect(indexes.map((index) => index.name)).toContain('accounts_removed_at');

    expect(migration0006.split(/\r?\n/, 1)[0]).toMatch(/^--.*#557.*aditiva/i);
    expect(migration0006).not.toMatch(/\b(DROP|RENAME|DELETE)\b/i);
    for (const query of migration!.queries) expect(query).not.toMatch(/\b(DROP|RENAME|DELETE)\b/i);
  });
});
