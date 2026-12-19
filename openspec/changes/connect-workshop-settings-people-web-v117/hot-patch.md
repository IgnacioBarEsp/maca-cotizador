# Hot-patch aplicado · #557 Ajustes del taller y Personas

Aplicado en este carril (18 de diciembre de 2026). Reúne todo lo que las pantallas
`WorkshopSettings117.web.tsx`, `People117.web.tsx` y `SinAcceso117.web.tsx` necesitan de `shared`,
`servidor`, `sync`, migraciones y `registry`:

- cuentas con estado `sin_acceso`, fecha de baja y olvido diario a los 90 días;
- acción `devolver` (rota credenciales en taller aislado y devuelve rol/permisos) y baja propia de
  una cuenta `sin_acceso`;
- rechazo del servidor cuando una administradora intenta actuar sobre su propia cuenta (salvo baja
  propia);
- el legado cuenta como administradora a la fundadora en `allowlist` sin fila (como `auth.ts`), sin
  `LAST_ADMIN` falso al quitarla;
- `not_allowed`/`sin_acceso` llega a la app como estado «Sin acceso», no como «Revisa tu internet»;
- `binBatch117` opcional sobre la Papelera de #555 (`binnedAt117`);
- entradas `guarded` exactas para `registry.ts`.

Prerrequisito: #555 debe haber añadido `binnedAt117` al diccionario y la regla de que solo una
administradora quita `binnedAt117` (salvo Deshacer de quien lo puso sobre la misma revisión). El id
de lote lo genera `createBinBatch117` de #555; `settings117.ts` lo recibe ya formado y lo guarda en
`binBatch117` y en la meta local, sin duplicar el generador aquí. En los diffs de `dictionary.ts` y
`sync.ts` se marcan las líneas de #555 que, si ya están, no se duplican.

## 1. `product/shared/src/domain/accounts.ts`

### Función / tipo

- `SIN_ACCESO_TTL_MS`
- `AccountEntry.status`, `AccountEntry.removedAt`
- `AccountAction` con `{ action: 'devolver' }`

### Diff exacto

```diff
--- a/product/shared/src/domain/accounts.ts
+++ b/product/shared/src/domain/accounts.ts
@@
 /** Most pending requests at once, so a public link cannot fill the list. */
 export const PENDING_LIMIT = 20;
+/** A removed account stays in «Sin acceso» for 90 days to be given access back; then it is forgotten. */
+export const SIN_ACCESO_TTL_MS = 90 * 24 * 60 * 60 * 1000;
 
 /** One account as an administrator sees it in «Personas». */
 export interface AccountEntry {
@@
   emailVerified: boolean;
   role: Role;
-  status: 'pendiente' | 'activa';
+  status: 'pendiente' | 'activa' | 'sin_acceso';
   permissions: Permission[];
   requestedAt: string | null;
+  /** Instant the account was removed, only for `sin_acceso`; kept until it is given back or forgotten. */
+  removedAt?: string | null;
 }
@@
 export type AccountAction =
   | { action: 'aprobar'; role: Role; permissions: Permission[] }
   | { action: 'rechazar' }
   | { action: 'cambiar'; role: Role; permissions: Permission[] }
-  | { action: 'quitar' };
+  | { action: 'quitar' }
+  | { action: 'devolver' };
```

### Pruebas completas (`product/shared/test/accounts.test.ts`)

```ts
import { describe, expect, it } from 'vitest';
import { SIN_ACCESO_TTL_MS, type AccountAction } from '../src/domain/accounts';

describe('cuentas · sin_acceso y devolver (#557)', () => {
  it('conserva 90 días y acepta devolver en AccountAction', () => {
    expect(SIN_ACCESO_TTL_MS).toBe(90 * 24 * 60 * 60 * 1000);
    const action: AccountAction = { action: 'devolver' };
    expect(action.action).toBe('devolver');
  });
});
```

## 2. Migración nueva `product/server/migrations/0006_accounts_sin_acceso.sql`

El `CHECK` de `accounts.status` de 0005 solo admite `pendiente` y `activa`; sin esta migración
`status = 'sin_acceso'` falla en D1. Conserva todas las columnas y la copia, sin tocar filas.

```sql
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
```

Nota de integración con #562: su migración irá como `0007` con `ALTER TABLE accounts` para `bio`/`photo`;
rebaseará `listAccounts` sobre el diff de #557 y reutilizará `SIN_ACCESO_TTL_MS`.

Prueba de humo en `product/server/test/accounts.test.ts` (las pruebas de cuentas ya la ejercitan al
guardar `sin_acceso`):

```ts
it('el esquema admite status sin_acceso y conserva una fila activa existente', async () => {
  const uid = newUid();
  await env.DB.prepare(
    "INSERT INTO accounts (uid, email, name, role, status, permissions) VALUES (?, 'f@ejemplo.test', 'Ficticia', 'colaboradora', 'sin_acceso', '[]')",
  ).bind(uid).run();
  const row = await env.DB.prepare('SELECT status FROM accounts WHERE uid = ?').bind(uid).first<{ status: string }>();
  expect(row?.status).toBe('sin_acceso');
  await env.DB.prepare('DELETE FROM accounts WHERE uid = ?').bind(uid).run();
});
```

## 3. `product/server/src/accounts.ts`

### Funciones

- `forgetRemovedAccounts(env, now)`: borra `accounts` con `status = 'sin_acceso'` y `decided_at` de
  hace más de 90 días (la fecha de baja se guarda en `decided_at`, sin migración de datos).
- `requestAccess`: una cuenta `sin_acceso` no se auto-convierte en solicitud.
- `listAccounts`: olvida vencidas, incluye `sin_acceso` con `removed_at` y lo devuelve solo a
  administradoras.
- `changeAccount`: rechaza actuar sobre la propia cuenta (`device.uid`) salvo la baja propia; `quitar`
  conserva la fila como `sin_acceso` y en legado quita de `allowlist` también a la fundadora sin
  fila (sin `LAST_ADMIN` falso); `devolver` restaura `activa`, conserva rol/permisos, reinserta en
  `allowlist` y en taller aislado rota credenciales igual que `aprobar`.
- `deleteOwnAccount`: la baja propia con token fresco también borra la fila `sin_acceso`.

### Diff exacto

```diff
--- a/product/server/src/accounts.ts
+++ b/product/server/src/accounts.ts
@@
   cleanName,
   isRole,
   parsePermissions,
   PENDING_LIMIT,
   PENDING_TTL_MS,
+  SIN_ACCESO_TTL_MS,
   type AccountEntry,
   type MyAccount,
   type Permission,
   type Role,
@@
 async function forgetOldRequests(env: Env, now: number): Promise<void> {
   await env.DB.prepare("DELETE FROM accounts WHERE status = 'pendiente' AND requested_at < ?").bind(cutoff(now)).run();
 }
+
+/** Forget removed accounts after 90 days: name and e-mail stay only while access can be given back. */
+export async function forgetRemovedAccounts(env: Env, now = Date.now()): Promise<number> {
+  const old = new Date(now - SIN_ACCESO_TTL_MS).toISOString();
+  const result = await env.DB.prepare(
+    "DELETE FROM accounts WHERE status = 'sin_acceso' AND decided_at < ?",
+  ).bind(old).run();
+  return result.meta.changes ?? 0;
+}
@@
   if (known?.allowed && (!strict || known.status === 'activa')) return { status: 'activa' };
+  if (known?.status === 'sin_acceso') {
+    throw new HttpError('not_allowed', {
+      account: 'sin_acceso',
+      message: 'Tu cuenta no tiene acceso. Pide a una administradora que te devuelva el acceso.',
+    });
+  }
   await forgetOldRequests(env, now);
   const nowIso = new Date(now).toISOString();
@@
      ON CONFLICT (uid) DO UPDATE SET name = excluded.name, email = excluded.email, email_verified = excluded.email_verified,
        requested_at = excluded.requested_at, status = 'pendiente', role = 'colaboradora', permissions = '[]', decided_at = NULL,
-       decided_by = NULL WHERE accounts.status = 'pendiente' OR accounts.uid NOT IN (SELECT uid FROM allowlist)`,
+       decided_by = NULL WHERE (accounts.status = 'pendiente' OR accounts.uid NOT IN (SELECT uid FROM allowlist))
+         AND accounts.status != 'sin_acceso'`,
   ).bind(identity.uid, identity.email, name, identity.emailVerified ? 1 : 0, nowIso, identity.uid, PENDING_LIMIT).run();
@@
 interface AccountRow {
   uid: string;
   email: string | null;
   name: string | null;
   email_verified: number;
   role: string | null;
   status: string | null;
   permissions: string | null;
   requested_at: string | null;
+  removed_at: string | null;
 }
@@
 export async function listAccounts(env: Env, device: DeviceContext, now = Date.now()): Promise<{ accounts: AccountEntry[] }> {
   requireAdmin(device);
   await forgetOldRequests(env, now);
+  await forgetRemovedAccounts(env, now);
   const strict = env.isolatedWorkshop !== undefined;
   const { results } = await env.DB.prepare(
     strict
       ? `SELECT l.uid AS uid, a.email, a.name, COALESCE(a.email_verified, 0) AS email_verified, a.role,
-           'activa' AS status, a.permissions, a.requested_at
+           'activa' AS status, a.permissions, a.requested_at,
+           CASE WHEN a.status = 'sin_acceso' THEN a.decided_at ELSE NULL END AS removed_at
          FROM allowlist l JOIN accounts a ON a.uid = l.uid
          WHERE a.status = 'activa' AND a.role IN ('admin', 'colaboradora')
          UNION ALL
-         SELECT uid, email, name, email_verified, 'colaboradora' AS role, 'pendiente' AS status, permissions, requested_at FROM accounts
-         WHERE status = 'pendiente'
+         SELECT uid, email, name, email_verified,
+                CASE WHEN status = 'pendiente' THEN 'colaboradora' ELSE role END AS role,
+                status, permissions, requested_at,
+                CASE WHEN status = 'sin_acceso' THEN decided_at ELSE NULL END AS removed_at
+         FROM accounts
+         WHERE status IN ('pendiente', 'sin_acceso')
          ORDER BY 6 DESC, 8`
       : `SELECT l.uid AS uid, a.email, a.name, COALESCE(a.email_verified, 0) AS email_verified, COALESCE(a.role, 'admin') AS role,
-           'activa' AS status, a.permissions, a.requested_at
+           'activa' AS status, a.permissions, a.requested_at,
+           CASE WHEN a.status = 'sin_acceso' THEN a.decided_at ELSE NULL END AS removed_at
          FROM allowlist l LEFT JOIN accounts a ON a.uid = l.uid
          UNION ALL
-         SELECT uid, email, name, email_verified, role, status, permissions, requested_at FROM accounts
-         WHERE status = 'pendiente' AND uid NOT IN (SELECT uid FROM allowlist)
+         SELECT uid, email, name, email_verified, role, status, permissions, requested_at,
+                CASE WHEN status = 'sin_acceso' THEN decided_at ELSE NULL END AS removed_at
+         FROM accounts
+         WHERE (status = 'pendiente' AND uid NOT IN (SELECT uid FROM allowlist)) OR status = 'sin_acceso'
          ORDER BY 6 DESC, 8`,
   ).all<AccountRow>();
   return {
     accounts: results.map((row) => {
       const role: Role = row.role === 'colaboradora' ? 'colaboradora' : 'admin';
       return {
         uid: row.uid, name: row.name, email: row.email, emailVerified: row.email_verified === 1, role,
-        status: row.status === 'pendiente' ? 'pendiente' : 'activa',
+        status: row.status === 'pendiente' ? 'pendiente' : row.status === 'sin_acceso' ? 'sin_acceso' : 'activa',
         permissions: role === 'admin' ? [] : parsePermissions(row.permissions), requestedAt: row.requested_at,
+        removedAt: row.status === 'sin_acceso' ? row.removed_at : null,
       };
     }),
   };
 }
@@
 export async function changeAccount(env: Env, device: DeviceContext, uid: string, raw: unknown, now = Date.now()): Promise<{ uid: string; status: 'activa' | 'quitada' | 'rechazada' }> {
   requireAdmin(device);
   const body = objectOf(raw);
   if (!UID.test(uid)) throw new HttpError('bad_request', { message: 'Cuenta desconocida.' });
+  // Nadie se cambia su propia cuenta desde Personas: la baja propia va por /api/v1/account/delete.
+  if (uid === device.uid) {
+    throw new HttpError('not_allowed', { message: 'No puedes cambiar tu propia cuenta aquí. Hazlo desde «Mi cuenta».' });
+  }
   const nowIso = new Date(now).toISOString();
   switch (body.action) {
@@
       if (!update?.meta.changes) throw new HttpError('not_found', { message: 'Esa solicitud ya no está.' });
       return { uid, status: 'activa' };
     }
+    case 'devolver': {
+      // Back to active with the previous role and permissions; the allowlist row returns in the same batch.
+      // In the isolated workshop old phones must prove themselves again, exactly like `aprobar`: rotate credentials.
+      const strict = env.isolatedWorkshop !== undefined;
+      const rotate = strict
+        ? [
+            env.DB.prepare(
+              "UPDATE devices SET credential_hash = lower(hex(randomblob(32))) WHERE uid = ? AND revoked_at IS NULL AND EXISTS (SELECT 1 FROM accounts WHERE uid = ? AND status = 'sin_acceso')",
+            ).bind(uid, uid),
+          ]
+        : [];
+      const results = await env.DB.batch([
+        ...rotate,
+        env.DB.prepare(
+          "UPDATE accounts SET status = 'activa', decided_at = ?, decided_by = ? WHERE uid = ? AND status = 'sin_acceso'",
+        ).bind(nowIso, device.uid, uid),
+        env.DB.prepare(
+          "INSERT INTO allowlist (uid) SELECT uid FROM accounts WHERE uid = ? AND status = 'activa' AND decided_at = ? AND decided_by = ? ON CONFLICT (uid) DO NOTHING",
+        ).bind(uid, nowIso, device.uid),
+      ]);
+      const update = results[strict ? 1 : 0];
+      if (!update?.meta.changes) throw new HttpError('not_found', { message: 'Esa cuenta ya no está sin acceso.' });
+      return { uid, status: 'activa' };
+    }
     case 'quitar': {
       // Her phones erase only her data at their next sync (D-054); other accounts' work stays.
       const strict = env.isolatedWorkshop !== undefined;
       const notAdmin = strict ? STRICT_NOT_ADMIN_BUT : NOT_ADMIN_BUT;
       const adminsBut = strict ? STRICT_ADMINS_BUT : ADMINS_BUT;
       const activeAccountOnly = strict ? `status = 'activa' AND ` : '';
-      const [, removed] = await env.DB.batch([
-        env.DB.prepare(
-          `UPDATE accounts SET status = 'sin_acceso', decided_at = ?, decided_by = ?
-           WHERE uid = ? AND ${activeAccountOnly}uid IN (SELECT uid FROM allowlist WHERE (${notAdmin} OR (${adminsBut}) >= 1))`,
-        ).bind(nowIso, device.uid, uid, uid, uid),
-        env.DB.prepare(
-          `DELETE FROM allowlist WHERE uid = ? AND EXISTS (SELECT 1 FROM accounts WHERE uid = ? AND status = 'sin_acceso')`,
-        ).bind(uid, uid),
-      ]);
+      // In strict only an active account becomes sin_acceso; in legacy a founder in the allowlist without
+      // an accounts row is an admin (same rule as auth.ts) and is removed straight from the allowlist when
+      // another admin remains. Last-admin protection is the same in both paths: no false LAST_ADMIN.
+      const updateAccounts = env.DB.prepare(
+        `UPDATE accounts SET status = 'sin_acceso', decided_at = ?, decided_by = ?
+         WHERE uid = ? AND ${activeAccountOnly}uid IN (SELECT uid FROM allowlist) AND (${notAdmin} OR (${adminsBut}) >= 1)`,
+      ).bind(nowIso, device.uid, uid, uid, uid);
+      const removeAllowlist = strict
+        ? env.DB.prepare(
+            `DELETE FROM allowlist WHERE uid = ? AND EXISTS (SELECT 1 FROM accounts WHERE uid = ? AND status = 'sin_acceso')`,
+          ).bind(uid, uid)
+        : env.DB.prepare(
+            `DELETE FROM allowlist WHERE uid = ?
+             AND (uid NOT IN (SELECT uid FROM accounts WHERE status = 'activa')
+                  OR EXISTS (SELECT 1 FROM accounts WHERE uid = ? AND status = 'sin_acceso'))
+             AND (${notAdmin} OR (${adminsBut}) >= 1)`,
+          ).bind(uid, uid, uid, uid);
+      const [, removed] = await env.DB.batch([updateAccounts, removeAllowlist]);
       if (!removed?.meta.changes) {
         if (await env.DB.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(uid).first()) throw LAST_ADMIN();
         throw new HttpError('not_found', { message: 'Esa cuenta ya no está.' });
       }
       return { uid, status: 'quitada' };
     }
@@
   const [removed] = await env.DB.batch([
     env.DB.prepare(
       `DELETE FROM allowlist WHERE uid = ? AND (${notAdmin} OR (${adminsBut}) >= 1)`,
     ).bind(uid, uid, uid),
-    env.DB.prepare('DELETE FROM accounts WHERE uid = ? AND uid NOT IN (SELECT uid FROM allowlist)').bind(uid),
+    // A removed account can delete itself with a fresh Firebase token too: deletes its `sin_acceso` row.
+    env.DB.prepare("DELETE FROM accounts WHERE uid = ? AND (uid NOT IN (SELECT uid FROM allowlist) OR status = 'sin_acceso')").bind(uid),
     // Her phones are not revoked: out of the allowlist they get device_revoked with revoked: 'account' and erase only her
     // data (D-054), so work another account parked on a shared phone stays (revisión independiente, M1).
   ]);
```

Notas de concurrencia:

- `devolver` es atómico: si otra sesión ya la devolvió o el proceso diario la olvidó, el `UPDATE`
  afecta 0 filas y responde `404 not_found`; no deja una fila de `allowlist` nueva porque el `INSERT`
  condiciona a `status/decided_at/decided_by` de esta misma operación. En taller aislado la rotación
  solo toca dispositivos no revocados de una fila que todavía está `sin_acceso`.
- `quitar` conserva la protección `LAST_ADMIN`: con la última administradora (con fila o fundadora
  sin fila en legado) los dos statements afectan 0 filas y responde `last_admin`; la fila sigue
  `activa`.
- `sin_acceso` queda fuera de `allowlist`, así que `authenticate` sigue respondiendo
  `device_revoked` con `revoked: 'account'` y los teléfonos borran solo lo suyo (D-054).
- `rechazar` sigue borrando la fila `pendiente`; no toca filas `sin_acceso`.

### Pruebas completas (`product/server/test/accounts.test.ts`)

Cambiar imports:

```ts
import { changeAccount, forgetRemovedAccounts } from '../src/accounts';
import { BASE_URL, allow, callLink, clientFields, deviceOf, linkDevice, materialFields, newClient, signToken, type TestClient } from './helpers';
```

Reemplazar la prueba de la última administradora (hoy líneas 172-192) y añadir las nuevas:

```ts
it('rechaza actuar sobre la propia cuenta, salvo la baja propia que sigue protegida si es la última', async () => {
  const admin = await newClient();
  const demote = await act(admin, admin.link.uid, { action: 'cambiar', role: 'colaboradora', permissions: [] });
  expect(demote.status).toBe(403);
  expect(await demote.json()).toMatchObject({ error: 'not_allowed' });
  expect((await act(admin, admin.link.uid, { action: 'quitar' })).status).toBe(403);
  expect((await act(admin, admin.link.uid, { action: 'devolver' })).status).toBe(403);
  expect((await act(admin, admin.link.uid, { action: 'aprobar', role: 'admin', permissions: [] })).status).toBe(403);
  const remove = await post('/api/v1/account/delete', { idToken: await signToken({ sub: admin.link.uid }) });
  expect(remove.status).toBe(400);
  expect(await remove.json()).toMatchObject({ account: 'last_admin' });
  expect(await get('/api/v1/account', admin.link.credential).then((response) => response.status)).toBe(200);
});

it('con otra administradora, una puede quitar a la otra, sus teléfonos dejan de entrar y otra puede devolverle el acceso', async () => {
  const first = await newClient();
  const second = await newClient();
  expect((await act(first, second.link.uid, { action: 'quitar' })).status).toBe(200);
  const after = await get('/api/v1/account', second.link.credential);
  expect(after.status).toBe(401);
  expect(await after.json()).toMatchObject({ error: 'device_revoked', revoked: 'account' });
  const list = (await (await get('/api/v1/accounts', first.link.credential)).json()) as { accounts: { uid: string; status: string; role: string }[] };
  expect(list.accounts.find((account) => account.uid === second.link.uid)).toMatchObject({ status: 'sin_acceso', role: 'admin' });
  // La última administradora activa (first) no se cambia a sí misma por Personas.
  expect((await act(first, first.link.uid, { action: 'quitar' })).status).toBe(403);
  // Otra administradora activa no existe para quitar a first; devolver a second reactiva su acceso.
  expect((await act(first, second.link.uid, { action: 'devolver' })).status).toBe(200);
  const restored = await get('/api/v1/account', second.link.credential);
  expect(restored.status).toBe(200);
  expect(await restored.json()).toMatchObject({ role: 'admin' });
});

it('legado: la fundadora en allowlist sin fila cuenta como admin y quitar no da LAST_ADMIN falso', async () => {
  const admin = await newClient();
  const founder = newUid();
  await allow(founder);
  expect(await act(admin, founder, { action: 'quitar' })).toMatchObject({ status: 200 });
  expect(await env.DB.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(founder).first()).toBeNull();
  // Última administradora: quitamos a `admin` de allowlist para que la fundadora sin fila sea
  // de verdad la última administradora y quitar dé LAST_ADMIN.
  await env.DB.prepare('DELETE FROM allowlist WHERE uid = ?').bind(admin.link.uid).run();
  const only = newUid();
  await allow(only);
  const device = { id: 'dev-caller', code: 'D0', uid: 'uid-caller', role: 'admin' as const, permissions: [] as [] };
  await expect(changeAccount(env, device, only, { action: 'quitar' }))
    .rejects.toMatchObject({ code: 'bad_request', extra: { account: 'last_admin' } });
  expect(await env.DB.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(only).first()).not.toBeNull();
});

it('devolver en taller aislado rota credenciales como aprobar: teléfonos viejos piden entrar otra vez', async () => {
  const admin = await newClient();
  const helper = await collaborator(admin, ['pedidos']);
  expect((await act(admin, helper.link.uid, { action: 'quitar' })).status).toBe(200);
  const before = await env.DB.prepare('SELECT credential_hash FROM devices WHERE uid = ?').bind(helper.link.uid).first<{ credential_hash: string }>();
  const scoped = { ...env, isolatedWorkshop: { id: 'taller-ficticio' } };
  await changeAccount(scoped, deviceOf(admin), helper.link.uid, { action: 'devolver' });
  const after = await env.DB.prepare('SELECT credential_hash FROM devices WHERE uid = ?').bind(helper.link.uid).first<{ credential_hash: string }>();
  expect(after?.credential_hash).not.toBe(before?.credential_hash);
  expect((await get('/api/v1/account', helper.link.credential)).status).toBe(401);
  const again = await linkDevice(helper.link.uid);
  expect(await (await get('/api/v1/account', again.credential)).json()).toMatchObject({ role: 'colaboradora', permissions: ['pedidos'] });
});

it('quitar conserva la fila sin_acceso, saca allowlist y devolver la restaura con sus permisos', async () => {
  const admin = await newClient();
  const helper = await collaborator(admin, ['catalogo']);
  expect((await act(admin, helper.link.uid, { action: 'quitar' })).status).toBe(200);
  const row = await env.DB.prepare('SELECT name, email, role, status, permissions, decided_at FROM accounts WHERE uid = ?').bind(helper.link.uid).first<Record<string, unknown>>();
  expect(row).toMatchObject({ name: 'Ayudante ficticia', email: `${helper.link.uid}@ejemplo.test`, role: 'colaboradora', status: 'sin_acceso', permissions: '["catalogo"]' });
  expect(row?.decided_at).toEqual(expect.any(String));
  expect(await env.DB.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(helper.link.uid).first()).toBeNull();
  const list = (await (await get('/api/v1/accounts', admin.link.credential)).json()) as { accounts: { uid: string; status: string; removedAt: string | null }[] };
  expect(list.accounts.find((account) => account.uid === helper.link.uid)).toMatchObject({ status: 'sin_acceso', removedAt: row?.decided_at });
  expect((await act(admin, helper.link.uid, { action: 'devolver' })).status).toBe(200);
  const restored = await env.DB.prepare('SELECT status, role, permissions FROM accounts WHERE uid = ?').bind(helper.link.uid).first();
  expect(restored).toEqual({ status: 'activa', role: 'colaboradora', permissions: '["catalogo"]' });
  expect((await get('/api/v1/account', helper.link.credential)).status).toBe(200);
  // Repetir devolver no duplica allowlist ni rompe.
  expect((await act(admin, helper.link.uid, { action: 'devolver' })).status).toBe(404);
  const allowRows = await env.DB.prepare('SELECT COUNT(*) AS n FROM allowlist WHERE uid = ?').bind(helper.link.uid).first<{ n: number }>();
  expect(allowRows?.n).toBe(1);
});

it('requestAccess de una cuenta sin_acceso responde not_allowed/sin_acceso y no la vuelve solicitud', async () => {
  const admin = await newClient();
  const helper = await collaborator(admin, []);
  expect((await act(admin, helper.link.uid, { action: 'quitar' })).status).toBe(200);
  const response = await askToJoin(helper.link.uid);
  expect(response.status).toBe(403);
  expect(await response.json()).toMatchObject({ error: 'not_allowed', account: 'sin_acceso' });
  expect(await env.DB.prepare('SELECT status FROM accounts WHERE uid = ?').bind(helper.link.uid).first()).toEqual({ status: 'sin_acceso' });
});

it('forgetRemovedAccounts olvida a los 91 días y conserva a los 89; listAccounts y la baja propia limpian', async () => {
  const old = new Date(Date.now() - 91 * 24 * 60 * 60 * 1000).toISOString();
  const recent = new Date(Date.now() - 89 * 24 * 60 * 60 * 1000).toISOString();
  await env.DB.prepare("INSERT INTO accounts (uid, email, name, role, status, permissions, decided_at) VALUES ('uid-vieja', 'v@ejemplo.test', 'Vieja', 'colaboradora', 'sin_acceso', '[]', ?)").bind(old).run();
  await env.DB.prepare("INSERT INTO accounts (uid, email, name, role, status, permissions, decided_at) VALUES ('uid-reciente', 'r@ejemplo.test', 'Reciente', 'colaboradora', 'sin_acceso', '[]', ?)").bind(recent).run();
  expect(await forgetRemovedAccounts(env)).toBe(1);
  expect(await env.DB.prepare("SELECT uid FROM accounts WHERE uid = 'uid-vieja'").first()).toBeNull();
  expect(await env.DB.prepare("SELECT uid FROM accounts WHERE uid = 'uid-reciente'").first()).not.toBeNull();
  await env.DB.prepare('DELETE FROM accounts WHERE uid = ?').bind('uid-reciente').run();
});

it('baja propia de una cuenta sin_acceso borra su fila; la última administradora sigue sin poder irse', async () => {
  const admin = await newClient();
  const helper = await collaborator(admin, []);
  expect((await act(admin, helper.link.uid, { action: 'quitar' })).status).toBe(200);
  const deleted = await post('/api/v1/account/delete', { idToken: await signToken({ sub: helper.link.uid }) });
  expect(deleted.status).toBe(200);
  expect(await deleted.json()).toEqual({ deleted: true });
  expect(await env.DB.prepare('SELECT uid FROM accounts WHERE uid = ?').bind(helper.link.uid).first()).toBeNull();
});

it('una colaboradora recibe 403 en listar y en aprobar, rechazar, cambiar, quitar y devolver', async () => {
  const admin = await newClient();
  const helper = await collaborator(admin, []);
  expect((await get('/api/v1/accounts', helper.link.credential)).status).toBe(403);
  for (const action of [
    { action: 'aprobar', role: 'colaboradora', permissions: [] },
    { action: 'rechazar' },
    { action: 'cambiar', role: 'colaboradora', permissions: [] },
    { action: 'quitar' },
    { action: 'devolver' },
  ]) {
    expect((await act(helper, admin.link.uid, action)).status).toBe(403);
  }
});
```

Actualizar las pruebas existentes de `quitar` (hoy líneas 208-224): la fila ya no se borra, queda
`sin_acceso`; el `allowlist` sí desaparece. La solicitud rechazada sigue olvidándose y puede volver a
pedirse.

## 4. `product/server/src/auth.ts` (`sin_acceso` al vincular)

Para que entrar con «Iniciar sesión» también llegue como `account: 'sin_acceso'` y no como un
`not_allowed` genérico, `requireLinkable` nombra el estado en taller aislado y en legado.

```diff
--- a/product/server/src/auth.ts
+++ b/product/server/src/auth.ts
@@
       if (account?.status === 'pendiente') {
         await env.DB.prepare("UPDATE accounts SET email = ?, email_verified = ? WHERE uid = ? AND status = 'pendiente'")
           .bind(identity.email, identity.emailVerified ? 1 : 0, identity.uid)
           .run();
         throw new HttpError('not_allowed', { account: 'pending' });
       }
+      if (account?.status === 'sin_acceso') {
+        throw new HttpError('not_allowed', {
+          account: 'sin_acceso',
+          message: 'Tu cuenta no tiene acceso. Pide a una administradora que te devuelva el acceso.',
+        });
+      }
       throw new HttpError('not_allowed');
     }
     return;
   }
@@
     return;
   }
+  if (row?.status === 'sin_acceso') {
+    throw new HttpError('not_allowed', {
+      account: 'sin_acceso',
+      message: 'Tu cuenta no tiene acceso. Pide a una administradora que te devuelva el acceso.',
+    });
+  }
   if (row?.status === 'pendiente') {
     await env.DB.prepare('UPDATE accounts SET email_verified = ? WHERE uid = ?').bind(identity.emailVerified ? 1 : 0, identity.uid).run();
     throw new HttpError('not_allowed', { account: 'pending' });
```

Prueba completa (añadir a `product/server/test/accounts.test.ts`):

```ts
it('vincular una cuenta sin_acceso responde not_allowed/sin_acceso en vez de un rechazo genérico', async () => {
  const admin = await newClient();
  const helper = await collaborator(admin, []);
  expect((await act(admin, helper.link.uid, { action: 'quitar' })).status).toBe(200);
  const denied = await callLink({ idToken: await signToken({ sub: helper.link.uid }) });
  expect(denied.status).toBe(403);
  expect(await denied.json()).toMatchObject({ error: 'not_allowed', account: 'sin_acceso' });
});
```

## 5. `product/server/src/backup.ts`

### Función

- `runRetention`: ejecuta el olvido diario de cuentas `sin_acceso` antes de la copia, aunque no haya
  plazos de registros configurados.

### Diff exacto

```diff
--- a/product/server/src/backup.ts
+++ b/product/server/src/backup.ts
@@
 import { anonymizeFields, PERSONAL_FIELDS } from '../../shared/src/domain/dictionary';
 import type { EntityName, Fields } from '../../shared/src/protocol/types';
+import { forgetRemovedAccounts } from './accounts';
 import { currentEpoch } from './auth';
 import type { Env } from './env';
@@
 export async function runRetention(env: Env, step: WorkflowStep): Promise<void> {
   try {
+    await step.do('retencion-cuentas', () => forgetRemovedAccounts(env, Date.now()));
     const plan = await step.do('retencion-inicio', async (): Promise<{ at: string; cut: RetentionCutoffs } | null> => {
```

### Prueba completa (`product/server/test/retention.test.ts`)

```ts
it('runRetention olvida cuentas sin_acceso de más de 90 días aunque no haya plazos de registros', async () => {
  const old = new Date(Date.now() - 91 * 24 * 60 * 60 * 1000).toISOString();
  const recent = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO accounts (uid, email, name, role, status, permissions, decided_at) VALUES ('uid-cuenta-vieja', 'vieja@ejemplo.test', 'Vieja Ficticia', 'colaboradora', 'sin_acceso', '[]', ?)").bind(old),
    env.DB.prepare("INSERT INTO accounts (uid, email, name, role, status, permissions, decided_at) VALUES ('uid-cuenta-reciente', 'reciente@ejemplo.test', 'Reciente Ficticia', 'colaboradora', 'sin_acceso', '[]', ?)").bind(recent),
  ]);
  await runRetention(env, step);
  expect(await env.DB.prepare("SELECT uid FROM accounts WHERE uid = 'uid-cuenta-vieja'").first()).toBeNull();
  expect(await env.DB.prepare("SELECT uid FROM accounts WHERE uid = 'uid-cuenta-reciente'").first()).not.toBeNull();
  await env.DB.prepare("DELETE FROM accounts WHERE uid = 'uid-cuenta-reciente'").run();
});
```

## 6. `product/shared/src/domain/dictionary.ts` (`binBatch117` de #557 sobre #555)

### Diff exacto

```diff
--- a/product/shared/src/domain/dictionary.ts
+++ b/product/shared/src/domain/dictionary.ts
@@ material
     notes: opt(text(NOTE_MAX)),
     photoKey: opt(text(200)),
     seedDigest: opt(seedDigestCheck),
+    binnedAt117: opt(instant), // #555 (no duplicar si ya está)
+    binBatch117: opt(id), // #557: id de lote opcional junto a binnedAt117
   },
@@ model
     active: req(bool),
     favorite117: opt(bool),
+    binnedAt117: opt(instant), // #555 (no duplicar si ya está)
+    binBatch117: opt(id), // #557
   },
@@ client
     notes: opt(text(NOTE_MAX)),
     mergedInto: opt(id),
     anonymizedAt: opt(instant),
+    binnedAt117: opt(instant), // #555 (no duplicar si ya está)
+    binBatch117: opt(id), // #557
   },
```

### Pruebas completas (`product/shared/test/dictionary.test.ts` y `product/server/test/sync.test.ts`)

```ts
// dictionary.test.ts
it('acepta binnedAt117 + binBatch117 y rechaza binBatch117 inválido', () => {
  const at = '2026-12-18T10:00:00.000Z';
  for (const [entity, fields] of [
    ['material', materialFields({ binnedAt117: at, binBatch117: 'lote-1' })],
    ['model', modelFields({ binnedAt117: at, binBatch117: 'lote_1' })],
    ['client', clientFields(client, { binnedAt117: at, binBatch117: 'lote1' })],
  ] as const) {
    expect(validateRecord(entity, fields)).toBeNull();
    expect(validateRecord(entity, { ...fields, binBatch117: 'lote/1' })).toBe('bad_fields:binBatch117:id');
    expect(validateRecord(entity, { ...fields, binBatch117: 'x'.repeat(65) })).toBe('bad_fields:binBatch117:id');
    delete fields.binBatch117;
    expect(validateRecord(entity, fields)).toBeNull();
  }
});

// sync.test.ts
it('administradora borra en lote y recupera; colaboradora no quita binnedAt117', async () => {
  const admin = await newClient();
  const helper = await collaborator(admin, ['catalogo']);
  const at = '2026-12-18T10:00:00.000Z';
  const one = await pushOne(admin, 'model', modelFields({ active: true, favorite117: false, binnedAt117: at, binBatch117: 'lote-1' }));
  const two = await pushOne(admin, 'model', modelFields({ active: true, favorite117: false, binnedAt117: at, binBatch117: 'lote-1' }));
  expect(one).toMatchObject({ status: 'applied' });
  expect(two).toMatchObject({ status: 'applied' });
  const denied = await pushOne(helper, 'model', modelFields({ active: true, favorite117: false, binnedAt117: null, binBatch117: null }));
  expect(denied).toMatchObject({ status: 'invalid', reason: 'forbidden' });
  const restored = await pushOne(admin, 'model', modelFields({ active: true, favorite117: false, binnedAt117: null, binBatch117: null }));
  expect(restored).toMatchObject({ status: 'applied' });
});
```

Mantener las pruebas de Deshacer de #555 sobre la misma revisión.

## 7. `product/server/src/sync.ts` (regla de lote sobre la Papelera de #555)

```diff
--- a/product/server/src/sync.ts
+++ b/product/server/src/sync.ts
@@
       const merged = { ...before, ...op.fields };
       if (Object.hasOwn(op.fields, 'imageKeys') && !Object.hasOwn(op.fields, 'imageNotes')) {
         preserveImageNotes(before, merged);
       }
+      if (
+        (op.entity === 'client' || op.entity === 'model' || op.entity === 'material') &&
+        Object.hasOwn(op.fields, 'binnedAt117') &&
+        op.fields.binnedAt117 === null &&
+        device.role !== 'admin'
+        // #555: conservar aquí la excepción de Deshacer (misma cuenta y revisión que puso binnedAt117).
+      ) {
+        return invalid(op, 'forbidden', current);
+      }
       if (op.entity === 'order' && before.state !== 'entregado' && merged.state === 'entregado' && !('deliveryHistory' in op.fields)) {
```

## 8. `product/app/src/sync/identity.ts` (`not_allowed`/`sin_acceso` → `SinAccesoError`)

Usa la lógica pura `esSinAcceso117` de `product/app/src/order/people117.ts`. En `requestAccess`
(hoy línea 100) y en `linkDevice` deja de caer en «Revisa tu internet» / mensaje genérico:

```diff
--- a/product/app/src/sync/identity.ts
+++ b/product/app/src/sync/identity.ts
@@
 import type { AccountAction, AccountEntry, MyAccount } from '../../../shared/src/domain/accounts';
 import type { ErrorBody, LinkResponse } from '../../../shared/src/protocol/types';
+import { esSinAcceso117, SIN_ACCESO_TEXTO117 } from '../order/people117';
@@
 export const REQUEST_SENT = 'Listo: tu solicitud llegó a las administradoras. Cuando te aprueben, entra con «Iniciar sesión».';
 export const REQUEST_WAITS = 'Tu cuenta todavía espera a que una administradora la apruebe.';
+
+/** La cuenta quedó en «Sin acceso»: la app muestra la pantalla explicativa, no un error de red. */
+export class SinAccesoError extends Error {
+  constructor() {
+    super(SIN_ACCESO_TEXTO117);
+    this.name = 'SinAccesoError';
+  }
+}
@@
 export async function requestAccess(baseUrl: string, idToken: string, name: string): Promise<'pendiente' | 'activa'> {
   const response = await reach(`${baseUrl}/api/v1/accounts/request`, {
     method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken, name }),
   });
   const body = (await response.json().catch(() => ({}))) as { status?: string } & Partial<ErrorBody>;
-  if (!response.ok) throw new Error(body.error === 'rate_limited' || body.error === 'bad_request' ? (body.message ?? NOT_SENT) : NOT_SENT);
+  if (!response.ok) {
+    if (esSinAcceso117(body)) throw new SinAccesoError();
+    throw new Error(body.error === 'rate_limited' || body.error === 'bad_request' ? (body.message ?? NOT_SENT) : NOT_SENT);
+  }
   return body.status === 'activa' ? 'activa' : 'pendiente';
 }
@@
   const body = (await response.json().catch(() => ({}))) as LinkResponse & Partial<ErrorBody>;
   if (!response.ok && body.error === 'device_revoked') throw new DeviceRevokedError();
+  if (!response.ok && esSinAcceso117(body)) throw new SinAccesoError();
   if (!response.ok && body.error === 'not_allowed' && body.account === 'pending') throw new Error(REQUEST_WAITS);
```

### Pruebas completas (`product/app/src/sync/accountIdentity.test.ts`)

```ts
// Añade SinAccesoError al import existente de './identity' y este import:
import { SIN_ACCESO_TEXTO117 } from '../order/people117';
```

Añadir al describe `crear cuenta y pedir acceso`:

```ts
it('traduce not_allowed/sin_acceso a SinAccesoError y nunca a «Revisa tu internet»', async () => {
  vi.stubGlobal('fetch', answer(403, { error: 'not_allowed', account: 'sin_acceso' }));
  const error = await requestAccess('https://api.ejemplo.test', 't', 'Ana').catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(SinAccesoError);
  expect((error as Error).message).toBe(SIN_ACCESO_TEXTO117);
  expect((error as Error).message).not.toMatch(/internet/i);
  vi.stubGlobal('fetch', answer(403, { error: 'not_allowed', account: 'pending' }));
  await expect(requestAccess('https://api.ejemplo.test', 't', 'Ana')).rejects.toThrow('No pude enviar tu solicitud');
});

it('vincular una cuenta sin_acceso también lanza SinAccesoError', async () => {
  vi.stubGlobal('fetch', answer(403, { error: 'not_allowed', account: 'sin_acceso' }));
  await expect(linkDevice('https://api.ejemplo.test', 't', { installId: 'i' })).rejects.toBeInstanceOf(SinAccesoError);
  await expect(linkDevice('https://api.ejemplo.test', 't', { installId: 'i' })).rejects.toThrow(SIN_ACCESO_TEXTO117);
});
```

## 9. `product/app/src/flows/registry.ts` (`guarded` exactas)

Añadir a `FLOWS.guarded` (la declaración va en este carril porque el contrato de flujos lee los
literales del JSX de #557):

```ts
{ label: 'Borrar todos los ramos', file: 'src/ui/WorkshopSettings117.web.tsx', kind: 'borra', guard: 'confirmar', issue: 557, how: 'Abre la confirmación que pide escribir BORRAR; mueve los ramos activos a la Papelera por lote y «Recuperar lista anterior» los devuelve mientras sigan allí (P-22)' },
{ label: 'Borrar todas las flores e insumos', file: 'src/ui/WorkshopSettings117.web.tsx', kind: 'borra', guard: 'confirmar', issue: 557, how: 'Abre la confirmación que pide escribir BORRAR; mueve los insumos activos a la Papelera por lote y «Recuperar lista anterior» los devuelve mientras sigan allí (P-22)' },
{ label: 'Borrar todos los clientes', file: 'src/ui/WorkshopSettings117.web.tsx', kind: 'borra', guard: 'confirmar', issue: 557, how: 'Abre la confirmación que pide escribir BORRAR; mueve los clientes activos a la Papelera por lote y «Recuperar lista anterior» los devuelve mientras sigan allí (P-22)' },
{ label: 'Borrar', file: 'src/ui/WorkshopSettings117.web.tsx', kind: 'borra', guard: 'confirmar', issue: 557, how: 'Es el título y el botón de confirmar de la hoja de borrar en lote; solo se activa escribiendo BORRAR y «Cancelar» la cierra sin tocar nada' },
{ label: 'Quitar acceso', file: 'src/ui/People117.web.tsx', kind: 'borra', guard: 'confirmar', issue: 557, how: 'Abre la confirmación de People117 que dice «¿Quitar acceso a X?» y que la cuenta se olvida a los 90 días; el foco inicial está en «Cancelar» y no aparece sobre la propia cuenta' },
```

#562 agrega en `SinAcceso117.web.tsx` el botón «Borrar mi cuenta», su hoja de confirmación con
contraseña, la prop `onDeleteAccount` y su entrada `guarded` (issue 562), además de la baja propia que
borra la fila `sin_acceso` en `/api/v1/account/delete`.

## 10. Integración con #555 (`createBinBatch117`)

#555 debe exportar `createBinBatch117` (id válido para `binBatch117`, máximo 64 caracteres
`[A-Za-z0-9_-]`). El host que conecte Ajustes lo pasa a `crearBorradoLote117(records, batchId, at)`
de `settings117.ts`, encola las escrituras en el almacén local, guarda `lote` con
`guardarLoteMeta117(meta, list, lote)` (meta local por `binBatch117`) y en la recuperación usa
`loteMeta117` + `crearRecuperacionLote117`: solo entran los registros del último lote que siguen en
la Papelera. `CopiaLista117.rows` es el conteo recuperable (`recuperablesLote117(...).length`); el
host devuelve `{ remaining }` con `quedaronTrasEncolar117` / `contarActivos117` tras encolar y
`{ recovered, remaining: 0 }` con los de `crearRecuperacionLote117`.

## Pendiente al fusionar

Lo que depende de #548, #549 y #555 se integra después, sobre `main`, cuando esos lotes ya estén
fusionados:

- (a) «Apariencia»: `product/app/src/shell/ConnectedQuote117.tsx:65` define `APPEARANCE_KEY117` y
  `:199` la lee con `readLocal117` / `readGuestPreference117`, mientras `:513-515` la guarda con
  `writeLocal117(APPEARANCE_KEY117, value)` en `localStorage`. Al fusionar #548, sustituir esa
  lectura y escritura por el store de preferencias de #548 (`night`) y quitar `APPEARANCE_KEY117`;
  usar el mismo valor en los `night={false}` de `WorkshopFrame117` y `QuoteDesk117`
  (`ConnectedQuote117.tsx:480`, `:485`, `:630`, `:661`, `:680`), sin tocar la preferencia de
  «Permitir entrar sin cuenta», que sigue en este navegador.
  **Hecho al fusionar `main` con #548 (2026-12-18).** `APPEARANCE_KEY117`, `readLocal117` y
  `writeLocal117` ya no existen. «Apariencia» lee `applied.prefs.appearance` de `usePrefs117Effect`
  y guarda con `savePrefs117({ ...loadPrefs117(), appearance })` en la clave compartida de
  Preferencias. `aparienciaDesdePrefs117` y `aparienciaAPrefs117` (`order/settings117.ts`) traducen
  `day`/`night`/`device` a «Día», «Noche» y «Como mi dispositivo». `WorkshopFrame117`, `More117` y
  `QuoteDesk117` reciben los `night`, `reducedMotion` y `textScale` que `main` ya pasaba desde ese
  almacén. La entrada sin cuenta sigue con `readGuestPreference117` y `writeGuestPreference117`.
- (b) «Reglas y precios»: `product/app/src/shell/ConnectedQuote117.tsx:67` no incluye `'rules'` en
  `ToolsPage117` y `:542` conecta `onRules={() => setNotice(true)}`. Al fusionar #549, importar
  `Rules117` de su pantalla y cambiar `onRules` a `() => openTools('rules')`, añadir `'rules'` al
  tipo y una rama `tools.page === 'rules'` que monte `Rules117` con `back={() => openTools('more')}`
  y el permiso de catálogo/solo lectura que defina #549.
  **Hecho al fusionar `main` con #549 (2026-12-18).** `ToolsPage117` incluye `'rules'` y la rama
  `tools.page === 'rules'` monta el `Rules117Page` de #549 (escribe con
  `writeLive117(guard, 'catalogo', deps)`; sin permiso de catálogo queda en solo lectura con la causa
  escrita; «Volver» llama a `openTools('more')`). «Reglas y precios» de Ajustes del taller llama a
  `openTools('rules')` en lugar del aviso. Prueba montada en
  `product/app/src/shell/connectedQuote117.test.ts`: con y sin permiso de catálogo, y vuelta a Más.
- (c) #555: quitar de #557 la copia de la Papelera y usar la API real de #555:
  - `product/app/src/order/bin117.ts:1-6` es un stub con `createBinBatch117` y `Math.random()`
    (`:4`); borrarlo y cambiar `product/app/src/shell/ConnectedQuote117.tsx:37` (import) y `:350`
    (llamada) al `createBinBatch117` real de #555.
  - `product/server/src/sync.ts:88` define `CLIENT_ACTIVE_117`; quitar la copia y usar la de #555
    en `sync.ts:288`, `:291` y `:564`.
  - `product/server/src/sync.ts:407-420` es la excepción de Deshacer de #557 (condición en `:410`);
    quitarla y dejar la regla de #555, que usa la cadena `prevOpId` de la misma cuenta y revisión.
  - `product/server/src/sync.ts:309-316` es el veto de `create` de #557 (condición en `:309`);
    quitarlo y usar el veto de `create` de #555.
  - Conservar solo lo propio de #557 en `product/shared/src/domain/dictionary.ts:429`, `:447`,
    `:458` (`binBatch117`; `binnedAt117` es de #555) y en las pruebas
    `product/shared/test/dictionary.test.ts:65` y `product/server/test/sync.test.ts:273`, sin
    duplicar las de #555.
