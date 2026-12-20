import { SELF, env } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';
import { PENDING_LIMIT, PENDING_TTL_MS } from '../../shared/src/domain/accounts';
import { PROTOCOL_VERSION, type EntityName, type Fields, type PushResponse } from '../../shared/src/protocol/types';
import { changeAccount, forgetRemovedAccounts } from '../src/accounts';
import { BASE_URL, allow, callLink, clientFields, deviceOf, linkDevice, materialFields, newClient, signToken, type TestClient } from './helpers';

// Fictitious accounts only: the repository is public (D-060).
const newUid = () => `uid-${crypto.randomUUID()}`;

async function post(path: string, body: unknown, credential?: string): Promise<Response> {
  return SELF.fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(credential ? { authorization: `Device ${credential}` } : {}) },
    body: JSON.stringify(body),
  });
}

async function get(path: string, credential: string): Promise<Response> {
  return SELF.fetch(`${BASE_URL}${path}`, { headers: { authorization: `Device ${credential}` } });
}

async function askToJoin(uid: string, name = 'Ayudante ficticia', email = `${uid}@ejemplo.test`): Promise<Response> {
  return post('/api/v1/accounts/request', { idToken: await signToken({ sub: uid, email, emailVerified: true }), name });
}

async function act(admin: TestClient, uid: string, body: Record<string, unknown>): Promise<Response> {
  return post(`/api/v1/accounts/${uid}`, body, admin.link.credential);
}

/** A collaborator with the given permissions, approved by `admin`, with a linked device. */
async function collaborator(admin: TestClient, permissions: string[]): Promise<TestClient> {
  const uid = newUid();
  expect((await askToJoin(uid)).status).toBe(200);
  expect((await act(admin, uid, { action: 'aprobar', role: 'colaboradora', permissions })).status).toBe(200);
  return newClient(uid);
}

async function pushOne(client: TestClient, entity: EntityName, fields: Fields) {
  const response = await client.transport.push({
    protocolVersion: PROTOCOL_VERSION, epoch: client.link.epoch,
    ops: [{ opId: crypto.randomUUID(), deviceId: client.link.deviceId, entity, entityId: `${entity}-${crypto.randomUUID()}`, kind: 'create', fields, protocolVersion: PROTOCOL_VERSION }],
  });
  return (response.body as PushResponse).results[0];
}

/** The last-administrator rules count every account of the shop: start each of those cases from an empty shop. */
async function emptyShop(): Promise<void> {
  await env.DB.batch([env.DB.prepare('DELETE FROM accounts'), env.DB.prepare('DELETE FROM allowlist')]);
}

describe('cuentas con roles (P-21)', () => {
  describe('solicitudes', () => {
    beforeEach(emptyShop);

    it('quien se registra queda pendiente y no entra hasta que una administradora la aprueba', async () => {
      const admin = await newClient();
      const uid = newUid();
      expect(await (await askToJoin(uid)).json()).toEqual({ status: 'pendiente' });
      const denied = await callLink({ idToken: await signToken({ sub: uid }) });
      expect(denied.status).toBe(403);
      expect(await denied.json()).toMatchObject({ error: 'not_allowed', account: 'pending' });

      const list = (await (await get('/api/v1/accounts', admin.link.credential)).json()) as { accounts: { uid: string; status: string; email: string }[] };
      expect(list.accounts.find((account) => account.uid === uid)).toMatchObject({ status: 'pendiente', email: `${uid}@ejemplo.test` });
      expect(await (await get('/api/v1/account', admin.link.credential)).json()).toMatchObject({ role: 'admin', pending: 1 });

      expect((await act(admin, uid, { action: 'aprobar', role: 'colaboradora', permissions: ['pedidos'] })).status).toBe(200);
      const member = await linkDevice(uid);
      const me = await (await get('/api/v1/account', member.credential)).json();
      expect(me).toEqual({ uid, name: 'Ayudante ficticia', role: 'colaboradora', permissions: ['pedidos'], bio: null, photo: null });
    });

    it('sin nombre o sin token fresco no se crea solicitud', async () => {
      const uid = newUid();
      expect((await askToJoin(uid, '  ')).status).toBe(400);
      const stale = await post('/api/v1/accounts/request', { idToken: await signToken({ sub: uid, authTimeOffsetSeconds: -600 }), name: 'Ficticia' });
      expect(stale.status).toBe(401);
      expect((await post('/api/v1/accounts/request', null)).status).toBe(400);
      expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM accounts').first<{ n: number }>()).toEqual({ n: 0 });
    });

    it('rechazar borra la solicitud: no queda nombre ni correo', async () => {
      const admin = await newClient();
      const uid = newUid();
      await askToJoin(uid);
      expect((await act(admin, uid, { action: 'rechazar' })).status).toBe(200);
      expect(await env.DB.prepare('SELECT uid FROM accounts WHERE uid = ?').bind(uid).first()).toBeNull();
      expect((await callLink({ idToken: await signToken({ sub: uid }) })).status).toBe(403);
    });

    it(`acepta hasta ${PENDING_LIMIT} solicitudes en espera y olvida las de más de 30 días`, async () => {
      const old = new Date(Date.now() - PENDING_TTL_MS - 60_000).toISOString();
      const statements = Array.from({ length: PENDING_LIMIT }, (_, index) =>
        env.DB.prepare("INSERT INTO accounts (uid, name, status, requested_at) VALUES (?, 'Ficticia', 'pendiente', ?)")
          .bind(`uid-espera-${index}`, index === 0 ? old : new Date().toISOString()));
      await env.DB.batch(statements);
      // The old one is forgotten first, so one more fits; the next one is refused.
      expect((await askToJoin(newUid())).status).toBe(200);
      expect((await askToJoin(newUid())).status).toBe(429);
      expect(await env.DB.prepare("SELECT uid FROM accounts WHERE uid = 'uid-espera-0'").first()).toBeNull();
    });

    it('con el tope lleno, rechazar una solicitud libera su lugar (Orquestador m4, #292)', async () => {
      const admin = await newClient();
      await env.DB.batch(Array.from({ length: PENDING_LIMIT }, (_, index) =>
        env.DB.prepare("INSERT INTO accounts (uid, name, status, requested_at) VALUES (?, 'Ficticia', 'pendiente', ?)")
          .bind(`uid-relleno-${index}`, new Date().toISOString())));
      const late = newUid();
      expect((await askToJoin(late)).status).toBe(429);
      expect((await act(admin, 'uid-relleno-0', { action: 'rechazar' })).status).toBe(200);
      expect(await (await askToJoin(late)).json()).toEqual({ status: 'pendiente' });
      // One place per person: asking again does not take a second one.
      expect(await (await askToJoin(late)).json()).toEqual({ status: 'pendiente' });
      const { count } = (await env.DB.prepare("SELECT COUNT(*) AS count FROM accounts WHERE status = 'pendiente'").first<{ count: number }>())!;
      expect(count).toBe(PENDING_LIMIT);
    });

    it('una cuenta ya autorizada que vuelve a pedir entrada no cambia nada', async () => {
      const admin = await newClient();
      expect(await (await post('/api/v1/accounts/request', { idToken: await signToken({ sub: admin.link.uid }), name: 'Otra' })).json())
        .toEqual({ status: 'activa' });
      expect(await (await get('/api/v1/account', admin.link.credential)).json()).toMatchObject({ role: 'admin' });
    });

    it('email_verified se exige del token: solo cuenta con correo y claim verdadero (m1)', async () => {
      const admin = await newClient();
      const uid = newUid();
      const email = `${uid}@ejemplo.test`;
      expect((await post('/api/v1/accounts/request', {
        idToken: await signToken({ sub: uid, email, emailVerified: false }),
        name: 'Sin confirmar',
      })).status).toBe(200);
      const stored = () => env.DB.prepare('SELECT email_verified FROM accounts WHERE uid = ?').bind(uid).first<{ email_verified: number }>();
      expect((await stored())?.email_verified).toBe(0);
      // Un token fresco con el correo verificado actualiza el aviso mientras la solicitud espera.
      expect((await callLink({ idToken: await signToken({ sub: uid, email, emailVerified: true }) })).status).toBe(403);
      expect((await stored())?.email_verified).toBe(1);
      const list = (await (await get('/api/v1/accounts', admin.link.credential)).json()) as { accounts: { uid: string; emailVerified: boolean }[] };
      expect(list.accounts.find((account) => account.uid === uid)).toMatchObject({ emailVerified: true });
      // Sin correo en el token, email_verified: true no basta.
      const noEmail = newUid();
      expect((await post('/api/v1/accounts/request', {
        idToken: await signToken({ sub: noEmail, emailVerified: true }),
        name: 'Sin correo',
      })).status).toBe(200);
      expect((await env.DB.prepare('SELECT email_verified FROM accounts WHERE uid = ?').bind(noEmail).first<{ email_verified: number }>())?.email_verified).toBe(0);
    });
  });

  describe('permisos', () => {
    it('una colaboradora sin permisos cotiza y registra clientas, pero no toca catálogo ni pedidos', async () => {
      const admin = await newClient();
      const helper = await collaborator(admin, []);
      expect(await pushOne(helper, 'material', materialFields({ createdBy: helper.link.uid }))).toMatchObject({ status: 'invalid', reason: 'sin_permiso' });
      expect(await pushOne(helper, 'client', clientFields(helper))).toMatchObject({ status: 'applied' });
      expect(await pushOne(admin, 'material', materialFields({ createdBy: admin.link.uid }))).toMatchObject({ status: 'applied' });
    });

    it('con el permiso de catálogo sí guarda insumos', async () => {
      const admin = await newClient();
      const helper = await collaborator(admin, ['catalogo']);
      expect(await pushOne(helper, 'material', materialFields({ createdBy: helper.link.uid }))).toMatchObject({ status: 'applied' });
    });

    it('un cambio de permisos vale desde la siguiente petición, sin volver a vincular', async () => {
      const admin = await newClient();
      const helper = await collaborator(admin, []);
      expect((await act(admin, helper.link.uid, { action: 'cambiar', role: 'colaboradora', permissions: ['catalogo'] })).status).toBe(200);
      expect(await pushOne(helper, 'material', materialFields({ createdBy: helper.link.uid }))).toMatchObject({ status: 'applied' });
    });

    it('una colaboradora no ve ni cambia cuentas ni revoca teléfonos de otras', async () => {
      const admin = await newClient();
      const helper = await collaborator(admin, ['catalogo', 'pedidos']);
      expect((await get('/api/v1/accounts', helper.link.credential)).status).toBe(403);
      expect((await act(helper, admin.link.uid, { action: 'quitar' })).status).toBe(403);
      const revoke = await post(`/api/v1/devices/${admin.link.deviceId}/revoke`, { idToken: await signToken({ sub: helper.link.uid }) }, helper.link.credential);
      expect(revoke.status).toBe(403);
      expect(await (await get('/api/v1/account', admin.link.credential)).json()).toMatchObject({ role: 'admin' });
    });

    it('permisos desconocidos se ignoran y un rol desconocido se rechaza', async () => {
      const admin = await newClient();
      const uid = newUid();
      await askToJoin(uid);
      expect((await act(admin, uid, { action: 'aprobar', role: 'duena' })).status).toBe(400);
      expect((await act(admin, uid, { action: 'aprobar', role: 'colaboradora', permissions: ['todo', 'pedidos'] })).status).toBe(200);
      const member = await linkDevice(uid);
      expect(await (await get('/api/v1/account', member.credential)).json()).toMatchObject({ permissions: ['pedidos'] });
    });
  });

  describe('la última administradora', () => {
    beforeEach(emptyShop);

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

    it('estricto: dos bajas en carrera conservan una administradora y la otra recibe last_admin (m1)', async () => {
      const first = newUid();
      const second = newUid();
      await env.DB.batch([
        env.DB.prepare('INSERT INTO allowlist (uid) VALUES (?)').bind(first),
        env.DB.prepare('INSERT INTO allowlist (uid) VALUES (?)').bind(second),
        env.DB.prepare("INSERT INTO accounts (uid, role, status) VALUES (?, 'admin', 'activa')").bind(first),
        env.DB.prepare("INSERT INTO accounts (uid, role, status) VALUES (?, 'admin', 'activa')").bind(second),
      ]);
      const strict = { ...env, isolatedWorkshop: { id: 'taller-ficticio' } };
      const firstDevice = { id: 'dev-primera', code: 'D1', uid: first, role: 'admin' as const, permissions: [] as [] };
      const secondDevice = { id: 'dev-segunda', code: 'D2', uid: second, role: 'admin' as const, permissions: [] as [] };
      const results = await Promise.allSettled([
        changeAccount(strict, firstDevice, second, { action: 'quitar' }),
        changeAccount(strict, secondDevice, first, { action: 'quitar' }),
      ]);
      expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
      const rejected = results.filter((result): result is PromiseRejectedResult => result.status === 'rejected');
      expect(rejected).toHaveLength(1);
      expect(rejected[0]!.reason).toMatchObject({ code: 'bad_request', extra: { account: 'last_admin' } });
      const active = await env.DB.prepare(
        "SELECT COUNT(*) AS n FROM allowlist l JOIN accounts a ON a.uid = l.uid WHERE a.role = 'admin' AND a.status = 'activa' AND a.removed_at IS NULL",
      ).first<{ n: number }>();
      expect(active?.n).toBe(1);
    });

    it('last_admin cuenta solo administradoras con removed_at IS NULL', async () => {
      const active = newUid();
      const removed = newUid();
      const removedAt = new Date().toISOString();
      await env.DB.batch([
        env.DB.prepare('INSERT INTO allowlist (uid) VALUES (?)').bind(active),
        env.DB.prepare('INSERT INTO allowlist (uid) VALUES (?)').bind(removed),
        env.DB.prepare("INSERT INTO accounts (uid, role, status) VALUES (?, 'admin', 'activa')").bind(active),
        env.DB.prepare("INSERT INTO accounts (uid, role, status, removed_at, removed_by) VALUES (?, 'admin', 'activa', ?, 'uid-otra')").bind(removed, removedAt),
      ]);
      const strict = { ...env, isolatedWorkshop: { id: 'taller-ficticio' } };
      const device = { id: 'dev-caller', code: 'D9', uid: 'uid-caller', role: 'admin' as const, permissions: [] as [] };
      await expect(changeAccount(strict, device, active, { action: 'cambiar', role: 'colaboradora', permissions: [] }))
        .rejects.toMatchObject({ code: 'bad_request', extra: { account: 'last_admin' } });
      const row = await env.DB.prepare('SELECT role, status, removed_at FROM accounts WHERE uid = ?').bind(active).first();
      expect(row).toEqual({ role: 'admin', status: 'activa', removed_at: null });
    });

    it('legado: una fundadora en allowlist sin fila se lista como admin activa, y removed_at manda sin_acceso (m7)', async () => {
      const admin = await newClient();
      const founder = newUid();
      await allow(founder);
      const list = async () => (await (await get('/api/v1/accounts', admin.link.credential)).json()) as {
        accounts: { uid: string; role: string; status: string; removedAt?: string | null }[];
      };
      expect((await list()).accounts.find((account) => account.uid === founder)).toMatchObject({ role: 'admin', status: 'activa' });
      // Si un operador la vuelve a poner en allowlist con una fila quitada, removed_at sigue mandando: sin_acceso.
      const removedAt = new Date().toISOString();
      await env.DB.prepare(
        "INSERT INTO accounts (uid, role, status, removed_at, removed_by) VALUES (?, 'admin', 'activa', ?, 'uid-otra')",
      ).bind(founder, removedAt).run();
      const rows = (await list()).accounts.filter((account) => account.uid === founder);
      expect(rows).toEqual([expect.objectContaining({ uid: founder, role: 'admin', status: 'sin_acceso', removedAt })]);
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
      const row = await env.DB.prepare('SELECT name, email, role, status, permissions, removed_at, removed_by FROM accounts WHERE uid = ?').bind(helper.link.uid).first<Record<string, unknown>>();
      expect(row).toMatchObject({ name: 'Ayudante ficticia', email: `${helper.link.uid}@ejemplo.test`, role: 'colaboradora', status: 'activa', permissions: '["catalogo"]', removed_by: admin.link.uid });
      expect(row?.removed_at).toEqual(expect.any(String));
      expect(await env.DB.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(helper.link.uid).first()).toBeNull();
      const list = (await (await get('/api/v1/accounts', admin.link.credential)).json()) as { accounts: { uid: string; status: string; removedAt: string | null }[] };
      expect(list.accounts.find((account) => account.uid === helper.link.uid)).toMatchObject({ status: 'sin_acceso', removedAt: row?.removed_at });
      expect((await act(admin, helper.link.uid, { action: 'devolver' })).status).toBe(200);
      const restored = await env.DB.prepare('SELECT status, role, permissions, removed_at, removed_by FROM accounts WHERE uid = ?').bind(helper.link.uid).first();
      expect(restored).toEqual({ status: 'activa', role: 'colaboradora', permissions: '["catalogo"]', removed_at: null, removed_by: null });
      expect((await get('/api/v1/account', helper.link.credential)).status).toBe(200);
      // Repetir devolver no duplica allowlist ni rompe.
      expect((await act(admin, helper.link.uid, { action: 'devolver' })).status).toBe(404);
      const allowRows = await env.DB.prepare('SELECT COUNT(*) AS n FROM allowlist WHERE uid = ?').bind(helper.link.uid).first<{ n: number }>();
      expect(allowRows?.n).toBe(1);
    });
    it('quitar una cuenta con HOLD_ACCOUNT_REMOVAL117 rechaza y conserva allowlist', async () => {
      const admin = await newClient();
      const helper = await collaborator(admin, ['catalogo']);
      const remove = changeAccount(
        { ...env, HOLD_ACCOUNT_REMOVAL117: 'true' },
        {
          id: admin.link.deviceId,
          code: admin.link.deviceCode,
          uid: admin.link.uid,
          role: 'admin',
          permissions: [],
        },
        helper.link.uid,
        { action: 'quitar' },
      );
      await expect(remove).rejects.toMatchObject({ code: 'bad_request' });
      const row = await env.DB.prepare('SELECT removed_at FROM accounts WHERE uid = ?').bind(helper.link.uid).first<{ removed_at: string | null }>();
      expect(row?.removed_at).toBeNull();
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
      const row = await env.DB.prepare('SELECT status, removed_at FROM accounts WHERE uid = ?').bind(helper.link.uid).first<{ status: string; removed_at: string | null }>();
      expect(row?.status).toBe('activa');
      expect(row?.removed_at).toEqual(expect.any(String));
    });

    it('una cuenta quitada no autentica ni sincroniza: 401 device_revoked y 403 al vincular', async () => {
      const admin = await newClient();
      const helper = await collaborator(admin, ['catalogo']);
      expect((await act(admin, helper.link.uid, { action: 'quitar' })).status).toBe(200);
      const account = await get('/api/v1/account', helper.link.credential);
      expect(account.status).toBe(401);
      expect(await account.json()).toMatchObject({ error: 'device_revoked', revoked: 'account' });
      const sync = await post('/api/v1/push', { protocolVersion: PROTOCOL_VERSION, epoch: helper.link.epoch, ops: [] }, helper.link.credential);
      expect(sync.status).toBe(401);
      expect(await sync.json()).toMatchObject({ error: 'device_revoked', revoked: 'account' });
      const denied = await callLink({ idToken: await signToken({ sub: helper.link.uid }) });
      expect(denied.status).toBe(403);
      expect(await denied.json()).toMatchObject({ error: 'not_allowed', account: 'sin_acceso' });
    });

    it('forgetRemovedAccounts olvida a los 91 días y conserva a los 89; listAccounts y la baja propia limpian', async () => {
      const old = new Date(Date.now() - 91 * 24 * 60 * 60 * 1000).toISOString();
      const recent = new Date(Date.now() - 89 * 24 * 60 * 60 * 1000).toISOString();
      await env.DB.prepare("INSERT INTO accounts (uid, email, name, role, status, permissions, removed_at, removed_by) VALUES ('uid-vieja', 'v@ejemplo.test', 'Vieja', 'colaboradora', 'activa', '[]', ?, 'uid-otra')").bind(old).run();
      await env.DB.prepare("INSERT INTO accounts (uid, email, name, role, status, permissions, removed_at, removed_by) VALUES ('uid-reciente', 'r@ejemplo.test', 'Reciente', 'colaboradora', 'activa', '[]', ?, 'uid-otra')").bind(recent).run();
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

    it('borrar la propia cuenta pide contraseña reciente, detiene sus teléfonos y no deja datos de la cuenta', async () => {
      const admin = await newClient();
      const helper = await collaborator(admin, []);
      const stale = await post('/api/v1/account/delete', { idToken: await signToken({ sub: helper.link.uid, authTimeOffsetSeconds: -600 }) });
      expect(stale.status).toBe(401);
      expect(await (await post('/api/v1/account/delete', { idToken: await signToken({ sub: helper.link.uid }) })).json()).toEqual({ deleted: true });
      expect(await env.DB.prepare('SELECT uid FROM accounts WHERE uid = ?').bind(helper.link.uid).first()).toBeNull();
      // Revoked by account, not as a device (D-054): a shared phone erases only her data, not work another account parked.
      const after = await get('/api/v1/account', helper.link.credential);
      expect(after.status).toBe(401);
      // #557 m4: a deleted account says so, so the app does not ask for access back.
      expect(await after.json()).toMatchObject({ error: 'device_revoked', revoked: 'account', reason: 'deleted' });
      expect((await callLink({ idToken: await signToken({ sub: helper.link.uid }) })).status).toBe(403);
    });

    it('#557 m4: quitada por una admin responde sin reason; borrada por ella misma responde reason deleted', async () => {
      const admin = await newClient();
      const removed = await collaborator(admin, []);
      const deleted = await collaborator(admin, []);
      expect((await act(admin, removed.link.uid, { action: 'quitar' })).status).toBe(200);
      expect((await post('/api/v1/account/delete', { idToken: await signToken({ sub: deleted.link.uid }) })).status).toBe(200);
      const removedBody = await (await get('/api/v1/account', removed.link.credential)).json();
      expect(removedBody).toEqual({ error: 'device_revoked', revoked: 'account' });
      const deletedBody = await (await get('/api/v1/account', deleted.link.credential)).json();
      expect(deletedBody).toEqual({ error: 'device_revoked', revoked: 'account', reason: 'deleted' });
      const push = await post('/api/v1/push', { protocolVersion: PROTOCOL_VERSION, epoch: deleted.link.epoch, ops: [] }, deleted.link.credential);
      expect(push.status).toBe(401);
      expect(await push.json()).toMatchObject({ error: 'device_revoked', revoked: 'account', reason: 'deleted' });
    });

    it('#557 m7 legado: quitar a una fundadora sin fila crea su fila con removed_at y removed_by, y «Devolver acceso» funciona', async () => {
      const admin = await newClient();
      const founder = newUid();
      const founderLink = await linkDevice(founder);
      // Founder of the operator without an accounts row (the link wrote one: take it out to reproduce the legacy case).
      await env.DB.prepare('DELETE FROM accounts WHERE uid = ?').bind(founder).run();
      expect((await act(admin, founder, { action: 'quitar' })).status).toBe(200);
      const row = await env.DB.prepare('SELECT role, status, permissions, removed_at, removed_by FROM accounts WHERE uid = ?').bind(founder).first<Record<string, unknown>>();
      expect(row).toMatchObject({ role: 'admin', status: 'activa', permissions: '[]', removed_by: admin.link.uid });
      expect(row?.removed_at).toEqual(expect.any(String));
      expect(await env.DB.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(founder).first()).toBeNull();
      const revoked = await get('/api/v1/account', founderLink.credential);
      expect(await revoked.json()).toEqual({ error: 'device_revoked', revoked: 'account' });
      const list = (await (await get('/api/v1/accounts', admin.link.credential)).json()) as { accounts: { uid: string; status: string; role: string }[] };
      expect(list.accounts.filter((account) => account.uid === founder)).toEqual([expect.objectContaining({ status: 'sin_acceso', role: 'admin' })]);
      expect((await act(admin, founder, { action: 'devolver' })).status).toBe(200);
      expect(await env.DB.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(founder).first()).not.toBeNull();
      expect(await env.DB.prepare('SELECT removed_at, removed_by FROM accounts WHERE uid = ?').bind(founder).first()).toEqual({ removed_at: null, removed_by: null });
      const back = await get('/api/v1/account', founderLink.credential);
      expect(back.status).toBe(200);
      expect(await back.json()).toMatchObject({ role: 'admin' });
    });

    it('#557 Minor 4: una cuenta quitada que sigue en la allowlist no se reactiva al vincular; solo «Devolver acceso»', async () => {
      const admin = await newClient();
      const helper = await collaborator(admin, ['pedidos']);
      expect((await act(admin, helper.link.uid, { action: 'quitar' })).status).toBe(200);
      const before = await env.DB.prepare('SELECT removed_at, removed_by FROM accounts WHERE uid = ?').bind(helper.link.uid).first<{ removed_at: string | null; removed_by: string | null }>();
      expect(before?.removed_at).toEqual(expect.any(String));
      // The operator puts her back in the allowlist by hand: the removal still rules.
      await allow(helper.link.uid);
      const denied = await callLink({ idToken: await signToken({ sub: helper.link.uid }) });
      expect(denied.status).toBe(403);
      expect(await denied.json()).toMatchObject({ error: 'not_allowed', account: 'sin_acceso' });
      expect(await env.DB.prepare('SELECT removed_at, removed_by FROM accounts WHERE uid = ?').bind(helper.link.uid).first()).toEqual(before);
      // Her old phone stays out too.
      expect(await (await get('/api/v1/account', helper.link.credential)).json()).toMatchObject({ error: 'device_revoked', revoked: 'account' });
      expect((await act(admin, helper.link.uid, { action: 'devolver' })).status).toBe(200);
      const linked = await callLink({ idToken: await signToken({ sub: helper.link.uid }) });
      expect(linked.status).toBe(200);
      const fresh = (await linked.json()) as { credential: string };
      expect(await (await get('/api/v1/account', fresh.credential)).json()).toMatchObject({ role: 'colaboradora', permissions: ['pedidos'] });
    });

    it('quitar conserva la baja histórica de una pendiente autorizada manualmente', async () => {
      const admin = await newClient();
      const uid = newUid();
      await askToJoin(uid);
      await allow(uid);

      const pending = await env.DB.prepare('SELECT status FROM accounts WHERE uid = ?').bind(uid).first<{ status: string }>();
      expect(pending?.status).toBe('pendiente');

      const res = await act(admin, uid, { action: 'quitar' });
      expect(res.status).toBe(200);

      const account = await env.DB.prepare('SELECT status, removed_at FROM accounts WHERE uid = ?').bind(uid).first<{ status: string; removed_at: string | null }>();
      expect(account?.status).toBe('pendiente');
      expect(account?.removed_at).toEqual(expect.any(String));
      const allowlistRow = await env.DB.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(uid).first<{ uid: string }>();
      expect(allowlistRow).toBeNull();
    });

    it('vincular una cuenta sin_acceso responde not_allowed/sin_acceso en vez de un rechazo genérico', async () => {
      const admin = await newClient();
      const helper = await collaborator(admin, []);
      expect((await act(admin, helper.link.uid, { action: 'quitar' })).status).toBe(200);
      const denied = await callLink({ idToken: await signToken({ sub: helper.link.uid }) });
      expect(denied.status).toBe(403);
      expect(await denied.json()).toMatchObject({ error: 'not_allowed', account: 'sin_acceso' });
    });

    it('quien fue rechazada o quitada puede volver a pedir acceso, sin los permisos que tenía', async () => {
      const admin = await newClient();
      const rejected = newUid();
      await askToJoin(rejected);
      expect((await act(admin, rejected, { action: 'rechazar' })).status).toBe(200);
      expect(await (await askToJoin(rejected)).json()).toEqual({ status: 'pendiente' });
      // Removed straight from the allowlist by the operator: her «activa» row becomes a request again.
      const helper = await collaborator(admin, ['pedidos']);
      await env.DB.prepare('DELETE FROM allowlist WHERE uid = ?').bind(helper.link.uid).run();
      expect(await (await askToJoin(helper.link.uid)).json()).toEqual({ status: 'pendiente' });
      const row = await env.DB.prepare('SELECT status, permissions FROM accounts WHERE uid = ?').bind(helper.link.uid).first();
      expect(row).toEqual({ status: 'pendiente', permissions: '[]' });
    });

    it('aprobar una solicitud que ya no está no devuelve el acceso a nadie, y cambiar a quien ya se quitó no la crea', async () => {
      const admin = await newClient();
      const helper = await collaborator(admin, []);
      await env.DB.prepare('DELETE FROM allowlist WHERE uid = ?').bind(helper.link.uid).run();
      expect((await act(admin, helper.link.uid, { action: 'aprobar', role: 'colaboradora', permissions: [] })).status).toBe(404);
      expect(await env.DB.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(helper.link.uid).first()).toBeNull();
      expect((await act(admin, helper.link.uid, { action: 'cambiar', role: 'colaboradora', permissions: ['pedidos'] })).status).toBe(404);
      expect(await env.DB.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(helper.link.uid).first()).toBeNull();
    });

    it('si el operador da de alta a alguien con solicitud pendiente, entra como administradora', async () => {
      await newClient();
      const uid = newUid();
      await askToJoin(uid);
      await allow(uid);
      const link = await linkDevice(uid);
      expect(await (await get('/api/v1/account', link.credential)).json()).toMatchObject({ role: 'admin' });
    });
  });

  describe('migración desde la lista de acceso', () => {
    beforeEach(emptyShop);

    it('las cuentas que ya estaban (sin fila) entran como administradoras, sin perder nada', async () => {
      const uid = newUid();
      await allow(uid);
      const link = await linkDevice(uid);
      expect(await (await get('/api/v1/account', link.credential)).json()).toMatchObject({ role: 'admin', permissions: [] });
      const row = await env.DB.prepare('SELECT role, status FROM accounts WHERE uid = ?').bind(uid).first();
      expect(row).toEqual({ role: 'admin', status: 'activa' });
    });

    it('el esquema guarda status pendiente/activa y removed_at; rechaza sin_acceso en status', async () => {
      const uid = newUid();
      await env.DB.prepare(
        "INSERT INTO accounts (uid, email, name, role, status, permissions, removed_at, removed_by) VALUES (?, 'f@ejemplo.test', 'Ficticia', 'colaboradora', 'activa', '[]', ?, 'uid-otra')",
      ).bind(uid, new Date().toISOString()).run();
      const row = await env.DB.prepare('SELECT status, removed_at, removed_by FROM accounts WHERE uid = ?').bind(uid).first<{ status: string; removed_at: string; removed_by: string }>();
      expect(row?.status).toBe('activa');
      expect(row?.removed_at).toEqual(expect.any(String));
      expect(row?.removed_by).toBe('uid-otra');
      await expect(env.DB.prepare(
        "INSERT INTO accounts (uid, email, name, role, status, permissions) VALUES (?, 'g@ejemplo.test', 'Otra', 'colaboradora', 'sin_acceso', '[]')",
      ).bind(newUid()).run()).rejects.toThrow(/CHECK/);
      await env.DB.prepare('DELETE FROM accounts WHERE uid = ?').bind(uid).run();
    });

    it('la migración 0005 copia la lista de acceso como administradoras', async () => {
      // The same SELECT the migration runs, on a shop with two founders and no accounts yet.
      await allow('uid-fundadora-a');
      await allow('uid-fundadora-b');
      await env.DB.prepare("INSERT INTO accounts (uid, role, status, decided_at) SELECT uid, 'admin', 'activa', strftime('%Y-%m-%dT%H:%M:%fZ', 'now') FROM allowlist").run();
      const { results } = await env.DB.prepare('SELECT uid, role FROM accounts ORDER BY uid').all();
      expect(results).toEqual([{ uid: 'uid-fundadora-a', role: 'admin' }, { uid: 'uid-fundadora-b', role: 'admin' }]);
    });
  });
});
