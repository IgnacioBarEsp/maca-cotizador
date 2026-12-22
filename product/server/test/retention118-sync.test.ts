import { SELF, env } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';
import { MemoryRecordStore } from '../../shared/src/protocol/memory-store';
import { fromRemote, type LocalRecord } from '../../shared/src/protocol/store';
import type { Fields, Operation, RemoteRecord } from '../../shared/src/protocol/types';
import { ORDER_BINNED_FIELD117, ORDER_MARKS_ENTITY118 } from '../../shared/src/domain/order-marks118';
import { validateRecord } from '../../shared/src/domain/dictionary';
import { encodeTrack117 } from '../../shared/src/domain/tracking117';
import { QueryBudget } from '../src/db-budget';
import type { Env } from '../src/env';
import {
  RETENTION_TOMBSTONE_FIELDS118,
} from '../../shared/src/domain/retention118';
import {
  getRetentionProjection118,
  runAutoPurge118,
  updateRetentionPolicy118,
} from '../src/retention-workshop118';
import { pullBody, push } from '../src/sync';
import { publicTrack, TRACK_PATH, type TrackEnv } from '../src/tracking';
import { BASE_URL, deviceOf, newClient, orderFields, paymentFields, quoteFields, serverRecord, type TestClient } from './helpers';

const T0 = Date.parse('2026-12-10T10:00:00Z');
const DAY = 24 * 60 * 60 * 1000;
const id = () => crypto.randomUUID();
const iso = (ms: number) => new Date(ms).toISOString();
const TRACK_CODE = 'B2C3D4F5G6';

let initialEpoch = '';
beforeEach(async () => {
  if (!initialEpoch) {
    const row = await env.DB.prepare("SELECT value FROM meta WHERE key = 'epoch'").first<{ value: string }>();
    initialEpoch = row?.value ?? '';
  }
  await env.DB.batch([
    env.DB.prepare("DELETE FROM records WHERE entity IN ('retentionPolicy118', 'retentionAction118', 'retentionAudit118')"),
    env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind(initialEpoch),
  ]);
});

async function put(entity: string, recordId: string, fields: Fields): Promise<void> {
  await env.DB.batch([
    env.DB.prepare("INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES (?, ?, 'create', 'prueba', ?)").bind(entity, recordId, iso(T0)),
    env.DB.prepare(
      `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields, received)
       VALUES (?, ?, 1, NULL, 'D0', last_insert_rowid(), last_insert_rowid(), NULL, ?, NULL)`,
    ).bind(entity, recordId, JSON.stringify(fields)),
  ]);
}

async function send(
  user: TestClient,
  entity: Operation['entity'],
  entityId: string,
  kind: Operation['kind'],
  fields: Fields,
  at: number,
  baseRevision?: number,
) {
  const budget = new QueryBudget();
  const op: Operation = {
    opId: id(), deviceId: user.link.deviceId, entity, entityId, kind, fields, protocolVersion: 1,
    ...(baseRevision === undefined ? {} : { baseRevision, prevOpId: null }),
  };
  const result = await push({ ...env, DB: env.DB } as Env, deviceOf(user), [op], budget, at);
  return result.results[0]!;
}

async function binOrderSidecar(user: TestClient, orderId: string, at: number) {
  return send(user, ORDER_MARKS_ENTITY118, orderId, 'create', {
    createdBy: user.link.uid, createdAt: iso(at), orderId, [ORDER_BINNED_FIELD117]: iso(at),
  }, at, 0);
}

async function enablePurge(user: TestClient, at: number) {
  const projection = await getRetentionProjection118(env, deviceOf(user));
  return updateRetentionPolicy118(env, deviceOf(user), {
    action: 'enable', confirmed: true, epoch: projection.epoch, baseRevision: projection.policy.revision,
  }, at);
}

// Frozen v1.17 copy: it knows neither retention entities nor sanitized tombstone fields. The store must keep the
// pull page whole (unknown laterals included) and the known-record reader discards deleted fields before validation.
const FROZEN_ENTITIES_117 = ['setting', 'material', 'model', 'client', 'quote', 'order', 'payment', 'redemption'] as const;
function frozenFromRemote117(record: RemoteRecord): LocalRecord {
  return {
    entity: record.entity,
    id: record.id,
    revision: record.revision,
    lastOpId: record.lastOpId,
    updatedBy: record.updatedBy,
    seq: record.seq,
    deleted: record.deleted,
    fields: record.deleted ? {} : { ...record.fields },
  };
}
function frozenReadOrder117(record: LocalRecord | undefined): LocalRecord | null {
  // Same order as v1.17 readOrder: a deleted row returns before the strict dictionary validates partial fields.
  if (!record || record.entity !== 'order' || record.deleted || validateRecord('order', record.fields)) return null;
  return record;
}
function frozenReadOrders117(records: readonly LocalRecord[]) {
  return records.filter((record) => (FROZEN_ENTITIES_117 as readonly string[]).includes(record.entity)
    && frozenReadOrder117(record) !== null);
}

describe('#651 sincronización, recarga y compatibilidad v1.17', () => {
  it('purga con reservas durables, conserva folio/totales saneados tras pull, no resucita y no corta el pull v1.17', async () => {
    const user = await newClient();
    const quoteId = id();
    const purgeable = id();
    const paid = id();
    const paymentId = id();
    const quote = quoteFields(user, 1000);
    const purgeableFolio = `${user.link.deviceCode}-0651`;
    const paidFolio = `${user.link.deviceCode}-0652`;
    const imageKey = 'a'.repeat(32);

    const purgeableFields: Fields = orderFields(user, quoteId, quote, {
      folio: purgeableFolio,
      state: 'entregado',
      deliveredAt: iso(T0),
      modality: 'envio',
      deliveryDate: '2026-12-20',
      itemsCents: 1000,
      shippingCents: 50,
      totalCents: 1050,
      description: 'Ramo Privado Ficticio',
      recipientName: 'Destinataria Ficticia',
      recipientPhone: '+525550000020',
      address: 'Calle Privada Ficticia 1',
      cardMessage: 'Mensaje privado',
      notes: 'Nota privada',
      stateHistory: JSON.stringify([{
        from: 'pendiente_anticipo', to: 'confirmado', at: iso(T0), by: user.link.uid, reason: 'Motivo privado',
      }]),
      deliveryHistory: JSON.stringify([{
        deliveredAt: iso(T0), deliveryCapturedAt: iso(T0), deliveryCapturedBy: user.link.uid,
        receiverName: 'Receptora Ficticia', receiverRelation: 'Amistad',
      }]),
      ruleOverrides: JSON.stringify([{
        rule: 'anticipo', reason: 'Acuerdo privado', at: iso(T0), by: user.link.uid,
      }]),
      imageKeys: JSON.stringify([imageKey]),
      imageNotes: JSON.stringify({ [imageKey]: 'Foto privada' }),
      track117: encodeTrack117({ on: true }),
      trackCode117: TRACK_CODE,
      trackSince117: iso(T0 - DAY),
    });
    const paidFields: Fields = orderFields(user, quoteId, quote, {
      folio: paidFolio,
      state: 'entregado',
      deliveryDate: '2026-12-21',
      deliveredAt: iso(T0),
      deliveryCapturedAt: iso(T0),
      deliveryCapturedBy: user.link.uid,
      deliveryHistory: JSON.stringify([{
        deliveredAt: iso(T0), deliveryCapturedAt: iso(T0), deliveryCapturedBy: user.link.uid,
        receiverName: null, receiverRelation: null,
      }]),
      itemsCents: 2000,
      shippingCents: 0,
      totalCents: 2000,
      paymentChecks117: JSON.stringify({
        [paymentId]: { issue: 'duplicado', by: user.link.uid, at: iso(T0) },
      }),
    });

    await put('quote', quoteId, quote);
    await put('order', purgeable, purgeableFields);
    await put('order', paid, paidFields);
    await put('payment', paymentId, paymentFields(user, paid, 500, {
      createdAt: iso(T0), effectiveDate: '2026-12-10',
    }));
    // Same durable reservations a real order gets from the Worker: neither is deleted by retention.
    await env.DB.batch([
      env.DB.prepare('INSERT INTO folios (folio, order_id) VALUES (?, ?)').bind(purgeableFolio, purgeable),
      env.DB.prepare('INSERT INTO order_quote (quote_id, order_id) VALUES (?, ?)').bind(quoteId, purgeable),
      env.DB.prepare('INSERT INTO folios (folio, order_id) VALUES (?, ?)').bind(paidFolio, paid),
    ]);

    await enablePurge(user, T0);
    expect(await binOrderSidecar(user, purgeable, T0 + DAY)).toMatchObject({ status: 'applied' });
    expect(await binOrderSidecar(user, paid, T0 + DAY)).toMatchObject({ status: 'applied' });

    const trackEnv: TrackEnv = { DB: env.DB, KV: env.KV, DIAGNOSTICS: '1', PUBLIC_TRACK: '1' };
    const trackRequest = () => new Request('https://maca.invalid' + TRACK_PATH, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.9' },
      body: JSON.stringify({ folio: purgeableFolio, code: TRACK_CODE }),
    });
    expect((await publicTrack(trackRequest(), trackEnv, new URL(trackRequest().url), iso(T0 + DAY)))?.status).toBe(200);

    // The paid order is skipped because of its live payment; the clean order is purged with a minimal tombstone.
    expect(await runAutoPurge118(env, T0 + 31 * DAY)).toMatchObject({ purged: 1, skipped: 1, active: true });
    expect((await serverRecord('order', paid))?.deleted_at).toBeNull();
    expect((await serverRecord('payment', paymentId))?.deleted_at).toBeNull();
    const tombstones = await env.DB.prepare('SELECT folio, order_id FROM folios WHERE order_id IN (?, ?)').bind(purgeable, paid).all<{ folio: string; order_id: string }>();
    expect(tombstones.results).toHaveLength(2);
    expect(await env.DB.prepare('SELECT 1 AS ok FROM order_quote WHERE order_id = ? AND quote_id = ?').bind(purgeable, quoteId).first()).toEqual({ ok: 1 });

    // The order keeps only non-personal bookkeeping fields in D1; nothing from the private fixture survives.
    const dbTombstone = await serverRecord('order', purgeable);
    expect(dbTombstone?.deleted_at).not.toBeNull();
    const preserved = JSON.parse(dbTombstone?.fields ?? '{}') as Fields;
    expect(preserved).toMatchObject({ folio: purgeableFolio, itemsCents: 1000, shippingCents: 50, totalCents: 1050, state: 'entregado' });
    expect(JSON.stringify(preserved)).not.toMatch(/Ficticia|Privada|525550000020|Mensaje privado|Nota privada|Foto privada|Receptora|Motivo|Acuerdo/);
    expect(preserved).not.toHaveProperty('lines');
    expect(preserved).not.toHaveProperty('deliveryHistory');
    expect(preserved).not.toHaveProperty('stateHistory');
    expect(preserved).not.toHaveProperty('ruleOverrides');
    expect(preserved).not.toHaveProperty('paymentChecks117');

    // Public tracking closes for the purged order; the live paid order and its review check stay untouched.
    const goneTrack = await publicTrack(trackRequest(), trackEnv, new URL(trackRequest().url), iso(T0 + 31 * DAY));
    expect(goneTrack?.status).toBe(404);
    expect(await goneTrack?.json()).toEqual({ error: 'not_found' });
    expect(JSON.parse((await serverRecord('order', paid))?.fields ?? '{}')).toMatchObject({
      folio: paidFolio, totalCents: 2000, paymentChecks117: expect.stringContaining(paymentId),
    });

    // Sync/pull after purge: tombstone projection reaches phones, minimal and without private fields.
    const epoch = await env.DB.prepare("SELECT value FROM meta WHERE key = 'epoch'").first<{ value: string }>();
    const rawPull = JSON.parse(await pullBody(env, deviceOf(user), 0, epoch?.value ?? '')) as {
      nextCursor: number; records: RemoteRecord[];
    };
    const pulledTombstone = rawPull.records.find((record) => record.entity === 'order' && record.id === purgeable);
    expect(pulledTombstone).toMatchObject({ deleted: true });
    const expectedKeys = ['createdAt', 'deliveredAt', 'deliveryDate', 'folio', 'itemsCents', 'modality', 'origin', 'quoteId', 'shippingCents', 'state', 'totalCents'];
    expect(Object.keys(pulledTombstone!.fields).sort()).toEqual(expectedKeys);
    expect(RETENTION_TOMBSTONE_FIELDS118.order).toEqual(expect.arrayContaining(Object.keys(pulledTombstone!.fields)));
    expect(JSON.stringify(pulledTombstone!.fields)).not.toMatch(/Ficticia|Privada|525550000020|Mensaje privado|Nota privada|Foto privada|receiver|address|lines/);
    expect(fromRemote(pulledTombstone!)).toMatchObject({ deleted: true, fields: pulledTombstone!.fields });
    expect(rawPull.records.some((record) => (record.entity as string).startsWith('retention'))).toBe(false);
    expect(rawPull.records.find((record) => record.entity === 'order' && record.id === paid)).toMatchObject({ deleted: false });

    // The real HTTP pull route also omits internal policy/action/audit rows and still sends the sanitized tombstone.
    const httpPullResponse = await SELF.fetch(`${BASE_URL}/api/v1/pull?cursor=0&epoch=${encodeURIComponent(epoch?.value ?? '')}`, {
      headers: { authorization: `Device ${user.link.credential}`, 'x-protocol-version': '7' },
    });
    expect(httpPullResponse.status).toBe(200);
    const httpPull = await httpPullResponse.json() as { records: RemoteRecord[] };
    expect(httpPull.records.some((record) => (record.entity as string).startsWith('retention'))).toBe(false);
    expect(httpPull.records.find((record) => record.entity === 'order' && record.id === purgeable)).toMatchObject({
      deleted: true, fields: pulledTombstone!.fields,
    });

    // Frozen v1.17 store receives the whole pull page (with the sanitized tombstone, no internal ledgers)
    // without cutting it; its old fromRemote drops tombstone fields and old order readers keep the live order only.
    const frozenStore = new MemoryRecordStore();
    await frozenStore.applyPullPage(httpPull.records.map(frozenFromRemote117), { cursor: String(rawPull.nextCursor) });
    const frozenRecords = await frozenStore.listRecords();
    expect(frozenRecords).toHaveLength(httpPull.records.length);
    expect(frozenRecords.find((record) => record.entity === 'order' && record.id === purgeable)).toMatchObject({
      deleted: true, fields: {},
    });
    expect(frozenRecords.some((record) => (record.entity as string).startsWith('retention'))).toBe(false);
    expect(frozenReadOrder117(frozenRecords.find((record) => record.entity === 'order' && record.id === purgeable))).toBeNull();
    expect(frozenReadOrders117(frozenRecords).map((record) => record.id)).not.toContain(purgeable);
    expect(frozenReadOrders117(frozenRecords).map((record) => record.id)).toContain(paid);

    // An old v1.17 writer cannot resurrect the deleted order or remove its folio reservation.
    const oldWrite = await send(user, 'order', purgeable, 'update', { notes: 'Intento v1.17' }, T0 + 32 * DAY, pulledTombstone!.revision);
    expect(oldWrite).toMatchObject({ status: 'gone' });
    const afterOldWrite = await serverRecord('order', purgeable);
    expect(afterOldWrite?.deleted_at).not.toBeNull();
    expect(JSON.parse(afterOldWrite?.fields ?? '{}')).toEqual(pulledTombstone!.fields);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM folios WHERE order_id = ?').bind(purgeable).first<{ n: number }>()).toEqual({ n: 1 });
    expect((await serverRecord('quote', quoteId))?.deleted_at).toBeNull();
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM records WHERE entity = ? AND id = ? AND deleted_at IS NULL")
      .bind('retentionAudit118', `pur-${iso(T0 + 31 * DAY).slice(0, 10).replaceAll('-', '')}`)
      .first<{ n: number }>()).toEqual({ n: 1 });
  });
});
