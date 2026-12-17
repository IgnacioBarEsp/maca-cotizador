import { SELF, env } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';
import { PENDING_LIMIT, PENDING_TTL_MS } from '../../shared/src/domain/accounts';
import { PROTOCOL_VERSION, type EntityName, type Fields, type PushResponse } from '../../shared/src/protocol/types';
import { BASE_URL, allow, callLink, clientFields, linkDevice, materialFields, newClient, signToken, type TestClient } from './helpers';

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
      expect(me).toEqual({ uid, name: 'Ayudante ficticia', role: 'colaboradora', permissions: ['pedidos'] });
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

    it('no puede volverse colaboradora, ni quitarse, ni borrar su cuenta', async () => {
      const admin = await newClient();
      const demote = await act(admin, admin.link.uid, { action: 'cambiar', role: 'colaboradora', permissions: [] });
      expect(demote.status).toBe(400);
      expect(await demote.json()).toMatchObject({ account: 'last_admin' });
      expect((await act(admin, admin.link.uid, { action: 'quitar' })).status).toBe(400);
      const remove = await post('/api/v1/account/delete', { idToken: await signToken({ sub: admin.link.uid }) });
      expect(remove.status).toBe(400);
      expect(await get('/api/v1/account', admin.link.credential).then((response) => response.status)).toBe(200);
    });

    it('con otra administradora, una puede quitar a la otra y sus teléfonos dejan de entrar', async () => {
      const first = await newClient();
      const second = await newClient();
      expect((await act(first, second.link.uid, { action: 'quitar' })).status).toBe(200);
      const after = await get('/api/v1/account', second.link.credential);
      expect(after.status).toBe(401);
      expect(await after.json()).toMatchObject({ error: 'device_revoked', revoked: 'account' });
      // Now `first` is the last one.
      expect((await act(first, first.link.uid, { action: 'quitar' })).status).toBe(400);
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
      expect(await after.json()).toMatchObject({ error: 'device_revoked', revoked: 'account' });
      expect((await callLink({ idToken: await signToken({ sub: helper.link.uid }) })).status).toBe(403);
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

      const account = await env.DB.prepare('SELECT uid FROM accounts WHERE uid = ?').bind(uid).first<{ uid: string }>();
      expect(account).toBeNull();
      const allowlistRow = await env.DB.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(uid).first<{ uid: string }>();
      expect(allowlistRow).toBeNull();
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
