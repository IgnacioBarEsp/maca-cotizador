import { env } from 'cloudflare:test';
import { it, expect } from 'vitest';
import { effectiveAccountStatus } from '../src/account-status';
import { forgetRemovedAccounts } from '../src/accounts';
import isolated from '../src/isolated';
import { BASE_URL, signToken } from './helpers';
import type { Env } from '../src/env';

const WORKSHOP_ID = 'lab-a';
const RUNTIME_ENV = { ...env, WORKSHOP_ID, DIAGNOSTICS: '1' };

interface LinkBody {
  credential: string;
  deviceId: string;
}

interface PendingRow {
  status: string;
  email: string;
  email_verified: number;
}

function postJson(body: unknown, headers: Record<string, string> = {}): RequestInit {
  return {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  };
}

async function api(
  path: string,
  init: RequestInit = {},
  runtimeEnv: Env = RUNTIME_ENV,
): Promise<Response> {
  return isolated.fetch(new Request(`${BASE_URL}/api/v1${path}`, init), runtimeEnv);
}

async function expectJson(
  response: Response,
  status: number,
  expected: Record<string, unknown>,
): Promise<void> {
  expect(response.status).toBe(status);
  expect(await response.json<Record<string, unknown>>()).toEqual(expected);
}

async function reset(): Promise<void> {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM accounts'),
    env.DB.prepare('DELETE FROM allowlist'),
  ]);
}

async function seedBase(): Promise<void> {
  await env.DB.prepare(
    "INSERT OR REPLACE INTO meta(key,value) VALUES('workshop_id','lab-a'),('firebase_project_id',?)",
  )
    .bind(env.FIREBASE_PROJECT_ID)
    .run();
  await env.KV.put('workshop_id', WORKSHOP_ID);
}

async function allow(uid: string): Promise<void> {
  await env.DB.prepare('INSERT OR REPLACE INTO allowlist(uid) VALUES(?)').bind(uid).run();
}

it('health sin autenticar devuelve 401 y las versiones de personas; otro GET no las expone', async () => {
  await reset();
  await seedBase();
  const versionId = '11111111-1111-4111-8111-111111111111';
  const runtimeEnv = { ...RUNTIME_ENV, WORKSHOP_ID, MACA_VERSION_METADATA: { id: versionId } };
  const health = await isolated.fetch(new Request(`${BASE_URL}/api/v1/health`), runtimeEnv);
  expect(health.status).toBe(401);
  expect(health.headers.get('x-maca-personas-revision')).toBe('1');
  expect(health.headers.get('x-maca-personas-version')).toBe(versionId);
  const other = await isolated.fetch(new Request(`${BASE_URL}/api/v1/account`), runtimeEnv);
  expect(other.status).toBe(401);
  expect(other.headers.get('x-maca-personas-revision')).toBeNull();
  expect(other.headers.get('x-maca-personas-version')).toBeNull();
});

async function addAdmin(): Promise<{ uid: string; token: string }> {
  const uid = crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare('INSERT OR REPLACE INTO allowlist(uid) VALUES(?)').bind(uid),
    env.DB.prepare(
      "INSERT OR REPLACE INTO accounts(uid,role,status) VALUES(?, 'admin', 'activa')",
    ).bind(uid),
  ]);
  const idToken = await signToken({
    sub: uid,
    email: `admin-${uid}@example.test`,
    emailVerified: true,
  });
  const { credential } = await linkOk(idToken);
  // `token` is the linked device credential, not the idToken.
  return { uid, token: credential };
}

async function addActiveMember(uid: string): Promise<void> {
  await env.DB.batch([
    env.DB.prepare('INSERT OR REPLACE INTO allowlist(uid) VALUES(?)').bind(uid),
    env.DB.prepare(
      "INSERT OR REPLACE INTO accounts(uid,role,status) VALUES(?, 'colaboradora', 'activa')",
    ).bind(uid),
  ]);
}

async function pending(uid: string): Promise<PendingRow | null> {
  return env.DB.prepare(`SELECT ${effectiveAccountStatus()} AS status,email,email_verified FROM accounts WHERE uid=?`)
    .bind(uid)
    .first<PendingRow>();
}

function linkWith(idToken: string, runtimeEnv: Env = RUNTIME_ENV): Promise<Response> {
  return api('/link', postJson({ idToken }), runtimeEnv);
}

async function linkOk(idToken: string): Promise<LinkBody> {
  const response = await linkWith(idToken);
  expect(response.status).toBe(200);
  const body = await response.json<LinkBody>();
  expect(typeof body.credential).toBe('string');
  expect(body.credential.length).toBeGreaterThan(0);
  expect(typeof body.deviceId).toBe('string');
  expect(body.deviceId.length).toBeGreaterThan(0);
  return body;
}

function requestMembership(idToken: string): Promise<Response> {
  return api('/accounts/request', postJson({ idToken, name: 'Sintética' }));
}

function getAccount(credential: string): Promise<Response> {
  return api('/account', {
    headers: { authorization: `Device ${credential}` },
  });
}

function adminAction(
  adminToken: string,
  targetUid: string,
  body: Record<string, unknown>,
): Promise<Response> {
  return api(
    `/accounts/${targetUid}`,
    postJson(body, { authorization: `Device ${adminToken}` }),
  );
}

async function withDeadline<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('worker_timeout')), ms);
  });
  try {
    return await Promise.race([promise, deadline]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

it('readmisión sin resucitar credenciales', async () => {
  await reset();
  await seedBase();
  const admin = await addAdmin();
  const uid = crypto.randomUUID();
  const email = 'user@example.test';

  const initialToken = await signToken({ sub: uid, email, emailVerified: false });
  const approve = (): Promise<Response> =>
    adminAction(admin.token, uid, {
      action: 'aprobar',
      role: 'colaboradora',
      permissions: [],
    });

  expect((await requestMembership(initialToken)).status).toBe(200);
  expect((await pending(uid))?.status).toBe('pendiente');

  expect((await approve()).status).toBe(200);
  const first = await linkOk(initialToken);

  expect((await adminAction(admin.token, uid, { action: 'quitar' })).status).toBe(200);
  await expectJson(await getAccount(first.credential), 401, {
    error: 'device_revoked',
    revoked: 'account',
  });

  // #557: quitar deja la cuenta en «Sin acceso»; no vuelve a pedir acceso por su cuenta,
  // solo una administradora se lo devuelve.
  const again = await requestMembership(initialToken);
  expect(again.status).toBe(403);
  expect(await again.json<Record<string, unknown>>()).toMatchObject({ error: 'not_allowed', account: 'sin_acceso' });
  expect((await pending(uid))?.status).toBe('sin_acceso');

  expect((await adminAction(admin.token, uid, { action: 'quitar' })).status).toBe(404);
  expect((await pending(uid))?.status).toBe('sin_acceso');

  const verifiedToken = await signToken({ sub: uid, email: 'changed@example.test', emailVerified: true });
  expect((await linkWith(verifiedToken)).status).toBe(403);
  expect((await pending(uid))?.status).toBe('sin_acceso');

  // Devolver rota las credenciales como aprobar: el teléfono viejo no resucita.
  expect((await adminAction(admin.token, uid, { action: 'devolver' })).status).toBe(200);
  await expectJson(await getAccount(first.credential), 401, {
    error: 'unauthenticated',
  });

  const second = await linkOk(verifiedToken);
  expect(second.credential === first.credential).toBe(false);
  expect((await getAccount(second.credential)).status).toBe(200);

  expect(
    (
      await adminAction(admin.token, uid, {
        action: 'cambiar',
        role: 'colaboradora',
        permissions: [],
      })
    ).status,
  ).toBe(200);
});

it('rotación al readmitir tras olvido o baja propia (m1)', async () => {
  await reset();
  await seedBase();
  const admin = await addAdmin();
  for (const route of ['olvido', 'baja'] as const) {
    const uid = crypto.randomUUID();
    const email = `${route}@example.test`;
    const token = await signToken({ sub: uid, email, emailVerified: true });
    expect((await requestMembership(token)).status).toBe(200);
    expect((await adminAction(admin.token, uid, { action: 'aprobar', role: 'colaboradora', permissions: ['pedidos'] })).status).toBe(200);
    const first = await linkOk(token);
    if (route === 'olvido') {
      expect((await adminAction(admin.token, uid, { action: 'quitar' })).status).toBe(200);
      await env.DB.prepare('UPDATE accounts SET removed_at = ? WHERE uid = ?')
        .bind(new Date(Date.now() - 91 * 24 * 60 * 60 * 1000).toISOString(), uid).run();
      expect(await forgetRemovedAccounts(env)).toBe(1);
      expect(await pending(uid)).toBeNull();
    } else {
      const deleted = await api('/account/delete', postJson({ idToken: token }));
      expect(deleted.status).toBe(200);
      expect(await pending(uid)).toBeNull();
    }
    expect((await requestMembership(token)).status).toBe(200);
    expect((await pending(uid))?.status).toBe('pendiente');
    expect((await adminAction(admin.token, uid, { action: 'aprobar', role: 'colaboradora', permissions: ['pedidos'] })).status).toBe(200);
    await expectJson(await getAccount(first.credential), 401, { error: 'unauthenticated' });
    const second = await linkOk(token);
    expect(second.credential).not.toBe(first.credential);
    expect((await getAccount(second.credential)).status).toBe(200);
  }
});

it('una solicitud pendiente no sube por la lista', async () => {
  await reset();
  await seedBase();
  const admin = await addAdmin();
  const uid = crypto.randomUUID();
  const token = await signToken({
    sub: uid,
    email: 'pendiente@example.test',
    emailVerified: false,
  });
  await allow(uid);

  expect((await requestMembership(token)).status).toBe(200);
  expect((await pending(uid))?.status).toBe('pendiente');

  expect((await linkWith(token)).status).toBe(403);

  expect(
    (
      await adminAction(admin.token, uid, {
        action: 'cambiar',
        role: 'colaboradora',
        permissions: [],
      })
    ).status,
  ).toBe(404);
  expect((await pending(uid))?.status).toBe('pendiente');

  expect((await adminAction(admin.token, uid, { action: 'rechazar' })).status).toBe(200);
  expect(await pending(uid)).toBeNull();
  expect(
    await env.DB.prepare('SELECT uid FROM allowlist WHERE uid=?')
      .bind(uid)
      .first<{ uid: string }>(),
  ).toBeNull();

  // #557: nadie cambia ni quita su propia cuenta desde Personas (antes llegaba al tope de la última administradora).
  expect(
    (
      await adminAction(admin.token, admin.uid, {
        action: 'cambiar',
        role: 'colaboradora',
        permissions: [],
      })
    ).status,
  ).toBe(403);
  expect((await adminAction(admin.token, admin.uid, { action: 'quitar' })).status).toBe(403);

  expect(
    await env.DB.prepare('SELECT role,status FROM accounts WHERE uid=?')
      .bind(admin.uid)
      .first<{ role: string; status: string }>(),
  ).toEqual({ role: 'admin', status: 'activa' });
});

it('proyecto y recursos obligatorios', async () => {
  await reset();
  await seedBase();
  const uid = crypto.randomUUID();
  await addActiveMember(uid);
  const idToken = await signToken({
    sub: uid,
    email: 'member@example.test',
    emailVerified: true,
  });

  const wrongProject: Env = { ...RUNTIME_ENV, FIREBASE_PROJECT_ID: 'other-project' };
  await expectJson(await linkWith(idToken, wrongProject), 500, { error: 'server_error' });

  const missingDb = { ...RUNTIME_ENV, DB: undefined } as unknown as Env;
  await expectJson(await linkWith(idToken, missingDb), 500, { error: 'server_error' });

  const missingKv = { ...RUNTIME_ENV, KV: undefined } as unknown as Env;
  await expectJson(await linkWith(idToken, missingKv), 500, { error: 'server_error' });

  const stalledKv = new Proxy(RUNTIME_ENV.KV, {
    get(target, property) {
      if (property === 'get') {
        return () => new Promise<never>(() => {});
      }
      const value: unknown = Reflect.get(target, property, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
  const stalledEnv: Env = { ...RUNTIME_ENV, KV: stalledKv };

  const started = Date.now();
  const response = await withDeadline(linkWith(idToken, stalledEnv), 20_000);
  const elapsed = Date.now() - started;
  expect(elapsed).toBeGreaterThanOrEqual(4_500);
  expect(elapsed).toBeLessThan(20_000);
  await expectJson(response, 500, { error: 'server_error' });
});
