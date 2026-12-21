import { SELF, env } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Fields, Operation } from '../../shared/src/protocol/types';
import { PROTOCOL_VERSION } from '../../shared/src/protocol/types';
import {
  CLIENT_PROFILES_PATH117,
  type ClientProfileProjectionResponse117,
} from '../../shared/src/domain/client-profiles-api117';
import { redemptionId } from '../../shared/src/domain/club-florece';
import { countingDb, QueryBudget } from '../src/db-budget';
import type { Env } from '../src/env';
import {
  joinClientProfiles117,
  keepClientProfilesSeparate117,
  readClientProfilesProjection117,
  splitClientProfiles117,
  undoClientProfileOperation117,
} from '../src/client-profile-store117';
import { readClientGroup, readClubGroup } from '../src/club';
import { push } from '../src/sync';
import { BASE_URL, clientFields, deviceOf, newClient, quoteFields, serverRecord, type TestClient } from './helpers';

const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;
const TEST_WORKSHOP_ID = 'cl629-workshop-fixture';

beforeEach(async () => {
  await env.DB.prepare(
    "INSERT OR REPLACE INTO meta (key, value) VALUES ('workshop_id', ?)",
  ).bind(TEST_WORKSHOP_ID).run();
});

async function epochOf(): Promise<{ epoch: string }> {
  const row = await env.DB.prepare("SELECT value FROM meta WHERE key = 'epoch'").first<{ value: string }>();
  return { epoch: row?.value ?? '' };
}

async function revisionOf(clientId: string): Promise<number> {
  return (await serverRecord('client', clientId))?.revision ?? 0;
}

async function putRecord(entity: string, recordId: string, fields: Fields): Promise<void> {
  await env.DB.prepare(
    `INSERT OR REPLACE INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields)
     VALUES (?, ?, 1, NULL, 'prueba', (SELECT COALESCE(MAX(seq), 0) + 1 FROM records),
             (SELECT COALESCE(MAX(seq), 0) + 1 FROM records), NULL, ?)`,
  ).bind(entity, recordId, JSON.stringify(fields)).run();
}

function graphRaceDb(onSnapshot: () => Promise<void>): D1Database {
  let fired = false;
  const wrap = (statement: D1PreparedStatement): D1PreparedStatement => new Proxy(statement, {
    get(target, property) {
      if (property === 'bind') {
        const bind = target.bind.bind(target) as (...values: unknown[]) => D1PreparedStatement;
        return (...args: unknown[]) => wrap(bind(...args));
      }
      if (property === 'first') {
        const first = target.first.bind(target) as (...values: unknown[]) => unknown;
        return async (...args: unknown[]) => {
          if (!fired) {
            fired = true;
            await onSnapshot();
          }
          return first(...args);
        };
      }
      const value = Reflect.get(target, property, target) as unknown;
      return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
    },
  });
  return new Proxy(env.DB, {
    get(target, property) {
      if (property === 'prepare') {
        return (query: string) => {
          const statement = target.prepare(query);
          return query.includes('WITH watched(id)') ? wrap(statement) : statement;
        };
      }
      const value = Reflect.get(target, property, target) as unknown;
      return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
    },
  });
}

async function clientOp(
  client: TestClient,
  entity: 'client' | 'quote' | 'order',
  entityId: string,
  kind: Operation['kind'],
  fields: Fields,
  extra: Partial<Operation> = {},
): Promise<Operation> {
  return {
    opId: crypto.randomUUID(),
    deviceId: client.link.deviceId,
    entity,
    entityId,
    kind,
    fields,
    protocolVersion: PROTOCOL_VERSION,
    ...extra,
  };
}

async function createPair(owner: TestClient, prefix = 'cl629'): Promise<{ a: string; b: string }> {
  const a = id(`${prefix}a`);
  const b = id(`${prefix}b`);
  await owner.engine.create('client', a, clientFields(owner, {
    name: 'Ana Ficticia', phone: '+525512345678', notes: 'Nota privada A',
  }));
  await owner.engine.create('client', b, clientFields(owner, {
    name: 'Duplicada Ficticia', phone: '+5215512345678', notes: 'Nota privada B',
  }));
  expect((await owner.engine.sync()).state).toBe('synced');
  return { a, b };
}

function peer(clientId: string, revision: number, groupId: string | null = null, groupRevision = 0) {
  return { id: clientId, revision, groupId, groupRevision };
}

describe('fichas reunidas y separadas #629 en Worker/shared', () => {
  it('sugiere sólo por teléfono normalizado, conserva filas y documentos, y proyecta/deshace con recibos mínimos', async () => {
    const owner = await newClient();
    const { a, b } = await createPair(owner);
    const c = id('cl629c');
    await owner.engine.create('client', c, clientFields(owner, {
      name: 'Ana Ficticia', phone: '+525599999999', notes: 'Mismo nombre, otro teléfono',
    }));
    await owner.engine.sync();
    const quoteId = id('quo');
    await owner.engine.create('quote', quoteId, quoteFields(owner, 260, { clientId: a }));
    await owner.engine.sync();
    const beforeA = await serverRecord('client', a);
    const beforeB = await serverRecord('client', b);
    const beforeQuote = await serverRecord('quote', quoteId);

    const projection = await readClientProfilesProjection117(env, '2026-12-20T12:00:00.000Z');
    const pairSuggestion = projection.suggestions.find((entry) => entry.primaryId === a && entry.memberId === b);
    expect(pairSuggestion).toMatchObject({ basis: 'phone', canJoin: true, keptSeparate: false });
    expect(projection.suggestions.some((entry) => entry.pair.includes(c))).toBe(false);

    const { epoch } = await epochOf();
    const joinOp = id('join');
    const joinBody = {
      opId: joinOp,
      epoch,
      primary: peer(a, await revisionOf(a)),
      member: peer(b, await revisionOf(b)),
    };
    const joined = await joinClientProfiles117(env, deviceOf(owner), joinBody, '2026-12-20T12:01:00.000Z');
    expect(joined.status).toBe('applied');
    if (joined.status === 'applied' || joined.status === 'duplicate') {
      expect(joined.receipt).toMatchObject({
        action: 'join',
        primaryId: a,
        memberIds: [a, b],
        canUndo: true,
        reversal: null,
      });
      const serialized = JSON.stringify(joined.receipt);
      for (const secret of ['Ana Ficticia', 'Duplicada Ficticia', 'Nota privada', '5512345678', 'Ramo ficticio']) {
        expect(serialized).not.toContain(secret);
      }
    }
    expect(joined).toMatchObject({ status: 'applied', receipt: { groupId: expect.any(String), groupRevision: 1 } });
    if (joined.status !== 'applied' && joined.status !== 'duplicate') throw new Error('join no aplicado');
    const groupId = joined.receipt.groupId!;
    expect((await serverRecord('client', a))).toEqual(beforeA);
    expect((await serverRecord('client', b))).toEqual(beforeB);
    expect((await serverRecord('quote', quoteId))).toEqual(beforeQuote);
    expect(await readClientGroup(env.DB, a)).toEqual([a, b].sort());
    expect((await readClubGroup(env.DB, a)).clientIds).toEqual([a, b].sort());

    const replay = await joinClientProfiles117(env, deviceOf(owner), joinBody, '2026-12-20T12:02:00.000Z');
    expect(replay.status).toBe('duplicate');
    expect(replay).toMatchObject({ receipt: { opId: joinOp, canUndo: true } });
    const mismatch = await joinClientProfiles117(env, deviceOf(owner), {
      ...joinBody,
      member: peer(b, (await revisionOf(b)) + 1),
    }, '2026-12-20T12:03:00.000Z');
    expect(mismatch).toMatchObject({ status: 'conflict', reason: 'op_id_mismatch' });

    const afterJoin = await readClientProfilesProjection117(env, '2026-12-20T12:04:00.000Z');
    expect(afterJoin.profiles.find((entry) => entry.clientId === a)).toMatchObject({
      primaryId: a,
      sourceMemberIds: [a, b].sort(),
      activeMembership: { groupId, primaryId: a, memberIds: [a, b], active: true },
      splitBlockedReason: null,
    });
    expect(afterJoin.profiles.find((entry) => entry.clientId === a)?.priorJoins[0]).toMatchObject({
      opId: joinOp,
      groupId,
      reversed: false,
    });

    const provider = deviceOf(owner);
    const deleteOp = await clientOp(owner, 'client', b, 'delete', {});
    const blockedDelete = await push(env as Env, provider, [deleteOp], new QueryBudget(1000), Date.parse('2026-12-20T12:05:00.000Z'));
    expect(blockedDelete.results[0]).toMatchObject({ status: 'invalid', reason: 'client_profile_grouped' });
    expect((await serverRecord('client', b))?.deleted_at).toBeNull();

    const binOp = await clientOp(owner, 'client', b, 'update', { binnedAt117: '2026-12-20T12:05:00.000Z' }, { baseRevision: await revisionOf(b) });
    const blockedBin = await push(env as Env, provider, [binOp], new QueryBudget(1000), Date.parse('2026-12-20T12:06:00.000Z'));
    expect(blockedBin.results[0]).toMatchObject({ status: 'invalid', reason: 'client_profile_grouped' });
    expect(JSON.parse((await serverRecord('client', b))!.fields)).not.toHaveProperty('binnedAt117');

    const legacyMerge = await clientOp(owner, 'client', a, 'accept_merge', { otherClientId: b });
    const blockedMerge = await push(env as Env, provider, [legacyMerge], new QueryBudget(1000), Date.parse('2026-12-20T12:07:00.000Z'));
    expect(blockedMerge.results[0]).toMatchObject({ status: 'invalid', reason: 'client_profile_grouped' });
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM client_alias WHERE alias_id IN (?, ?)').bind(a, b).first<{ n: number }>())
      .toMatchObject({ n: 0 });

    const groupedQuoteId = id('quo');
    await owner.engine.create('quote', groupedQuoteId, quoteFields(owner, 280, { clientId: a }));
    expect((await owner.engine.sync()).state).toBe('synced');
    const groupedQuoteBefore = await serverRecord('quote', groupedQuoteId);

    const splitOp = id('split');
    const splitBody = {
      opId: splitOp,
      epoch,
      groupId,
      groupRevision: 1,
      members: [{ id: a, revision: await revisionOf(a) }, { id: b, revision: await revisionOf(b) }],
    };
    const split = await splitClientProfiles117(env, deviceOf(owner), splitBody, '2026-12-20T12:08:00.000Z');
    expect(split).toMatchObject({
      status: 'applied',
      receipt: { action: 'split', groupId, groupRevision: 2, separationReason: 'manual', canUndo: true },
    });
    expect(JSON.stringify(split)).not.toContain('Nota privada');
    expect((await serverRecord('client', a))).toEqual(beforeA);
    expect((await serverRecord('client', b))).toEqual(beforeB);
    expect((await serverRecord('quote', quoteId))).toEqual(beforeQuote);
    const groupedQuoteAfter = await serverRecord('quote', groupedQuoteId);
    expect(groupedQuoteAfter).toEqual(groupedQuoteBefore);
    expect(JSON.parse(groupedQuoteAfter!.fields).clientId).toBe(a);
    const afterSplit = await readClientProfilesProjection117(env, '2026-12-20T12:09:00.000Z');
    expect(afterSplit.profiles.find((entry) => entry.clientId === a)).toMatchObject({
      activeMembership: null,
      separationReason: 'manual',
    });
    expect(afterSplit.profiles.find((entry) => entry.clientId === a)?.priorJoins.some((entry) => entry.opId === joinOp)).toBe(true);

    const undoBody = { opId: splitOp, undoOpId: id('undo'), epoch };
    const undone = await undoClientProfileOperation117(env, deviceOf(owner), undoBody, '2026-12-20T12:10:00.000Z');
    expect(undone).toMatchObject({
      status: 'applied',
      receipt: {
        action: 'split',
        reversal: { opId: undoBody.undoOpId, action: 'undo_split', by: owner.link.deviceCode },
        canUndo: false,
      },
    });
    expect(await undoClientProfileOperation117(env, deviceOf(owner), undoBody, '2026-12-20T12:11:00.000Z'))
      .toMatchObject({ status: 'duplicate', receipt: { reversal: { opId: undoBody.undoOpId } } });
    expect(await undoClientProfileOperation117(env, deviceOf(owner), { ...undoBody, undoOpId: id('undo') }, '2026-12-20T12:12:00.000Z'))
      .toMatchObject({ status: 'conflict', reason: 'already_reverted' });

    const http = await SELF.fetch(`${BASE_URL}${CLIENT_PROFILES_PATH117}`, {
      headers: { authorization: `Device ${owner.link.credential}` },
    });
    expect(http.status).toBe(200);
    const body = await http.json() as ClientProfileProjectionResponse117;
    expect(body.workshop.length).toBeGreaterThan(0);
    expect(body.profiles.find((entry) => entry.clientId === a)?.activeMembership).toMatchObject({ groupId, active: true });
  });

  it('mantener separadas descarta y Deshacer restaura la sugerencia con recibos idempotentes', async () => {
    const owner = await newClient();
    const a = id('sep629a');
    const b = id('sep629b');
    await owner.engine.create('client', a, clientFields(owner, { name: 'Ficticia Uno', phone: '+525512340001' }));
    await owner.engine.create('client', b, clientFields(owner, { name: 'Ficticia Dos', phone: '+5215512340001' }));
    await owner.engine.sync();
    const { epoch } = await epochOf();
    const keepOp = id('keep');
    const body = {
      opId: keepOp,
      epoch,
      primary: peer(a, await revisionOf(a)),
      member: peer(b, await revisionOf(b)),
    };
    const kept = await keepClientProfilesSeparate117(env, deviceOf(owner), body, '2026-12-20T13:00:00.000Z');
    expect(kept).toMatchObject({
      status: 'applied',
      receipt: { action: 'keep_separate', pair: [a, b], separationReason: 'kept_separate', canUndo: true },
    });
    expect((await keepClientProfilesSeparate117(env, deviceOf(owner), body, '2026-12-20T13:01:00.000Z')).status).toBe('duplicate');
    expect((await keepClientProfilesSeparate117(env, deviceOf(owner), { ...body, opId: id('keep') }, '2026-12-20T13:02:00.000Z')))
      .toMatchObject({ status: 'invalid', reason: 'already_separate' });
    const hidden = await readClientProfilesProjection117(env, '2026-12-20T13:03:00.000Z');
    const suggestion = hidden.suggestions.find((entry) => entry.pair.includes(a) && entry.pair.includes(b));
    expect(suggestion).toMatchObject({ keptSeparate: true, canJoin: false, separationReason: 'kept_separate' });
    const undo = await undoClientProfileOperation117(env, deviceOf(owner), { opId: keepOp, undoOpId: id('undo'), epoch }, '2026-12-20T13:04:00.000Z');
    expect(undo).toMatchObject({ status: 'applied', receipt: { reversal: { action: 'undo_keep_separate' } } });
    const restored = await readClientProfilesProjection117(env, '2026-12-20T13:05:00.000Z');
    expect(restored.suggestions.find((entry) => entry.pair.includes(a) && entry.pair.includes(b))).toMatchObject({
      keptSeparate: false,
      canJoin: true,
    });
  });

  it('protege la atribución del Club: bloquea unir con canjes duplicados y separar si libera sellos', async () => {
    const owner = await newClient();
    const a = id('clb629a');
    const b = id('clb629b');
    await owner.engine.create('client', a, clientFields(owner, { name: 'Club Ficticia A', phone: '+525512342001' }));
    await owner.engine.create('client', b, clientFields(owner, { name: 'Club Ficticia B', phone: '+5215512342001' }));
    await owner.engine.sync();
    const { epoch } = await epochOf();
    for (const prefix of [a, b]) {
      for (let index = 1; index <= 4; index += 1) {
        const orderId = `${prefix}-ord-${index}`;
        await putRecord('order', orderId, {
          clientId: prefix, state: 'entregado', itemsCents: 60000, totalCents: 60000,
          createdAt: '2026-06-10T18:00:00.000Z', createdBy: owner.link.uid,
        });
        await putRecord('payment', `${prefix}-pay-${index}`, {
          orderId, amountCents: 60000, method: 'efectivo', effectiveDate: '2026-06-10',
          createdAt: '2026-06-10T18:00:00.000Z', createdBy: owner.link.uid,
        });
      }
    }
    const joinOp = id('clubjoin');
    const joined = await joinClientProfiles117(env, deviceOf(owner), {
      opId: joinOp,
      epoch,
      primary: peer(a, await revisionOf(a)),
      member: peer(b, await revisionOf(b)),
    }, '2026-12-20T14:00:00.000Z');
    expect(joined).toMatchObject({ status: 'applied', receipt: { action: 'join' } });
    if (joined.status !== 'applied' && joined.status !== 'duplicate') throw new Error('join club no aplicado');
    const groupId = joined.receipt.groupId!;

    const holder = a < b ? a : b;
    const redId = redemptionId(holder, 1);
    await putRecord('redemption', redId, {
      createdBy: owner.link.uid, createdAt: '2026-12-20T14:01:00.000Z', clientId: holder, cardNumber: 1,
      attempt: 1, giftOrderId: `${redId}-r1`, redeemedAt: '2026-12-20T14:01:00.000Z',
      redeemedBy: owner.link.uid, undoneAt: null,
    });

    const split = await splitClientProfiles117(env, deviceOf(owner), {
      opId: id('clubsplit'), epoch, groupId, groupRevision: 1,
      members: [{ id: a, revision: await revisionOf(a) }, { id: b, revision: await revisionOf(b) }],
    }, '2026-12-20T14:02:00.000Z');
    expect(split).toMatchObject({ status: 'invalid', reason: 'club_attribution_insufficient' });
    const projection = await readClientProfilesProjection117(env, '2026-12-20T14:03:00.000Z');
    expect(projection.profiles.find((entry) => entry.clientId === a)).toMatchObject({
      activeMembership: { groupId, active: true },
      splitBlockedReason: 'club_attribution_insufficient',
      separationReason: 'club_attribution_insufficient',
    });
    expect(await env.DB.prepare('SELECT revision FROM records WHERE entity = ? AND id = ?')
      .bind('reserved', `cp117:group:${groupId}`).first<{ revision: number }>()).toMatchObject({ revision: 1 });

    // Dos fichas separadas con un canje de la misma tarjeta no se pueden unir sin ambigüedad.
    const e = id('club629e');
    const f = id('club629f');
    await owner.engine.create('client', e, clientFields(owner, { name: 'Club Ficticia E', phone: '+525512342002' }));
    await owner.engine.create('client', f, clientFields(owner, { name: 'Club Ficticia F', phone: '+5215512342002' }));
    await owner.engine.sync();
    for (const prefix of [e, f]) {
      for (let index = 1; index <= 8; index += 1) {
        const orderId = `${prefix}-ord-${index}`;
        await putRecord('order', orderId, {
          clientId: prefix, state: 'entregado', itemsCents: 60000, totalCents: 60000,
          createdAt: '2026-06-10T18:00:00.000Z', createdBy: owner.link.uid,
        });
        await putRecord('payment', `${prefix}-pay-${index}`, {
          orderId, amountCents: 60000, method: 'efectivo', effectiveDate: '2026-06-10',
          createdAt: '2026-06-10T18:00:00.000Z', createdBy: owner.link.uid,
        });
      }
      const holder2 = e < f ? e : f;
      const redId2 = redemptionId(holder2, 1);
      await putRecord('redemption', `${redId2}-${prefix}`, {
        createdBy: owner.link.uid, createdAt: '2026-12-20T14:04:00.000Z', clientId: prefix, cardNumber: 1,
        attempt: 1, giftOrderId: `${prefix}-gift`, redeemedAt: '2026-12-20T14:04:00.000Z',
        redeemedBy: owner.link.uid, undoneAt: null,
      });
    }
    const blockedJoin = await joinClientProfiles117(env, deviceOf(owner), {
      opId: id('clubjoin2'), epoch,
      primary: peer(e, await revisionOf(e)), member: peer(f, await revisionOf(f)),
    }, '2026-12-20T14:05:00.000Z');
    expect(blockedJoin).toMatchObject({ status: 'invalid', reason: 'club_attribution_insufficient' });
  });

  it('mantiene alias histórico #91 en la proyección y protege reintentos tras cambio de época o permiso', async () => {
    const owner = await newClient();
    const live = id('legacy629a');
    const absorbed = id('legacy629b');
    await owner.engine.create('client', live, clientFields(owner, { name: 'Legado Ficticio', phone: '+525512343001' }));
    await owner.engine.create('client', absorbed, clientFields(owner, { name: 'Absorbido Ficticio', phone: '+525512343001' }));
    await owner.engine.sync();
    await env.DB.batch([
      env.DB.prepare('INSERT INTO client_alias (alias_id, target_id) VALUES (?, ?)').bind(absorbed, live),
      env.DB.prepare(`UPDATE records SET deleted_at = '2026-12-20T15:00:00.000Z', fields = '{}', revision = revision + 1
                      WHERE entity = 'client' AND id = ?`).bind(absorbed),
    ]);
    const projection = await readClientProfilesProjection117(env, '2026-12-20T15:01:00.000Z');
    const profile = projection.profiles.find((entry) => entry.clientId === live);
    expect(profile).toMatchObject({
      primaryId: live,
      legacyAliasIds: [absorbed],
    });
    expect(profile?.sourceMemberIds).toEqual(expect.arrayContaining([live, absorbed]));

    const second = id('legacy629c');
    await owner.engine.create('client', second, clientFields(owner, { name: 'Otra Ficticia', phone: '+5215512343001' }));
    await owner.engine.sync();
    const { epoch } = await epochOf();
    const body = {
      opId: id('epochjoin'), epoch,
      primary: peer(live, await revisionOf(live)),
      member: peer(second, await revisionOf(second)),
    };
    const wrongEpoch = await joinClientProfiles117(env, deviceOf(owner), { ...body, epoch: 'epoch-vieja' }, '2026-12-20T15:02:00.000Z');
    expect(wrongEpoch).toMatchObject({ status: 'conflict', reason: 'epoch_changed' });
    expect(await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM records
       WHERE entity = 'reserved' AND json_extract(fields, '$.kind') = 'client-profile-op'
         AND json_extract(fields, '$.opId') = ?`,
    ).bind(body.opId).first<{ n: number }>()).toMatchObject({ n: 0 });

    await env.DB.prepare('UPDATE devices SET revoked_at = ? WHERE id = ?')
      .bind('2026-12-20T15:03:00.000Z', owner.link.deviceId).run();
    const revoked = await joinClientProfiles117(env, deviceOf(owner), body, '2026-12-20T15:04:00.000Z');
    expect(revoked).toMatchObject({ status: 'invalid', reason: 'session_revoked' });
    await env.DB.prepare('UPDATE devices SET revoked_at = NULL WHERE id = ?').bind(owner.link.deviceId).run();
    // La sesión recuperada conserva body y puede reintentarse con el mismo recibo exacto.
    const recovered = await joinClientProfiles117(env, deviceOf(owner), body, '2026-12-20T15:05:00.000Z');
    expect(recovered.status).toBe('applied');
  });

  it('aborta sin escribir si la revisión de una ficha cambia antes del lote', async () => {
    const owner = await newClient();
    const { a, b } = await createPair(owner, 'race629');
    const { epoch } = await epochOf();
    let fired = false;
    const db = new Proxy(env.DB, {
      get(target, property) {
        if (property === 'batch') {
          return async (statements: D1PreparedStatement[]) => {
            if (!fired) {
              fired = true;
              await env.DB.prepare('UPDATE records SET revision = revision + 1 WHERE entity = ? AND id = ?')
                .bind('client', b).run();
            }
            return target.batch(statements);
          };
        }
        const value = Reflect.get(target, property, target) as unknown;
        return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
      },
    });
    const result = await joinClientProfiles117({ ...env, DB: db } as Env, deviceOf(owner), {
      opId: id('racejoin'), epoch,
      primary: peer(a, await revisionOf(a)), member: peer(b, await revisionOf(b) - 1),
    }, '2026-12-20T16:00:00.000Z');
    // Primero falla la revisión exacta de la petición; el guard interno se comprueba con la revisión vigente.
    expect(result).toMatchObject({ status: 'conflict', reason: 'stale_client_revision' });
    const race = await joinClientProfiles117({ ...env, DB: db } as Env, deviceOf(owner), {
      opId: id('racejoin2'), epoch,
      primary: peer(a, await revisionOf(a)), member: peer(b, await revisionOf(b)),
    }, '2026-12-20T16:01:00.000Z');
    expect(race).toMatchObject({ status: 'conflict', reason: 'stale_client_revision' });
    expect(await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM records
       WHERE entity = 'reserved' AND json_extract(fields, '$.kind') = 'client-profile-group'
         AND (json_extract(fields, '$.memberIds') LIKE '%"' || ? || '"%'
           OR json_extract(fields, '$.memberIds') LIKE '%"' || ? || '"%')`,
    ).bind(a, b).first<{ n: number }>()).toMatchObject({ n: 0 });
  });

  it('aborta con club_changed si un alias #91 entra entre la lectura del grafo y la instantánea del Club', async () => {
    const owner = await newClient();
    const { a, b } = await createPair(owner, 'graphrace629');
    const c = id('graphrace629c');
    await owner.engine.create('client', c, clientFields(owner, { name: 'Alias Ficticia', phone: '+525599999901' }));
    await owner.engine.sync();
    const beforeA = await serverRecord('client', a);
    const beforeB = await serverRecord('client', b);
    const beforeC = await serverRecord('client', c);
    const { epoch } = await epochOf();
    const joinOp = id('graphracejoin');
    let raced = false;
    const db = graphRaceDb(async () => {
      raced = true;
      await env.DB.batch([
        env.DB.prepare('INSERT INTO client_alias (alias_id, target_id) VALUES (?, ?)').bind(c, a),
        env.DB.prepare("INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES ('client', ?, 'merge', ?, ?)")
          .bind(c, owner.link.deviceCode, '2026-12-20T18:00:00.000Z'),
      ]);
    });
    const result = await joinClientProfiles117({ ...env, DB: db } as Env, deviceOf(owner), {
      opId: joinOp,
      epoch,
      primary: peer(a, await revisionOf(a)),
      member: peer(b, await revisionOf(b)),
    }, '2026-12-20T18:01:00.000Z');
    expect(raced).toBe(true);
    expect(result).toMatchObject({ status: 'conflict', reason: 'club_changed' });
    expect(await serverRecord('client', a)).toEqual(beforeA);
    expect(await serverRecord('client', b)).toEqual(beforeB);
    expect(await serverRecord('client', c)).toEqual(beforeC);
    const { results: reservedRows } = await env.DB.prepare(
      `SELECT id FROM records WHERE entity = 'reserved' AND (
         id = ? OR json_extract(fields, '$.opId') = ?
         OR (json_extract(fields, '$.kind') = 'client-profile-group'
           AND EXISTS (
             SELECT 1 FROM json_each(json_extract(fields, '$.memberIds')) AS member
             WHERE member.value IN (?, ?)
           ))
       )`,
    ).bind(`cp117:op:${joinOp}`, joinOp, a, b).all<{ id: string }>();
    expect(reservedRows).toEqual([]);
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM change_log WHERE entity = 'reserved' AND entity_id = ?")
      .bind(`cp117:op:${joinOp}`).first<{ n: number }>()).toMatchObject({ n: 0 });
    expect(await env.DB.prepare('SELECT target_id FROM client_alias WHERE alias_id = ?').bind(c)
      .first<{ target_id: string }>()).toMatchObject({ target_id: a });
  });

  it('proyecta 51 recibos sintéticos keep_separate exactos sin N+1 en D1', async () => {
    const owner = await newClient();
    const a = id('bulk629a');
    const b = id('bulk629b');
    await owner.engine.create('client', a, clientFields(owner, { name: 'Ficticia Masiva A', phone: '+525512345501' }));
    await owner.engine.create('client', b, clientFields(owner, { name: 'Ficticia Masiva B', phone: '+5215512345501' }));
    await owner.engine.sync();
    const { epoch } = await epochOf();
    const keepOp = id('keepbulk');
    const kept = await keepClientProfilesSeparate117(env, deviceOf(owner), {
      opId: keepOp,
      epoch,
      primary: peer(a, await revisionOf(a)),
      member: peer(b, await revisionOf(b)),
    }, '2026-12-20T17:00:00.000Z');
    expect(kept).toMatchObject({
      status: 'applied',
      receipt: { opId: keepOp, action: 'keep_separate', pair: [a, b], separationReason: 'kept_separate', canUndo: true },
    });
    if (kept.status !== 'applied' && kept.status !== 'duplicate') throw new Error('keep separate no aplicado');
    const headerRow = await env.DB.prepare(
      "SELECT fields FROM records WHERE entity = 'reserved' AND id = ?",
    ).bind(`cp117:op:${keepOp}`).first<{ fields: string }>();
    expect(headerRow).not.toBeNull();
    const baseHeader = JSON.parse(headerRow!.fields) as Record<string, unknown>;
    const syntheticOpIds: string[] = [];
    for (let index = 1; index <= 51; index += 1) {
      const syntheticOpId = `synthetic-keep-${String(index).padStart(2, '0')}`;
      syntheticOpIds.push(syntheticOpId);
      await putRecord('reserved', `cp117:op:${syntheticOpId}`, {
        ...baseHeader,
        opId: syntheticOpId,
        identity: index.toString(16).padStart(64, '0'),
      } as unknown as Fields);
    }
    const budget = new QueryBudget();
    const projection = await readClientProfilesProjection117(
      { ...env, DB: countingDb(env.DB, budget) } as Env,
      '2026-12-20T17:01:00.000Z',
    );
    const fixtureOpIds = new Set([keepOp, ...syntheticOpIds]);
    const fixtureReceipts = projection.receipts.filter((receipt) => fixtureOpIds.has(receipt.opId));
    expect(fixtureReceipts).toHaveLength(1 + syntheticOpIds.length);
    expect(new Set(fixtureReceipts.map((receipt) => receipt.opId))).toEqual(fixtureOpIds);
    expect(new Set(projection.receipts.map((receipt) => receipt.opId)).size).toBe(projection.receipts.length);
    expect(fixtureReceipts.find((receipt) => receipt.opId === keepOp)).toEqual(kept.receipt);
    for (const syntheticOpId of syntheticOpIds) {
      const receipt = fixtureReceipts.find((entry) => entry.opId === syntheticOpId);
      expect(receipt).toEqual({ ...kept.receipt, opId: syntheticOpId });
      expect(receipt?.canUndo).toBe(true);
    }
    expect(budget.used).toBeLessThan(50);
  });
});
