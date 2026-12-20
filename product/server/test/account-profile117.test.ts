import { SELF, applyD1Migrations, env } from 'cloudflare:test';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { profileNameKey } from '../../shared/src/domain/accounts';
import { changeAccount, forgetRemovedAccounts, listAccounts, myAccount } from '../src/accounts';
import {
  PROFILE_SCHEMA_UNAVAILABLE_MESSAGE,
  ProfileSchemaUnavailableError,
  updateOwnProfile117,
} from '../src/account-profile117';
import type { Env } from '../src/env';
import { BASE_URL, deviceOf, newClient, signToken, type TestClient } from './helpers';

function jpeg(width = 240, height = 240, pad = 0): Uint8Array {
  const bytes = [
    0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08,
    (height >> 8) & 255, height & 255, (width >> 8) & 255, width & 255, 0x03,
    0x01, 0x11, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
    0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00,
  ];
  for (let index = 0; index < pad; index += 1) bytes.push(0x12);
  bytes.push(0xff, 0xd9);
  return new Uint8Array(bytes);
}

function dataUrl(bytes: Uint8Array, mime = 'image/jpeg'): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `data:${mime};base64,${btoa(binary)}`;
}

async function request(path: string, method: string, body?: unknown, credential?: string): Promise<Response> {
  return SELF.fetch(`${BASE_URL}${path}`, {
    method,
    headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(credential ? { authorization: `Device ${credential}` } : {}) },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

function get(path: string, credential: string): Promise<Response> {
  return request(path, 'GET', undefined, credential);
}

function profile(client: TestClient, body: unknown): Promise<Response> {
  return request('/api/v1/account/profile', 'POST', body, client.link.credential);
}

async function emptyShop(): Promise<void> {
  await env.DB.batch([env.DB.prepare('DELETE FROM accounts'), env.DB.prepare('DELETE FROM allowlist')]);
}

async function collaborator(admin: TestClient): Promise<TestClient> {
  const uid = `uid-${crypto.randomUUID()}`;
  const email = `${uid}@ejemplo.test`;
  expect((await request('/api/v1/accounts/request', 'POST', {
    idToken: await signToken({ sub: uid, email, emailVerified: true }), name: 'Ayudante ficticia',
  })).status).toBe(200);
  expect((await request(`/api/v1/accounts/${uid}`, 'POST', {
    action: 'aprobar', role: 'colaboradora', permissions: ['pedidos'],
  }, admin.link.credential)).status).toBe(200);
  return newClient(uid);
}

async function profileRow(uid: string) {
  return env.DB.prepare('SELECT name, bio, photo FROM accounts WHERE uid = ?')
    .bind(uid).first<{ name: string | null; bio: string | null; photo: string | null }>();
}

async function insertDeviceRow(db: D1Database, device: { id: string; uid: string }): Promise<void> {
  const now = new Date().toISOString();
  await db.prepare(
    'INSERT INTO devices (id, uid, credential_hash, created_at, last_seen) VALUES (?, ?, ?, ?, ?)',
  ).bind(
    device.id,
    device.uid,
    crypto.randomUUID().replaceAll('-', '').padEnd(64, '0'),
    now,
    now,
  ).run();
}

describe('perfil propio (#562)', () => {
  beforeEach(emptyShop);

  it('guarda el perfil de la sesión, conserva lo ausente y limpia con null', async () => {
    const admin = await newClient();
    const photo = dataUrl(jpeg());
    const saved = await profile(admin, { name: '  Ana   Ficticia ', bio: '  Sobre mí  ', photo });
    expect(saved.status).toBe(200);
    expect(await saved.json()).toMatchObject({ uid: admin.link.uid, name: 'Ana Ficticia', bio: 'Sobre mí', photo });
    expect(await (await get('/api/v1/account', admin.link.credential)).json()).toMatchObject({
      uid: admin.link.uid, name: 'Ana Ficticia', bio: 'Sobre mí', photo,
    });
    expect(await profileRow(admin.link.uid)).toEqual({ name: 'Ana Ficticia', bio: 'Sobre mí', photo });
    const list = (await (await get('/api/v1/accounts', admin.link.credential)).json()) as {
      accounts: Record<string, unknown>[];
    };
    expect(list.accounts.find((account) => account.uid === admin.link.uid)).toMatchObject({
      name: 'Ana Ficticia', bio: 'Sobre mí', photo,
    });

    const untouched = await profile(admin, {});
    expect(untouched.status).toBe(200);
    expect(await untouched.json()).toMatchObject({ uid: admin.link.uid, name: 'Ana Ficticia', bio: 'Sobre mí', photo });
    expect(await profileRow(admin.link.uid)).toEqual({ name: 'Ana Ficticia', bio: 'Sobre mí', photo });

    const noBio = await profile(admin, { bio: null });
    expect(noBio.status).toBe(200);
    expect(await noBio.json()).toMatchObject({ uid: admin.link.uid, name: 'Ana Ficticia', bio: null, photo });
    expect(await profileRow(admin.link.uid)).toEqual({ name: 'Ana Ficticia', bio: null, photo });

    const renamed = await profile(admin, { name: 'Ana Renombrada', bio: 'Otra bio' });
    expect(renamed.status).toBe(200);
    expect(await renamed.json()).toMatchObject({ name: 'Ana Renombrada', bio: 'Otra bio', photo });
    expect(await profileRow(admin.link.uid)).toEqual({ name: 'Ana Renombrada', bio: 'Otra bio', photo });

    const cleared = await profile(admin, { name: 'Ana Ficticia', bio: null, photo: null });
    expect(cleared.status).toBe(200);
    expect(await cleared.json()).toMatchObject({ name: 'Ana Ficticia', bio: null, photo: null });
    expect(await profileRow(admin.link.uid)).toEqual({ name: 'Ana Ficticia', bio: null, photo: null });
  });

  it('acepta el contrato canónico JPEG de exactamente 30 KB', async () => {
    const admin = await newClient();
    const exact = jpeg(240, 240, 30 * 1024 - jpeg().length);
    expect(exact.length).toBe(30 * 1024);
    const photo = dataUrl(exact);
    expect(photo.startsWith('data:image/jpeg;base64,')).toBe(true);
    expect((await profile(admin, { name: 'Peso Justo', photo })).status).toBe(200);
    expect(await profileRow(admin.link.uid)).toEqual({ name: 'Peso Justo', bio: null, photo });
  });

  it('rechaza cuerpo no estricto, nombre, bio y foto inválidos sin tocar la fila', async () => {
    const admin = await newClient();
    expect((await profile(admin, { name: 'Base Ficticia', bio: 'Base', photo: dataUrl(jpeg()) })).status).toBe(200);
    const before = await profileRow(admin.link.uid);
    const canonical = dataUrl(jpeg());
    const rawBase64 = canonical.slice('data:image/jpeg;base64,'.length);
    const bad: unknown[] = [
      null,
      [],
      'texto',
      { name: '   ' },
      { name: '' },
      { name: null },
      { name: 'a'.repeat(37) },
      { name: 'Base Ficticia', bio: 'b'.repeat(141) },
      { name: 'Base Ficticia', bio: 123 },
      { name: 'Base Ficticia', uid: admin.link.uid },
      { uid: admin.link.uid, name: 'Base Ficticia' },
      { name: 'Base Ficticia', removePhoto: true },
      { name: 'Base Ficticia', clearPhoto: true },
      { name: 'Base Ficticia', role: 'admin' },
      { name: 'Base Ficticia', extra: true },
      { name: 'Base Ficticia', photo: 'data:image/png;base64,AAAA' },
      { name: 'Base Ficticia', photo: rawBase64 },
      { name: 'Base Ficticia', photo: canonical.replace('image/jpeg', 'image/jpg') },
      { name: 'Base Ficticia', photo: canonical.replace('image/jpeg', 'IMAGE/JPEG') },
      { name: 'Base Ficticia', photo: `${canonical.slice(0, 35)}\n${canonical.slice(35)}` },
      { name: 'Base Ficticia', photo: '' },
      { name: 'Base Ficticia', photo: dataUrl(jpeg(240, 241)) },
      { name: 'Base Ficticia', photo: dataUrl(jpeg(239, 240)) },
      { name: 'Base Ficticia', photo: dataUrl(jpeg().slice(0, -2)) },
      { name: 'Base Ficticia', photo: dataUrl(Uint8Array.from([0xff, 0xd8, 0xff, 0xd9])) },
      { name: 'Base Ficticia', photo: dataUrl(jpeg(240, 240, 30 * 1024)) },
    ];
    for (const body of bad) expect((await profile(admin, body)).status).toBe(400);
    expect(await profileRow(admin.link.uid)).toEqual(before);
  });

  it('el nombre normalizado es único entre cuentas activas, también en carrera', async () => {
    const first = await newClient();
    expect((await profile(first, { name: 'María Ficticia' })).status).toBe(200);
    const second = await newClient();
    expect((await profile(second, { name: '  MARÍA   FICTICIA ' })).status).toBe(400);
    expect((await profileRow(second.link.uid))?.name).toBeNull();
    expect((await profile(first, { bio: 'Mismo nombre, otra bio' })).status).toBe(200);
    expect(await profileRow(first.link.uid)).toMatchObject({ name: 'María Ficticia', bio: 'Mismo nombre, otra bio' });
    const composed = await newClient();
    expect((await profile(composed, { name: 'José Ficticio' })).status).toBe(200);
    const decomposed = await newClient();
    expect((await profile(decomposed, { name: 'Jose\u0301 Ficticio' })).status).toBe(400);
    const third = await newClient();
    const fourth = await newClient();
    const results = await Promise.all([
      profile(third, { name: 'María Paralela' }),
      profile(fourth, { name: '  MARÍA   PARALELA ' }),
    ]);
    expect(results.map((response) => response.status).sort()).toEqual([200, 400]);
    const { results: active } = await env.DB.prepare(
      "SELECT name FROM accounts WHERE status = 'activa' AND removed_at IS NULL AND name IS NOT NULL",
    ).all<{ name: string }>();
    expect(active.filter((row) => profileNameKey(row.name) === profileNameKey('María Paralela'))).toHaveLength(1);
  });

  it('solo la sesión activa edita su cuenta: rechaza uid/keys y no expone datos ajenos', async () => {
    const admin = await newClient();
    const adminPhoto = dataUrl(jpeg());
    expect((await profile(admin, { name: 'Admin Ficticia', bio: 'Secreto admin', photo: adminPhoto })).status).toBe(200);
    expect((await request('/api/v1/account/profile', 'POST', { name: 'Sin sesión' })).status).toBe(401);
    const helper = await collaborator(admin);
    expect((await get('/api/v1/accounts', helper.link.credential)).status).toBe(403);
    const own = await get('/api/v1/account', helper.link.credential);
    expect(own.status).toBe(200);
    expect(await own.json()).toMatchObject({ uid: helper.link.uid, bio: null, photo: null });
    expect(JSON.stringify(await (await get('/api/v1/account', helper.link.credential)).json())).not.toContain('Secreto admin');
    const forged = await profile(helper, { uid: admin.link.uid, name: 'Ayudante Ficticia', bio: 'Bio propia' });
    expect(forged.status).toBe(400);
    expect(await forged.json()).toMatchObject({ error: 'bad_request' });
    expect(await profileRow(helper.link.uid)).toMatchObject({ name: 'Ayudante ficticia', bio: null, photo: null });
    expect(await profileRow(admin.link.uid)).toMatchObject({ name: 'Admin Ficticia', bio: 'Secreto admin', photo: adminPhoto });
    const ownEdit = await profile(helper, { name: 'Ayudante Ficticia', bio: 'Bio propia' });
    expect(ownEdit.status).toBe(200);
    expect(await ownEdit.json()).toMatchObject({ uid: helper.link.uid, name: 'Ayudante Ficticia', bio: 'Bio propia' });
    expect(await profileRow(admin.link.uid)).toMatchObject({ name: 'Admin Ficticia', bio: 'Secreto admin', photo: adminPhoto });
  });

  it('política: el UPDATE de perfil exige en su SQL un dispositivo id/uid vigente y no revocado', async () => {
    const admin = await newClient();
    const device = deviceOf(admin);
    const other = await newClient();
    const before = await profileRow(admin.link.uid);
    const otherBefore = await profileRow(other.link.uid);

    // Negative: another active device id or a different uid cannot pass the guard, even before revocation.
    await expect(updateOwnProfile117(env, { ...device, id: other.link.deviceId }, { name: 'No Debe', bio: 'Ajeno' }))
      .rejects.toMatchObject({ code: 'not_allowed' });
    await expect(updateOwnProfile117(env, { ...device, uid: other.link.uid }, { name: 'No Debe', bio: 'Ajeno' }))
      .rejects.toMatchObject({ code: 'not_allowed' });
    expect(await profileRow(admin.link.uid)).toEqual(before);
    expect(await profileRow(other.link.uid)).toEqual(otherBefore);

    // Explicit policy in the SQL itself: both the INSERT SELECT and ON CONFLICT UPDATE require the device.
    const statements: string[] = [];
    const recordingEnv = {
      ...env,
      DB: new Proxy(env.DB, {
        get(target, prop) {
          if (prop === 'prepare') {
            return (sql: string) => {
              statements.push(sql);
              return target.prepare(sql);
            };
          }
          const value = Reflect.get(target, prop, target);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      }),
    } as unknown as Env;
    expect(await updateOwnProfile117(recordingEnv, device, { name: 'Dispositivo Vigente', bio: 'Bio vigente' }))
      .toMatchObject({ uid: admin.link.uid, name: 'Dispositivo Vigente', bio: 'Bio vigente' });
    const upsert = statements.find((sql) => /INSERT INTO accounts[\s\S]*ON CONFLICT \(uid\) DO UPDATE/.test(sql));
    expect(upsert).toBeDefined();
    expect(upsert).toMatch(/SELECT[\s\S]*devices d WHERE d\.id = \? AND d\.uid = \? AND d\.revoked_at IS NULL[\s\S]*ON CONFLICT \(uid\) DO UPDATE/);
    expect(upsert).toMatch(/DO UPDATE[\s\S]*devices d WHERE d\.id = \? AND d\.uid = \? AND d\.revoked_at IS NULL/);

    // Negative: a revoked device gets not_allowed and the stored profile stays untouched.
    const saved = await profileRow(admin.link.uid);
    await env.DB.prepare('UPDATE devices SET revoked_at = ? WHERE id = ?').bind(new Date().toISOString(), device.id).run();
    await expect(updateOwnProfile117(env, device, { name: 'Revocada Ficticia', bio: 'No guardar' }))
      .rejects.toMatchObject({ code: 'not_allowed' });
    expect(await profileRow(admin.link.uid)).toEqual(saved);

    // Negative race: revocation happens right before the profile UPDATE runs; the SQL guard refuses the write.
    const racing = await newClient();
    const racingDevice = deviceOf(racing);
    const racingBefore = await profileRow(racing.link.uid);
    let revokedDuringRace = false;
    const racingEnv = {
      ...env,
      DB: new Proxy(env.DB, {
        get(target, prop) {
          if (prop === 'prepare') {
            return (sql: string) => {
              const statement = target.prepare(sql);
              if (!/INSERT INTO accounts[\s\S]*ON CONFLICT \(uid\) DO UPDATE/.test(sql)) return statement;
              return new Proxy(statement, {
                get(stmt, stmtProp) {
                  if (stmtProp !== 'bind') {
                    const value = Reflect.get(stmt, stmtProp, stmt);
                    return typeof value === 'function' ? value.bind(stmt) : value;
                  }
                  return (...args: unknown[]) => {
                    const bound = stmt.bind(...args);
                    return new Proxy(bound, {
                      get(boundTarget, boundProp) {
                        if (boundProp === 'run') {
                          return async () => {
                            if (!revokedDuringRace) {
                              revokedDuringRace = true;
                              await env.DB.prepare('UPDATE devices SET revoked_at = ? WHERE id = ?')
                                .bind(new Date().toISOString(), racingDevice.id).run();
                            }
                            return boundTarget.run();
                          };
                        }
                        const value = Reflect.get(boundTarget, boundProp, boundTarget);
                        return typeof value === 'function' ? value.bind(boundTarget) : value;
                      },
                    });
                  };
                },
              });
            };
          }
          const value = Reflect.get(target, prop, target);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      }),
    } as unknown as Env;
    await expect(updateOwnProfile117(racingEnv, racingDevice, { name: 'Carrera Ficticia', bio: 'No guardar' }))
      .rejects.toMatchObject({ code: 'not_allowed' });
    expect(revokedDuringRace).toBe(true);
    expect(await profileRow(racing.link.uid)).toEqual(racingBefore);
  });

  it('solo existe POST /api/v1/account/profile para editar; sin alias ni métodos extra', async () => {
    const admin = await newClient();
    const photo = dataUrl(jpeg());
    expect((await profile(admin, { name: 'Ruta Ficticia', bio: 'Bio propia', photo })).status).toBe(200);
    const body = { name: 'No Debe Cambiar' };
    for (const method of ['PUT', 'PATCH', 'GET']) {
      expect((await request('/api/v1/account/profile', method, method === 'GET' ? undefined : body, admin.link.credential)).status).toBe(404);
    }
    expect((await request('/api/v1/profile', 'POST', body, admin.link.credential)).status).toBe(404);
    // /api/v1/accounts/profile no es alias de perfil: cae en la ruta genérica de cuentas (acción desconocida), sin editar nada.
    expect((await request('/api/v1/accounts/profile', 'POST', body, admin.link.credential)).status).toBe(400);
    expect((await request('/api/v1/account', 'POST', body, admin.link.credential)).status).toBe(404);
    const read = await get('/api/v1/account', admin.link.credential);
    expect(read.status).toBe(200);
    expect(await read.json()).toMatchObject({ uid: admin.link.uid, name: 'Ruta Ficticia', bio: 'Bio propia', photo });
    expect(await profileRow(admin.link.uid)).toEqual({ name: 'Ruta Ficticia', bio: 'Bio propia', photo });
  });

  it('quitar borra bio y foto en el acto, respeta retención y última administradora', async () => {
    const admin = await newClient();
    expect((await profile(admin, { name: 'Unica Admin' })).status).toBe(200);
    const helper = await collaborator(admin);
    expect((await profile(helper, {
      name: 'Ayudante Ficticia', bio: 'Personal', photo: dataUrl(jpeg()),
    })).status).toBe(200);
    expect((await request(`/api/v1/accounts/${helper.link.uid}`, 'POST', {
      action: 'quitar',
    }, admin.link.credential)).status).toBe(200);
    expect((await get('/api/v1/account', helper.link.credential)).status).toBe(401);
    expect(await profileRow(helper.link.uid)).toEqual({ name: 'Ayudante Ficticia', bio: null, photo: null });
    const list = (await (await get('/api/v1/accounts', admin.link.credential)).json()) as {
      accounts: Record<string, unknown>[];
    };
    expect(list.accounts.find((account) => account.uid === helper.link.uid)).toMatchObject({
      status: 'sin_acceso', bio: null, photo: null,
    });
    expect((await profile(admin, { name: 'Unica Admin', bio: 'Sigue aquí' })).status).toBe(200);
    const leave = await request('/api/v1/account/delete', 'POST', { idToken: await signToken({ sub: admin.link.uid }) });
    expect(leave.status).toBe(400);
    expect(await leave.json()).toMatchObject({ account: 'last_admin' });
    const old = new Date(Date.now() - 91 * 24 * 60 * 60 * 1000).toISOString();
    await env.DB.prepare('UPDATE accounts SET removed_at = ? WHERE uid = ?').bind(old, helper.link.uid).run();
    expect(await forgetRemovedAccounts(env)).toBe(1);
    expect(await profileRow(helper.link.uid)).toBeNull();
    const oldRequest = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString();
    await env.DB.prepare(
      "INSERT INTO accounts (uid, name, status, requested_at, bio, photo) VALUES ('uid-pendiente-vieja', 'Vieja', 'pendiente', ?, 'bio', 'foto')",
    ).bind(oldRequest).run();
    await get('/api/v1/accounts', admin.link.credential);
    expect(await profileRow('uid-pendiente-vieja')).toBeNull();
  });

  it('quitar y devolver fallan seguros ante PRAGMA transitorio y limpian bio/foto al quitar o devolver', async () => {
    const admin = await newClient();
    expect((await profile(admin, { name: 'Admin Ficticia' })).status).toBe(200);
    const helper = await collaborator(admin);
    expect((await profile(helper, {
      name: 'Ayudante Ficticia', bio: 'Bio ficticia propia', photo: dataUrl(jpeg()),
    })).status).toBe(200);
    const before = await profileRow(helper.link.uid);
    expect(before?.bio).toBe('Bio ficticia propia');

    const failingEnv = {
      ...env,
      DB: new Proxy(env.DB, {
        get(target, prop) {
          if (prop === 'prepare') {
            return (sql: string) => {
              if (/PRAGMA\s+table_info\s*\(\s*accounts\s*\)/i.test(sql)) throw new Error('fallo_transitorio_pragma');
              return target.prepare(sql);
            };
          }
          const value = Reflect.get(target, prop, target);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      }),
    } as unknown as Env;

    // Sin verificar el esquema no se muta nada: sigue activa, en allowlist y con su perfil intacto.
    await expect(changeAccount(failingEnv, deviceOf(admin), helper.link.uid, { action: 'quitar' }))
      .rejects.toThrow('fallo_transitorio_pragma');
    expect(await env.DB.prepare('SELECT removed_at FROM accounts WHERE uid = ?').bind(helper.link.uid).first())
      .toEqual({ removed_at: null });
    expect(await env.DB.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(helper.link.uid).first())
      .toEqual({ uid: helper.link.uid });
    expect(await profileRow(helper.link.uid)).toEqual(before);

    // Con columnas presentes, quitar limpia bio/foto en la misma escritura atómica.
    expect((await request(`/api/v1/accounts/${helper.link.uid}`, 'POST', { action: 'quitar' }, admin.link.credential)).status).toBe(200);
    expect(await profileRow(helper.link.uid)).toEqual({ name: 'Ayudante Ficticia', bio: null, photo: null });

    // Una fila quitada por código anterior podía conservar perfil: devolver no debe reexponerlo ni mutar si falla el PRAGMA.
    const leftover = dataUrl(jpeg());
    await env.DB.prepare("UPDATE accounts SET bio = 'Bio legado ficticia', photo = ? WHERE uid = ?")
      .bind(leftover, helper.link.uid).run();
    const removed = await profileRow(helper.link.uid);
    await expect(changeAccount(failingEnv, deviceOf(admin), helper.link.uid, { action: 'devolver' }))
      .rejects.toThrow('fallo_transitorio_pragma');
    expect(await env.DB.prepare('SELECT removed_at FROM accounts WHERE uid = ?').bind(helper.link.uid).first())
      .toMatchObject({ removed_at: expect.any(String) });
    expect(await env.DB.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(helper.link.uid).first()).toBeNull();
    expect(await profileRow(helper.link.uid)).toEqual(removed);

    expect((await request(`/api/v1/accounts/${helper.link.uid}`, 'POST', { action: 'devolver' }, admin.link.credential)).status).toBe(200);
    expect(await profileRow(helper.link.uid)).toEqual({ name: 'Ayudante Ficticia', bio: null, photo: null });
    expect(await env.DB.prepare('SELECT status, permissions, removed_at FROM accounts WHERE uid = ?').bind(helper.link.uid).first())
      .toEqual({ status: 'activa', permissions: '["pedidos"]', removed_at: null });
  });

});

describe('perfil con esquema previo (0006) y migración 0007', () => {
  const db = env.OTHER_DB;
  const oldEnv = { ...env, DB: db } as unknown as Env;
  const uid = 'uid-esquema-previo';

  beforeAll(async () => {
    await applyD1Migrations(db, env.TEST_MIGRATIONS.filter((migration) => !migration.name.includes('0007')));
  });

  it('en 0006 quitar y devolver funcionan sin columnas de perfil y conservan permisos', async () => {
    const caller = 'uid-admin-previa';
    const target = 'uid-colaboradora-previa';
    await db.batch([
      db.prepare('INSERT INTO allowlist (uid) VALUES (?), (?)').bind(caller, target),
      db.prepare("INSERT INTO accounts (uid, role, status, permissions) VALUES (?, 'admin', 'activa', '[]')").bind(caller),
      db.prepare("INSERT INTO accounts (uid, role, status, permissions) VALUES (?, 'colaboradora', 'activa', '[\"pedidos\"]')").bind(target),
    ]);
    const device = { id: 'dev-previa', code: 'D0', uid: caller, role: 'admin' as const, permissions: [] as [] };
    try {
      expect(await changeAccount(oldEnv, device, target, { action: 'quitar' })).toEqual({ uid: target, status: 'quitada' });
      expect(await db.prepare('SELECT status, permissions, removed_at FROM accounts WHERE uid = ?').bind(target).first())
        .toMatchObject({ status: 'activa', permissions: '["pedidos"]', removed_at: expect.any(String) });
      expect(await db.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(target).first()).toBeNull();
      expect(await changeAccount(oldEnv, device, target, { action: 'devolver' })).toEqual({ uid: target, status: 'activa' });
      expect(await db.prepare('SELECT status, permissions, removed_at, removed_by FROM accounts WHERE uid = ?').bind(target).first())
        .toEqual({ status: 'activa', permissions: '["pedidos"]', removed_at: null, removed_by: null });
      expect(await db.prepare('SELECT uid FROM allowlist WHERE uid = ?').bind(target).first()).toEqual({ uid: target });
    } finally {
      await db.batch([
        db.prepare('DELETE FROM allowlist WHERE uid IN (?, ?)').bind(caller, target),
        db.prepare('DELETE FROM accounts WHERE uid IN (?, ?)').bind(caller, target),
      ]);
    }
  });

  it('en 0006 GET /account sigue compatible, POST perfil responde 503 sin escribir y 0007 guarda normal', async () => {
    const columnsBefore = ((await db.prepare('PRAGMA table_info(accounts)').all<{ name: string }>()).results)
      .map((column) => column.name);
    expect(columnsBefore).not.toContain('bio');
    expect(columnsBefore).not.toContain('photo');
    await db.batch([
      db.prepare('INSERT INTO allowlist (uid) VALUES (?)').bind(uid),
      db.prepare(
        "INSERT INTO accounts (uid, email, name, role, status, permissions) VALUES (?, 'previa@ejemplo.test', 'Previa Ficticia', 'admin', 'activa', '[]')",
      ).bind(uid),
    ]);
    const device = { id: 'dev-perfil-previa', code: 'D1', uid, role: 'admin' as const, permissions: [] as [] };
    const rowBefore = await db.prepare('SELECT * FROM accounts WHERE uid = ?').bind(uid).first();
    // GET /account tolera el esquema 0006: conserva el nombre viejo y bio/photo como null.
    expect(await myAccount(oldEnv, device)).toMatchObject({ uid, name: 'Previa Ficticia', bio: null, photo: null });
    const photo = dataUrl(jpeg());
    for (const body of [
      { name: 'No Debe Guardarse', bio: 'Aún no cabe', photo },
      { name: 'Solo Nombre' },
      {},
    ]) {
      const error = await updateOwnProfile117(oldEnv, device, body).then(
        () => null,
        (caught: unknown) => caught,
      );
      expect(error).toBeInstanceOf(ProfileSchemaUnavailableError);
      expect(error).toMatchObject({
        status: 503,
        code: 'server_error',
        extra: { message: PROFILE_SCHEMA_UNAVAILABLE_MESSAGE },
      });
    }
    expect(PROFILE_SCHEMA_UNAVAILABLE_MESSAGE).toMatch(/no se puede guardar el perfil/i);
    // Sin escritura parcial ni cambio name-only: toda la fila sigue exactamente como estaba.
    expect(await db.prepare('SELECT * FROM accounts WHERE uid = ?').bind(uid).first()).toEqual(rowBefore);
    const listed = await listAccounts(oldEnv, device);
    expect(listed.accounts.find((account) => account.uid === uid)).toMatchObject({
      name: 'Previa Ficticia', bio: null, photo: null,
    });
    const migration = env.TEST_MIGRATIONS.find((item) => item.name.includes('0007'));
    expect(migration).toBeDefined();
    await applyD1Migrations(db, [migration!]);
    const columnsAfter = ((await db.prepare('PRAGMA table_info(accounts)').all<{ name: string }>()).results)
      .map((column) => column.name);
    expect(columnsAfter).toEqual([...columnsBefore, 'bio', 'photo']);
    expect(await db.prepare('SELECT uid, name, bio, photo FROM accounts WHERE uid = ?').bind(uid).first())
      .toEqual({ uid, name: 'Previa Ficticia', bio: null, photo: null });
    for (const query of migration!.queries) expect(query).not.toMatch(/\b(DROP|RENAME|DELETE)\b/i);
    const migratedRow = await db.prepare('SELECT * FROM accounts WHERE uid = ?').bind(uid).first();
    // Negativo: sin fila real en devices, la escritura del perfil queda en not_allowed y no toca la cuenta.
    await expect(updateOwnProfile117(oldEnv, device, {
      name: 'Sin Dispositivo', bio: 'No guardar', photo,
    })).rejects.toMatchObject({ code: 'not_allowed' });
    expect(await db.prepare('SELECT * FROM accounts WHERE uid = ?').bind(uid).first()).toEqual(migratedRow);

    // Con el dispositivo vigente para uid/id, la lectura y escritura del perfil nuevo funcionan sobre la misma fila.
    await insertDeviceRow(db, device);
    const updated = await updateOwnProfile117(oldEnv, device, {
      name: 'Previa Actualizada', bio: 'Ya cabe', photo,
    });
    expect(updated).toMatchObject({ uid, name: 'Previa Actualizada', bio: 'Ya cabe', photo });
    expect(await myAccount(oldEnv, device)).toMatchObject({ uid, name: 'Previa Actualizada', bio: 'Ya cabe', photo });
    expect(await updateOwnProfile117(oldEnv, device, { photo: null }))
      .toMatchObject({ uid, name: 'Previa Actualizada', bio: 'Ya cabe', photo: null });
    const savedRow = await db.prepare('SELECT * FROM accounts WHERE uid = ?').bind(uid).first();

    // Negativo: revocado el dispositivo, la misma sesión vuelve a quedar en not_allowed sin escribir.
    await db.prepare('UPDATE devices SET revoked_at = ? WHERE id = ? AND uid = ?')
      .bind(new Date().toISOString(), device.id, uid).run();
    await expect(updateOwnProfile117(oldEnv, device, { name: 'Revocada Ficticia', bio: 'No guardar' }))
      .rejects.toMatchObject({ code: 'not_allowed' });
    expect(await db.prepare('SELECT * FROM accounts WHERE uid = ?').bind(uid).first()).toEqual(savedRow);
  });
});
