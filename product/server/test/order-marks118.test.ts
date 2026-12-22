import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import type { Fields, Operation } from '../../shared/src/protocol/types';
import {
  ORDER_ARCHIVED_FIELD118,
  ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118,
  ORDER_BINNED_FIELD117,
  ORDER_CANCELLED_FIELD118,
  ORDER_MARKS_ENTITY118,
  effectiveDeliveryKey118,
} from '../../shared/src/domain/order-marks118';
import { QueryBudget, countingDb } from '../src/db-budget';
import type { DeviceContext, Env } from '../src/env';
import { push } from '../src/sync';
import {
  acceptedQuote, deviceOf, newClient, orderFields, paymentFields, serverRecord, type TestClient,
} from './helpers';

const asOf = Date.parse('2026-11-29T06:00:00Z');
const at = '2026-11-29T05:00:00Z';
const deliveredAt = '2026-11-29T04:00:00.000Z';
const id = () => crypto.randomUUID();
const op = (user: TestClient, entity: Operation['entity'], entityId: string, kind: Operation['kind'], fields: Fields, extras: Partial<Operation> = {}): Operation =>
  ({ opId: id(), deviceId: user.link.deviceId, entity, entityId, kind, fields, protocolVersion: 1, ...extras });

type Role = 'admin' | 'colaboradora';
const device = (user: TestClient, role: Role = 'admin'): DeviceContext =>
  role === 'admin' ? deviceOf(user) : { ...deviceOf(user), role: 'colaboradora', permissions: ['pedidos', 'catalogo'] };

async function send(user: TestClient, operation: Operation, options: { role?: Role; DB?: D1Database; now?: number } = {}) {
  const budget = new QueryBudget();
  return push(
    { ...env, DB: countingDb(options.DB ?? env.DB, budget) } as Env,
    device(user, options.role),
    [operation],
    budget,
    options.now ?? asOf,
  );
}

async function revision(entity: string, entityId: string): Promise<number> {
  return (await serverRecord(entity, entityId))!.revision;
}

async function fields(entity: string, entityId: string): Promise<Fields> {
  return JSON.parse((await serverRecord(entity, entityId))!.fields) as Fields;
}

let folio = 300;
async function orderInState(
  user: TestClient,
  state: 'pendiente_anticipo' | 'confirmado' | 'entregado' | 'cancelado',
  patch: Fields = {},
): Promise<string> {
  const quote = id();
  const accepted = await acceptedQuote(user, quote);
  await user.engine.sync();
  const oid = id();
  folio += 1;
  const create = orderFields(user, quote, accepted, { folio: `${user.link.deviceCode}-0${folio}` });
  expect(await send(user, op(user, 'order', oid, 'create', create))).toMatchObject({ results: [{ status: 'applied' }] });
  const extra: Fields = state === 'entregado'
    ? {
        deliveredAt, deliveryCapturedAt: at, deliveryCapturedBy: user.link.uid,
        receiverName: 'Persona ficticia', receiverRelation: null,
        deliveryHistory: JSON.stringify([{ deliveredAt, deliveryCapturedAt: at, deliveryCapturedBy: user.link.uid, receiverName: 'Persona ficticia', receiverRelation: null }]),
      }
    : state === 'cancelado'
      ? { cancelledAt: at, cancelOutcome: 'credito', cancelNote: 'Acuerdo ficticio' }
      : {};
  const next = { ...(await fields('order', oid)), ...extra, state, ...patch };
  await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'order' AND id = ?").bind(JSON.stringify(next), oid).run();
  return oid;
}

const markCreate = (user: TestClient, orderId: string, patch: Fields = {}) =>
  op(user, ORDER_MARKS_ENTITY118, orderId, 'create', {
    createdBy: user.link.uid, createdAt: at, orderId, ...patch,
  }, { baseRevision: 0, prevOpId: null });

const cancelOp = (user: TestClient, orderId: string, baseRevision: number, cancelledAt = at, companion?: Operation['orderCancel118']) => {
  const fields: Fields = {
    state: 'cancelado', cancelledAt, cancelOutcome: 'ninguno',
    stateHistory: JSON.stringify([{ from: 'pendiente_anticipo', to: 'cancelado', at: cancelledAt, by: user.link.uid }]),
  };
  return op(user, 'order', orderId, 'update', fields, {
    baseRevision,
    prevOpId: null,
    ...(companion ? { orderCancel118: companion } : {}),
  });
};

describe('orderMarks118 in the Worker (#648)', () => {
  it('archives a delivered order without touching order and accepts v1.17 edits on it', async () => {
    const user = await newClient();
    const oid = await orderInState(user, 'entregado');
    const before = await serverRecord('order', oid);
    const archived = await send(user, markCreate(user, oid, { [ORDER_ARCHIVED_FIELD118]: at }));
    expect(archived.results[0]).toMatchObject({ status: 'applied' });
    expect(await fields(ORDER_MARKS_ENTITY118, oid)).toMatchObject({
      orderId: oid, createdBy: user.link.uid, createdAt: at, [ORDER_ARCHIVED_FIELD118]: at,
    });
    expect(await serverRecord('order', oid)).toEqual(before);

    // A v1.17 writer edits the canonical delivered order; the sidecar stays intact and the order has no new keys.
    const edited = await send(user, op(user, 'order', oid, 'update', { notes: 'Nota ficticia' }, {
      baseRevision: before!.revision, prevOpId: null,
    }));
    expect(edited.results[0]).toMatchObject({ status: 'applied' });
    expect(await fields('order', oid)).toMatchObject({ notes: 'Nota ficticia' });
    expect(await fields('order', oid)).not.toHaveProperty(ORDER_ARCHIVED_FIELD118);
    expect(await fields(ORDER_MARKS_ENTITY118, oid)).toMatchObject({ [ORDER_ARCHIVED_FIELD118]: at });
  });

  it('rejects future stamps, malformed patches, wrong states and unknown orders', async () => {
    const user = await newClient();
    const delivered = await orderInState(user, 'entregado');
    const active = await orderInState(user, 'confirmado');
    const future = '2099-01-01T00:00:00Z';
    expect(await send(user, op(user, ORDER_MARKS_ENTITY118, delivered, 'create', {
      createdBy: user.link.uid, createdAt: future, orderId: delivered, [ORDER_ARCHIVED_FIELD118]: at,
    }, { baseRevision: 0, prevOpId: null }))).toMatchObject({
      results: [{ status: 'invalid', reason: 'bad_fields:createdAt:futuro' }],
    });
    for (const key of [ORDER_ARCHIVED_FIELD118, ORDER_BINNED_FIELD117]) {
      expect(await send(user, markCreate(user, delivered, { [key]: future }))).toMatchObject({
        results: [{ status: 'invalid', reason: `bad_fields:${key}:futuro` }],
      });
    }
    expect(await send(user, markCreate(user, id(), { [ORDER_ARCHIVED_FIELD118]: at }))).toMatchObject({
      results: [{ status: 'invalid', reason: 'unknown_order' }],
    });
    expect(await send(user, markCreate(user, delivered, {}))).toMatchObject({
      results: [{ status: 'invalid', reason: 'bad_fields:orderMarks118:marca' }],
    });
    expect(await send(user, markCreate(user, delivered, { [ORDER_ARCHIVED_FIELD118]: at, extra: 'x' }))).toMatchObject({
      results: [{ status: 'invalid', reason: 'bad_fields:extra:desconocido' }],
    });
    expect(await send(user, markCreate(user, active, { [ORDER_ARCHIVED_FIELD118]: at }))).toMatchObject({
      results: [{ status: 'invalid', reason: 'bad_state_transition' }],
    });
    expect(await send(user, markCreate(user, active, { [ORDER_BINNED_FIELD117]: at }))).toMatchObject({
      results: [{ status: 'invalid', reason: 'bad_state_transition' }],
    });
    expect(await send(user, markCreate(user, delivered, { [ORDER_CANCELLED_FIELD118]: at }))).toMatchObject({
      results: [{ status: 'invalid', reason: 'bad_state_transition' }],
    });
    expect(await send(user, markCreate(user, delivered, { [ORDER_ARCHIVED_FIELD118]: at }))).toMatchObject({
      results: [{ status: 'applied' }],
    });
    const rev = await revision(ORDER_MARKS_ENTITY118, delivered);
    expect(await send(user, op(user, ORDER_MARKS_ENTITY118, delivered, 'update', { [ORDER_ARCHIVED_FIELD118]: future }, {
      baseRevision: rev, prevOpId: null,
    }))).toMatchObject({ results: [{ status: 'invalid', reason: `bad_fields:${ORDER_ARCHIVED_FIELD118}:futuro` }] });
    expect(await send(user, op(user, ORDER_MARKS_ENTITY118, delivered, 'update', { [ORDER_CANCELLED_FIELD118]: at }, {
      baseRevision: rev, prevOpId: null,
    }))).toMatchObject({ results: [{ status: 'invalid', reason: 'bad_state_transition' }] });
  });

  it('handles stale revision, idempotent replay, archive + bin, admin recovery and 15-minute own undo', async () => {
    const user = await newClient();
    const oid = await orderInState(user, 'entregado');
    expect(await send(user, markCreate(user, oid, { [ORDER_ARCHIVED_FIELD118]: at }))).toMatchObject({
      results: [{ status: 'applied' }],
    });
    expect(await send(user, op(user, ORDER_MARKS_ENTITY118, oid, 'update', { [ORDER_BINNED_FIELD117]: at }, {
      baseRevision: 0, prevOpId: null,
    }))).toMatchObject({ results: [{ status: 'conflict', reason: 'stale_revision' }] });

    const moveOp = op(user, ORDER_MARKS_ENTITY118, oid, 'update', { [ORDER_BINNED_FIELD117]: at }, {
      baseRevision: 1, prevOpId: null,
    });
    const moved = await send(user, moveOp, { role: 'colaboradora' });
    expect(moved).toMatchObject({ results: [{ status: 'applied' }] });
    expect(await fields(ORDER_MARKS_ENTITY118, oid)).toMatchObject({
      [ORDER_ARCHIVED_FIELD118]: at, [ORDER_BINNED_FIELD117]: at,
    });

    // Retry with the same opId is idempotent and does not duplicate effects.
    expect(await send(user, moveOp, { role: 'colaboradora' })).toMatchObject({
      results: [{ status: 'duplicate' }],
    });
    expect(await revision(ORDER_MARKS_ENTITY118, oid)).toBe(2);

    // A binned order is inert: canonical order edits, deletes and new payments are refused.
    const orderBefore = await serverRecord('order', oid);
    expect(await send(user, op(user, 'order', oid, 'update', { notes: 'Tarde' }, {
      baseRevision: orderBefore!.revision, prevOpId: null,
    }))).toMatchObject({ results: [{ status: 'invalid', reason: 'en_papelera' }] });
    expect(await send(user, op(user, 'order', oid, 'delete', {}))).toMatchObject({
      results: [{ status: 'invalid', reason: 'en_papelera' }],
    });
    expect(await send(user, op(user, 'payment', id(), 'append', paymentFields(user, oid, 100)))).toMatchObject({
      results: [{ status: 'invalid', reason: 'en_papelera' }],
    });
    expect(await serverRecord('order', oid)).toEqual(orderBefore);

    // A collaborator cannot recover without being the mover inside the window...
    expect(await send(user, op(user, ORDER_MARKS_ENTITY118, oid, 'update', { [ORDER_BINNED_FIELD117]: null }, {
      baseRevision: 2, prevOpId: null,
    }), { role: 'colaboradora' })).toMatchObject({ results: [{ status: 'invalid', reason: 'forbidden' }] });
    // ...but the same device's Deshacer with the move as predecessor succeeds; archive mark is preserved.
    const undo = await send(user, op(user, ORDER_MARKS_ENTITY118, oid, 'update', { [ORDER_BINNED_FIELD117]: null }, {
      baseRevision: 2, prevOpId: moveOp.opId,
    }), { role: 'colaboradora', now: asOf + 60_000 });
    expect(undo).toMatchObject({ results: [{ status: 'applied' }] });
    expect(await fields(ORDER_MARKS_ENTITY118, oid)).toMatchObject({
      [ORDER_ARCHIVED_FIELD118]: at, [ORDER_BINNED_FIELD117]: null,
    });

    // Move again and let the 15-minute window pass; an administrator can still recover.
    expect(await send(user, op(user, ORDER_MARKS_ENTITY118, oid, 'update', { [ORDER_BINNED_FIELD117]: at }, {
      baseRevision: 3, prevOpId: null,
    }), { role: 'colaboradora', now: asOf + 120_000 })).toMatchObject({ results: [{ status: 'applied' }] });
    expect(await send(user, op(user, ORDER_MARKS_ENTITY118, oid, 'update', { [ORDER_BINNED_FIELD117]: null }, {
      baseRevision: 4, prevOpId: null,
    }), { role: 'colaboradora', now: asOf + 16 * 60_000 })).toMatchObject({
      results: [{ status: 'invalid', reason: 'forbidden' }],
    });
    expect(await send(user, op(user, ORDER_MARKS_ENTITY118, oid, 'update', { [ORDER_BINNED_FIELD117]: null }, {
      baseRevision: 4, prevOpId: null,
    }), { now: asOf + 20 * 60_000 })).toMatchObject({ results: [{ status: 'applied' }] });
    expect(await fields(ORDER_MARKS_ENTITY118, oid)).toMatchObject({
      [ORDER_ARCHIVED_FIELD118]: at, [ORDER_BINNED_FIELD117]: null,
    });
  });

  it('excludes automatic re-archive only for the effective delivery and preserves it when re-archiving', async () => {
    const user = await newClient();
    const oid = await orderInState(user, 'entregado');
    const effective = effectiveDeliveryKey118(await fields('order', oid));
    expect(effective).toBe(deliveredAt);
    expect(await send(user, markCreate(user, oid, { [ORDER_ARCHIVED_FIELD118]: at }))).toMatchObject({
      results: [{ status: 'applied' }],
    });
    // The scheduled day is not enough: two real deliveries may share that day.
    expect(await send(user, op(user, ORDER_MARKS_ENTITY118, oid, 'update', {
      [ORDER_ARCHIVED_FIELD118]: null, [ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118]: '2026-11-29',
    }, { baseRevision: 1, prevOpId: null }))).toMatchObject({
      results: [{ status: 'invalid', reason: 'bad_fields:autoArchiveExcludedFor118:instante' }],
    });
    expect(await send(user, op(user, ORDER_MARKS_ENTITY118, oid, 'update', {
      [ORDER_ARCHIVED_FIELD118]: null, [ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118]: '2026-11-29T05:30:00.000Z',
    }, { baseRevision: 1, prevOpId: null }))).toMatchObject({
      results: [{ status: 'invalid', reason: 'bad_fields:autoArchiveExcludedFor118:entrega' }],
    });
    expect(await send(user, op(user, ORDER_MARKS_ENTITY118, oid, 'update', {
      [ORDER_ARCHIVED_FIELD118]: null, [ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118]: effective,
    }, { baseRevision: 1, prevOpId: null }))).toMatchObject({ results: [{ status: 'applied' }] });
    expect(await fields(ORDER_MARKS_ENTITY118, oid)).toMatchObject({
      [ORDER_ARCHIVED_FIELD118]: null, [ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118]: effective,
    });
    // Re-archiving the same delivery keeps the exclusion mark intact (Deshacer / manual archive).
    expect(await send(user, op(user, ORDER_MARKS_ENTITY118, oid, 'update', {
      [ORDER_ARCHIVED_FIELD118]: at,
    }, { baseRevision: 2, prevOpId: null }))).toMatchObject({ results: [{ status: 'applied' }] });
    expect(await fields(ORDER_MARKS_ENTITY118, oid)).toMatchObject({
      [ORDER_ARCHIVED_FIELD118]: at, [ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118]: effective,
    });
  });

  it('writes the cancellation mark atomically with the order cancel and covers retry, refusal, old reader and recancel', async () => {
    const user = await newClient();
    const oid = await orderInState(user, 'pendiente_anticipo');
    const before = await serverRecord('order', oid);
    const markFields = { createdBy: user.link.uid, createdAt: at, orderId: oid, [ORDER_CANCELLED_FIELD118]: at };
    const cancel = cancelOp(user, oid, before!.revision, at, {
      kind: 'create', fields: markFields, baseRevision: 0, prevOpId: null, previousFields: null,
    });
    expect(await send(user, cancel)).toMatchObject({ results: [{ status: 'applied' }] });
    expect(await fields('order', oid)).toMatchObject({ state: 'cancelado', cancelledAt: at });
    expect(await fields(ORDER_MARKS_ENTITY118, oid)).toMatchObject({
      orderId: oid, [ORDER_CANCELLED_FIELD118]: at, createdBy: user.link.uid, createdAt: at,
    });
    // Retry with same opId is idempotent and returns the canonical sidecar too.
    const replay = await send(user, cancel);
    expect(replay).toMatchObject({ results: [{ status: 'duplicate' }] });
    expect(replay.results[0]?.related).toEqual(expect.arrayContaining([
      expect.objectContaining({ entity: ORDER_MARKS_ENTITY118, id: oid }),
    ]));
    expect(await revision(ORDER_MARKS_ENTITY118, oid)).toBe(1);

    // Refusal: invalid companion shape rejects the whole operation; neither order nor mark changes.
    const second = await orderInState(user, 'pendiente_anticipo');
    const secondBefore = await serverRecord('order', second);
    const bad = cancelOp(user, second, secondBefore!.revision, at, {
      kind: 'create',
      fields: { createdBy: user.link.uid, createdAt: at, orderId: second, [ORDER_CANCELLED_FIELD118]: '2026-11-29T05:01:00Z' },
      baseRevision: 0, prevOpId: null, previousFields: null,
    });
    expect(await send(user, bad)).toMatchObject({
      results: [{ status: 'invalid', reason: 'bad_fields:orderCancel118:cancelledAt' }],
    });
    expect(await fields('order', second)).toMatchObject({ state: 'pendiente_anticipo' });
    expect(await serverRecord(ORDER_MARKS_ENTITY118, second)).toBeNull();
    const appliedBad = await env.DB.prepare('SELECT 1 AS ok FROM applied_ops WHERE op_id = ?').bind(bad.opId).first();
    expect(appliedBad).toBeNull();

    // Old v1.17 writer cancels without a companion: still valid, remains legacy (no sidecar).
    const legacy = await orderInState(user, 'pendiente_anticipo');
    const legacyBefore = await serverRecord('order', legacy);
    expect(await send(user, cancelOp(user, legacy, legacyBefore!.revision))).toMatchObject({ results: [{ status: 'applied' }] });
    expect(await fields('order', legacy)).toMatchObject({ state: 'cancelado' });
    expect(await serverRecord(ORDER_MARKS_ENTITY118, legacy)).toBeNull();

    // Recancel a reopened order that already has a cancellation mark: one update companion, not a second row.
    const reopened = { ...(await fields('order', oid)), state: 'pendiente_anticipo', stateHistory: '[]' };
    await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'order' AND id = ?").bind(JSON.stringify(reopened), oid).run();
    const beforeRecancel = await serverRecord('order', oid);
    const newAt = '2026-11-29T05:20:00Z';
    const recancel = cancelOp(user, oid, beforeRecancel!.revision, newAt, {
      kind: 'update',
      fields: { [ORDER_CANCELLED_FIELD118]: newAt },
      baseRevision: 1,
      prevOpId: null,
      previousFields: { orderId: oid, createdBy: user.link.uid, createdAt: at, [ORDER_CANCELLED_FIELD118]: at },
    });
    const recancelResult = await send(user, recancel);
    expect(recancelResult).toMatchObject({ results: [{ status: 'applied' }] });
    expect(await fields('order', oid)).toMatchObject({ state: 'cancelado', cancelledAt: newAt });
    expect(await fields(ORDER_MARKS_ENTITY118, oid)).toMatchObject({ [ORDER_CANCELLED_FIELD118]: newAt });
    expect(await revision(ORDER_MARKS_ENTITY118, oid)).toBe(2);

    // Stale recancel companion conflicts atomically: order and mark stay as they were.
    const third = await orderInState(user, 'pendiente_anticipo');
    expect(await send(user, markCreate(user, third, { [ORDER_CANCELLED_FIELD118]: at }))).toMatchObject({
      results: [{ status: 'invalid', reason: 'bad_state_transition' }],
    });
    await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'order' AND id = ?")
      .bind(JSON.stringify({ ...(await fields('order', third)), state: 'cancelado' }), third).run();
    expect(await send(user, markCreate(user, third, { [ORDER_CANCELLED_FIELD118]: at }))).toMatchObject({
      results: [{ status: 'applied' }],
    });
    await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'order' AND id = ?")
      .bind(JSON.stringify({ ...(await fields('order', third)), state: 'pendiente_anticipo', stateHistory: '[]' }), third).run();
    const thirdBefore = await serverRecord('order', third);
    const stale = cancelOp(user, third, thirdBefore!.revision, newAt, {
      kind: 'update', fields: { [ORDER_CANCELLED_FIELD118]: newAt }, baseRevision: 0, prevOpId: null,
      previousFields: { orderId: third, createdBy: user.link.uid, createdAt: at, [ORDER_CANCELLED_FIELD118]: at },
    });
    expect(await send(user, stale)).toMatchObject({ results: [{ status: 'conflict', reason: 'stale_revision' }] });
    expect(await fields('order', third)).toMatchObject({ state: 'pendiente_anticipo' });
    expect(await fields(ORDER_MARKS_ENTITY118, third)).toMatchObject({ [ORDER_CANCELLED_FIELD118]: at });
    expect(await revision(ORDER_MARKS_ENTITY118, third)).toBe(1);
  });
});
