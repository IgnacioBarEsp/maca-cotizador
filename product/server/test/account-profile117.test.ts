import { SELF, applyD1Migrations, env } from 'cloudflare:test';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { profileNameKey } from '../../shared/src/domain/accounts';
import { forgetRemovedAccounts, listAccounts, myAccount } from '../src/accounts';
import {
  PROFILE_SCHEMA_UNAVAILABLE_MESSAGE,
  ProfileSchemaUnavailableError,
  updateOwnProfile117,
} from '../src/account-profile117';
import type { Env } from '../src/env';
import { BASE_URL, newClient, signToken, type TestClient } from './helpers';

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

});

describe('perfil con esquema previo (0006) y migración 0007', () => {
  const db = env.OTHER_DB;
  const oldEnv = { ...env, DB: db } as unknown as Env;
  const uid = 'uid-esquema-previo';

  beforeAll(async () => {
    await applyD1Migrations(db, env.TEST_MIGRATIONS.filter((migration) => !migration.name.includes('0007')));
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
    const device = { id: 'dev-previa', code: 'D1', uid, role: 'admin' as const, permissions: [] as [] };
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
    // Tras aplicar 0007 la lectura y la escritura del perfil nuevo funcionan sobre la misma fila.
    const updated = await updateOwnProfile117(oldEnv, device, {
      name: 'Previa Actualizada', bio: 'Ya cabe', photo,
    });
    expect(updated).toMatchObject({ uid, name: 'Previa Actualizada', bio: 'Ya cabe', photo });
    expect(await myAccount(oldEnv, device)).toMatchObject({ uid, name: 'Previa Actualizada', bio: 'Ya cabe', photo });
    expect(await updateOwnProfile117(oldEnv, device, { photo: null }))
      .toMatchObject({ uid, name: 'Previa Actualizada', bio: 'Ya cabe', photo: null });
  });
});
