import { env, applyD1Migrations } from 'cloudflare:test';
import { it, expect, beforeAll } from 'vitest';
import isolated from '../src/isolated';
import { BASE_URL, signToken, callLink } from './helpers';
import { PROTOCOL_VERSION } from '../../shared/src/protocol/types';
import type { LinkResponse } from '../../shared/src/protocol/types';
import type { Env as WorkerEnv } from '../src/env';

type Env = WorkerEnv & { WORKSHOP_ID?: string };

const API = BASE_URL + '/api/v1';

type AccountRow = { uid: string; role: string };
type AccountsResponse = { accounts: AccountRow[] };
type RoleResponse = { role: string };
type StatusResponse = { status: string };

beforeAll(async () => {
  await applyD1Migrations(env.OTHER_DB, env.TEST_MIGRATIONS);
});

function bindings(db: D1Database, kv: KVNamespace, workshopId: string): Env {
  return { ...env, DB: db, KV: kv, WORKSHOP_ID: workshopId, DIAGNOSTICS: '1' };
}

async function api(e: Env, path: string, init: RequestInit = {}): Promise<Response> {
  return isolated.fetch(new Request(API + path, init), e);
}

function postJson(body: unknown, credential?: string): RequestInit {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (credential !== undefined) headers.authorization = `Device ${credential}`;
  return { method: 'POST', headers, body: JSON.stringify(body) };
}

function getAuth(credential: string, extra: Record<string, string> = {}): RequestInit {
  return { method: 'GET', headers: { authorization: `Device ${credential}`, ...extra } };
}

async function linkOk(e: Env, idToken: string): Promise<LinkResponse> {
  const res = await api(e, '/link', postJson({ idToken }));
  expect(res.status).toBe(200);
  return res.json<LinkResponse>();
}

async function seedIdentity(db: D1Database, kv: KVNamespace, workshopId: string): Promise<void> {
  await db
    .prepare("INSERT OR REPLACE INTO meta(key, value) VALUES('workshop_id', ?)")
    .bind(workshopId)
    .run();
  await db
    .prepare("INSERT OR REPLACE INTO meta(key, value) VALUES('firebase_project_id', ?)")
    .bind(env.FIREBASE_PROJECT_ID)
    .run();
  await kv.put('workshop_id', workshopId);
}

async function allow(db: D1Database, uid: string): Promise<void> {
  await db.prepare('INSERT OR REPLACE INTO allowlist(uid) VALUES(?)').bind(uid).run();
}

async function addAccount(
  db: D1Database,
  uid: string,
  role: string,
  status = 'activa',
): Promise<void> {
  await db
    .prepare('INSERT OR REPLACE INTO accounts(uid, role, status) VALUES(?, ?, ?)')
    .bind(uid, role, status)
    .run();
}

async function addMember(
  db: D1Database,
  uid: string,
  role: string,
  status = 'activa',
): Promise<void> {
  await allow(db, uid);
  await addAccount(db, uid, role, status);
}

async function insertMaterial(db: D1Database, id: string, sentinel: string): Promise<void> {
  await db
    .prepare(
      'INSERT OR REPLACE INTO records(entity, id, revision, seq, created_seq, fields) VALUES(?, ?, ?, ?, ?, ?)',
    )
    .bind('material', id, 1, 1, 1, JSON.stringify({ name: sentinel }))
    .run();
}

async function tableCounts(db: D1Database): Promise<Record<string, number>> {
  const row = await db
    .prepare(
      'SELECT ' +
        '(SELECT COUNT(*) FROM devices) AS devices, ' +
        '(SELECT COUNT(*) FROM accounts) AS accounts, ' +
        '(SELECT COUNT(*) FROM allowlist) AS allowlist, ' +
        '(SELECT COUNT(*) FROM records) AS records, ' +
        '(SELECT COUNT(*) FROM applied_ops) AS applied_ops, ' +
        '(SELECT COUNT(*) FROM change_log) AS change_log, ' +
        '(SELECT COUNT(*) FROM meta) AS meta'
    )
    .first<Record<string, number>>();
  if (row === null) {
    throw new Error('tableCounts returned no row');
  }
  return row;
}

async function expectServerError(res: Response): Promise<void> {
  expect(res.status).toBe(500);
  const text = await res.text();
  expect(text).toContain('server_error');
  expect(text).not.toContain('credential');
  expect(text).not.toContain('deviceId');
  expect(text).not.toContain('idToken');
  expect(text).not.toContain('stack');
}

it('roles explícitos y compatibilidad histórica', async () => {
  const db = env.DB;
  const kv = env.KV;
  const workshopId = crypto.randomUUID();
  const e = bindings(db, kv, workshopId);

  const adminId = crypto.randomUUID();
  const collaboratorId = crypto.randomUUID();
  const pendingId = crypto.randomUUID();
  const allowlistedNoRowId = crypto.randomUUID();
  const orphanAdminId = crypto.randomUUID();
  const unknownId = crypto.randomUUID();
  const legacyFounderId = crypto.randomUUID();

  await seedIdentity(db, kv, workshopId);
  await addMember(db, adminId, 'admin');
  await addMember(db, collaboratorId, 'colaboradora');
  await addMember(db, pendingId, 'colaboradora', 'pendiente');
  await allow(db, allowlistedNoRowId);
  await addAccount(db, orphanAdminId, 'admin', 'activa');
  await allow(db, legacyFounderId);

  const missingDevice = await api(e, '/account', { method: 'GET' });
  expect(missingDevice.status).toBe(401);

  const pendingToken = await signToken({ sub: pendingId });
  const pendingLink = await api(e, '/link', postJson({ idToken: pendingToken }));
  expect(pendingLink.status).toBe(403);
  const pendingRow = await db
    .prepare('SELECT role, status FROM accounts WHERE uid = ? AND removed_at IS NULL')
    .bind(pendingId)
    .first<{ role: string; status: string }>();
  expect(pendingRow?.role).toBe('colaboradora');
  expect(pendingRow?.status).toBe('pendiente');

  const unknownToken = await signToken({ sub: unknownId });
  const unknownLink = await api(e, '/link', postJson({ idToken: unknownToken }));
  expect(unknownLink.status).toBe(403);
  expect(
    await db.prepare('SELECT uid FROM accounts WHERE uid = ?').bind(unknownId).first<{ uid: string }>(),
  ).toBeNull();

  const allowlistedNoRowToken = await signToken({ sub: allowlistedNoRowId });
  const allowlistedNoRowLink = await api(e, '/link', postJson({ idToken: allowlistedNoRowToken }));
  expect(allowlistedNoRowLink.status).toBe(403);
  expect(
    await db
      .prepare('SELECT uid FROM accounts WHERE uid = ?')
      .bind(allowlistedNoRowId)
      .first<{ uid: string }>(),
  ).toBeNull();

  const orphanToken = await signToken({ sub: orphanAdminId });
  const orphanLink = await api(e, '/link', postJson({ idToken: orphanToken }));
  expect(orphanLink.status).toBe(403);

  const wrongAudienceToken = await signToken({ sub: adminId, audience: 'other' });
  const wrongAudience = await api(e, '/link', postJson({ idToken: wrongAudienceToken }));
  expect(wrongAudience.status).toBe(401);

  const adminLink = await linkOk(e, await signToken({ sub: adminId }));
  expect(adminLink.credential.length).toBeGreaterThan(0);
  const adminMe = await api(e, '/account', getAuth(adminLink.credential));
  expect(adminMe.status).toBe(200);
  expect((await adminMe.json<RoleResponse>()).role).toBe('admin');

  const collaboratorLink = await linkOk(e, await signToken({ sub: collaboratorId }));
  const collaboratorMe = await api(e, '/account', getAuth(collaboratorLink.credential));
  expect(collaboratorMe.status).toBe(200);
  expect((await collaboratorMe.json<RoleResponse>()).role).toBe('colaboradora');
  const collaboratorAccounts = await api(e, '/accounts', getAuth(collaboratorLink.credential));
  expect(collaboratorAccounts.status).toBe(403);

  const listRes = await api(e, '/accounts', getAuth(adminLink.credential));
  expect(listRes.status).toBe(200);
  const list = await listRes.json<AccountsResponse>();
  const listed = list.accounts.map((account) => account.uid);
  expect(listed).toContain(adminId);
  expect(listed).toContain(collaboratorId);
  expect(listed).not.toContain(allowlistedNoRowId);
  expect(listed).not.toContain(orphanAdminId);

  const requesterId = crypto.randomUUID();
  await allow(db, requesterId);
  const requesterToken = await signToken({ sub: requesterId });
  const requestRes = await api(
    e,
    '/accounts/request',
    postJson({ name: `Solicitud ${crypto.randomUUID()}`, idToken: requesterToken }),
  );
  expect(requestRes.ok).toBe(true);
  expect((await requestRes.json<StatusResponse>()).status).toBe('pendiente');

  const deleteRes = await api(
    e,
    '/account/delete',
    postJson({ idToken: await signToken({ sub: adminId }) }, adminLink.credential),
  );
  expect(deleteRes.status).toBe(400);
  const deleteBody = await deleteRes.json<{ account: string }>();
  expect(deleteBody.account).toBe('last_admin');
  const stillAdmin = await api(e, '/account', getAuth(adminLink.credential));
  expect(stillAdmin.status).toBe(200);

  const revokePath = `/devices/${encodeURIComponent(adminLink.deviceId)}/revoke`;
  const freshUnapprovedToken = await signToken({ sub: pendingId });
  const freshRevokeRes = await api(
    e,
    revokePath,
    postJson({ idToken: freshUnapprovedToken }, adminLink.credential),
  );
  expect(freshRevokeRes.status).toBe(403);
  expect((await api(e, '/account', getAuth(adminLink.credential))).status).toBe(200);

  const orphanRevokeRes = await api(
    e,
    revokePath,
    postJson({ idToken: orphanToken }, adminLink.credential),
  );
  expect(orphanRevokeRes.status).toBe(403);
  expect((await api(e, '/account', getAuth(adminLink.credential))).status).toBe(200);

  expect(
    await db
      .prepare('SELECT uid FROM accounts WHERE uid = ?')
      .bind(legacyFounderId)
      .first<{ uid: string }>(),
  ).toBeNull();
  const legacyFounderToken = await signToken({ sub: legacyFounderId });
  const legacyLinkRes = await callLink({ idToken: legacyFounderToken });
  expect(legacyLinkRes.status).toBe(200);
  const legacyLink = await legacyLinkRes.json<LinkResponse>();
  expect(legacyLink.credential.length).toBeGreaterThan(0);
});

it('pausa por recursos cruzados y recuperación', async () => {
  const db = env.DB;
  const kv = env.KV;
  const workshopId = crypto.randomUUID();
  const adminId = crypto.randomUUID();

  await seedIdentity(db, kv, workshopId);
  await addMember(db, adminId, 'admin');
  const token = await signToken({ sub: adminId });
  const valid = bindings(db, kv, workshopId);

  const beforeMissing = await tableCounts(db);
  const missingEnv: Env = {
    ...env,
    DB: db,
    KV: kv,
    WORKSHOP_ID: undefined,
    DIAGNOSTICS: '1',
  };
  await expectServerError(await api(missingEnv, '/link', postJson({ idToken: token })));
  expect(await tableCounts(db)).toEqual(beforeMissing);

  const otherId = crypto.randomUUID();
  await db
    .prepare("INSERT OR REPLACE INTO meta(key, value) VALUES('workshop_id', ?)")
    .bind(otherId)
    .run();
  await kv.put('workshop_id', workshopId);
  const beforeDbMismatch = await tableCounts(db);
  await expectServerError(await api(valid, '/link', postJson({ idToken: token })));
  expect(await tableCounts(db)).toEqual(beforeDbMismatch);

  await db
    .prepare("INSERT OR REPLACE INTO meta(key, value) VALUES('workshop_id', ?)")
    .bind(workshopId)
    .run();
  await kv.put('workshop_id', otherId);
  const beforeKvMismatch = await tableCounts(db);
  await expectServerError(await api(valid, '/link', postJson({ idToken: token })));
  expect(await tableCounts(db)).toEqual(beforeKvMismatch);

  await db
    .prepare("INSERT OR REPLACE INTO meta(key, value) VALUES('workshop_id', ?)")
    .bind(workshopId)
    .run();
  await kv.put('workshop_id', workshopId);

  const rejectingKv = new Proxy(kv, {
    get(target, property, receiver) {
      if (property === 'get') {
        return async () => {
          throw new Error('KV get rejected');
        };
      }
      return Reflect.get(target, property, receiver);
    },
  });
  const rejectingEnv = bindings(db, rejectingKv, workshopId);
  const beforeReject = await tableCounts(db);
  await expectServerError(await api(rejectingEnv, '/link', postJson({ idToken: token })));
  expect(await tableCounts(db)).toEqual(beforeReject);

  const recovered = await linkOk(valid, token);
  expect(recovered.credential.length).toBeGreaterThan(0);
  const health = await isolated.fetch(new Request(BASE_URL + '/health', { method: 'GET' }), valid);
  expect(health.status).toBe(200);
  expect(await health.text()).toContain('ok');
});

it('dos talleres con claves repetidas y revocación', async () => {
  const dbA = env.DB;
  const kvA = env.KV;
  const dbB = env.OTHER_DB;
  const kvB = env.OTHER_KV;
  const wsA = crypto.randomUUID();
  const wsB = crypto.randomUUID();
  const adminA = crypto.randomUUID();
  const adminB = crypto.randomUUID();
  const outsider = crypto.randomUUID();

  await seedIdentity(dbA, kvA, wsA);
  await seedIdentity(dbB, kvB, wsB);
  await addMember(dbA, adminA, 'admin');
  await addMember(dbB, adminB, 'admin');

  const eA = bindings(dbA, kvA, wsA);
  const eB = bindings(dbB, kvB, wsB);
  const linkA = await linkOk(eA, await signToken({ sub: adminA }));
  const linkB = await linkOk(eB, await signToken({ sub: adminB }));
  expect(linkA.credential.length).toBeGreaterThan(0);
  expect(linkB.credential.length).toBeGreaterThan(0);

  const foreign = await api(eA, '/account', getAuth(linkB.credential));
  expect(foreign.status).toBe(401);

  const outsiderLink = await api(
    eA,
    '/link',
    postJson({ idToken: await signToken({ sub: outsider }) }),
  );
  expect(outsiderLink.status).toBe(403);

  const materialId = crypto.randomUUID();
  const sentinelA = `A-${crypto.randomUUID()}`;
  const sentinelB = `B-${crypto.randomUUID()}`;
  await insertMaterial(dbA, materialId, sentinelA);
  await insertMaterial(dbB, materialId, sentinelB);

  const pullA = await api(
    eA,
    `/pull?cursor=0&epoch=${encodeURIComponent(String(linkA.epoch))}`,
    getAuth(linkA.credential, {
      'x-protocol-version': String(PROTOCOL_VERSION),
      'x-workshop-id': wsB,
    }),
  );
  expect(pullA.status).toBe(200);
  const textA = await pullA.text();
  expect(textA).toContain(sentinelA);
  expect(textA).not.toContain(sentinelB);

  const pullB = await api(
    eB,
    `/pull?cursor=0&epoch=${encodeURIComponent(String(linkB.epoch))}`,
    getAuth(linkB.credential, {
      'x-protocol-version': String(PROTOCOL_VERSION),
      'x-workshop-id': wsA,
    }),
  );
  expect(pullB.status).toBe(200);
  const textB = await pullB.text();
  expect(textB).toContain(sentinelB);
  expect(textB).not.toContain(sentinelA);

  const imageKey = '0123456789abcdef0123456789abcdef';
  const imageA = new Uint8Array([255, 216, 255, 11]);
  const imageB = new Uint8Array([255, 216, 255, 22]);

  const putA = await api(eA, `/images/${imageKey}`, {
    method: 'PUT',
    headers: { authorization: `Device ${linkA.credential}`, 'content-type': 'image/jpeg' },
    body: imageA,
  });
  expect(putA.status).toBe(201);

  const putB = await api(eB, `/images/${imageKey}`, {
    method: 'PUT',
    headers: { authorization: `Device ${linkB.credential}`, 'content-type': 'image/jpeg' },
    body: imageB,
  });
  expect(putB.status).toBe(201);

  const getA = await api(eA, `/images/${imageKey}`, getAuth(linkA.credential));
  expect(getA.status).toBe(200);
  const gotA = new Uint8Array(await getA.arrayBuffer());

  const getB = await api(eB, `/images/${imageKey}`, getAuth(linkB.credential));
  expect(getB.status).toBe(200);
  const gotB = new Uint8Array(await getB.arrayBuffer());

  expect(gotA).toEqual(imageA);
  expect(gotB).toEqual(imageB);
  expect(gotA).not.toEqual(gotB);

  await dbA.prepare('DELETE FROM allowlist WHERE uid = ?').bind(adminA).run();
  const revoked = await api(eA, '/account', getAuth(linkA.credential));
  expect(revoked.status).toBe(401);
  expect(await revoked.text()).toContain('device_revoked');

  const stillB = await api(eB, '/account', getAuth(linkB.credential));
  expect(stillB.status).toBe(200);
  expect((await stillB.json<RoleResponse>()).role).toBe('admin');
});
