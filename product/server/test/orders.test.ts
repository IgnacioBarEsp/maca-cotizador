import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { SyncEngine } from '../../shared/src/protocol/engine';
import { deliveriesOf, type DeliveryEvent, type OrderState, type StateChange } from '../../shared/src/domain/order';
import type { Fields, Operation } from '../../shared/src/protocol/types';
import { countingDb, QueryBudget } from '../src/db-budget';
import type { Env } from '../src/env';
import { push } from '../src/sync';
import { acceptedQuote, confirmOrderFields, deviceOf, newClient, orderFields, paymentFields, quoteFields, serverRecord, type TestClient } from './helpers';

const asOf = Date.parse('2026-11-29T06:00:00Z');
const id = () => crypto.randomUUID();
const op = (user: TestClient, entity: Operation['entity'], entityId: string, kind: Operation['kind'], fields: Fields, extras: Partial<Operation> = {}): Operation =>
  ({ opId: id(), deviceId: user.link.deviceId, entity, entityId, kind, fields, protocolVersion: 1, ...extras });

function send(user: TestClient, operation: Operation, DB: D1Database = env.DB, now = asOf) {
  const budget = new QueryBudget();
  return push({ ...env, DB: countingDb(DB, budget) } as Env, deviceOf(user), [operation], budget, now);
}

async function count(sql: string, ...values: string[]) {
  return (await env.DB.prepare(sql).bind(...values).first<{ n: number }>())?.n;
}

function intercept(run: (next: () => Promise<D1Result[]>, statements: D1PreparedStatement[]) => Promise<D1Result[]>): D1Database {
  return new Proxy(env.DB, {
    get(target, property) {
      if (property === 'batch') return (statements: D1PreparedStatement[]) => run(() => target.batch(statements), statements);
      const value = Reflect.get(target, property, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

function raceBeforeBatch() {
  let arrivals = 0;
  let release!: () => void;
  const barrier = new Promise<void>((resolve) => { release = resolve; });
  return intercept(async (next) => {
    arrivals += 1;
    if (arrivals === 2) release();
    await barrier;
    return next();
  });
}

async function ownOrder(user: TestClient) {
  const quote = id();
  const accepted = await acceptedQuote(user, quote);
  await user.engine.sync();
  const oid = id();
  const fields = orderFields(user, quote, accepted, { folio: user.link.deviceCode + '-0001' });
  const create = op(user, 'order', oid, 'create', fields);
  return { quote, oid, fields, create };
}

describe('orders on the Worker', () => {
  it('allows only one of two conversions whose batches are prepared before either commits', async () => {
    const [a, b] = await Promise.all([newClient(), newClient()]);
    const { quote, create, fields } = await ownOrder(a);
    const competing = op(b, 'order', id(), 'create', { ...fields, folio: b.link.deviceCode + '-0001', createdBy: b.link.uid });
    const race = raceBeforeBatch();
    const results = (await Promise.all([send(a, create, race), send(b, competing, race)])).flatMap(({ results }) => results);
    const winner = results.find(({ status }) => status === 'applied');
    expect(winner?.record?.id).toBeDefined();
    expect(results.find(({ status }) => status === 'conflict')).toMatchObject({ reason: 'order_exists', record: { id: winner?.record?.id } });
    expect(await count('SELECT COUNT(*) AS n FROM order_quote WHERE quote_id = ?', quote)).toBe(1);
    expect(await count("SELECT COUNT(*) AS n FROM records WHERE entity='order' AND id IN (?, ?)", create.entityId, competing.entityId)).toBe(1);
  });

  it('allows only one of two reversals whose batches are prepared before either commits', async () => {
    const [a, b] = await Promise.all([newClient(), newClient()]);
    const { create, oid } = await ownOrder(a);
    await send(a, create);
    const original = op(a, 'payment', id(), 'append', paymentFields(a, oid, 400));
    await send(a, original);
    const reverse = (actor: TestClient) => op(actor, 'payment', id(), 'append', paymentFields(actor, oid, -400, { reverses: original.entityId }));
    const race = raceBeforeBatch();
    const left = reverse(a);
    const right = reverse(b);
    const results = (await Promise.all([send(a, left, race), send(b, right, race)])).flatMap(({ results }) => results);
    expect(results.filter(({ status }) => status === 'applied')).toHaveLength(1);
    expect(results.find(({ status }) => status === 'conflict')).toMatchObject({ reason: 'already_reversed' });
    expect(await count('SELECT COUNT(*) AS n FROM payment_reversal WHERE reverses = ?', original.entityId)).toBe(1);
    expect(await count("SELECT COUNT(*) AS n FROM records WHERE entity='payment' AND id IN (?, ?)", left.entityId, right.entityId)).toBe(1);
  });

  it.each([false, true])('keeps a rejected conversion across engine restart after a second client deletes its quote (advance %s)', async (hasAdvance) => {
    const [a, b] = await Promise.all([newClient(), newClient()]);
    const { quote, oid, fields } = await ownOrder(a);
    const capturedPayment = hasAdvance ? { id: id(), fields: paymentFields(a, oid, 400) } : undefined;
    await a.engine.createOrder(oid, { ...fields, state: hasAdvance ? 'confirmado' : 'pendiente_anticipo' }, undefined, capturedPayment);
    await send(b, op(b, 'quote', quote, 'delete', {}));
    expect(await a.engine.sync()).toMatchObject({ gone: 1, pending: 0 });
    const restarted = new SyncEngine(a.store, a.transport, { deviceId: a.link.deviceId, deviceCode: a.link.deviceCode }, id);
    expect(await restarted.sync()).toMatchObject({ pushed: 0, pending: 0 });
    expect(await a.store.listFailed()).toMatchObject([{ reason: 'gone', op: {
      entityId: oid, fields: { quoteId: quote, description: fields.description }, ...(capturedPayment && { initialPayment: capturedPayment }),
    } }]);
    expect(await a.store.getRecord('order', oid)).toMatchObject({ deleted: true });
  });

  it('preserves the original shipping delivery when a second florist corrects and delivers again', async () => {
    const [a, b] = await Promise.all([newClient(), newClient()]);
    const { create, oid, fields } = await ownOrder(a);
    expect((await send(a, { ...create, fields: { ...fields, modality: 'envio', address: 'Calle ficticia', shiftId: 'turno1' } })).results[0]?.status).toBe('applied');
    const history: StateChange[] = [];
    let revision = 1;
    let state: OrderState = 'pendiente_anticipo';
    const at = '2026-11-29T06:00:00Z';
    const move = async (actor: TestClient, to: OrderState, details: Fields = {}, reason?: string) => {
      const next = [...history, { from: state, to, at, by: actor.link.uid, ...(reason && { reason }) }];
      const result = (await send(actor, op(actor, 'order', oid, 'update', { ...details, state: to, stateHistory: JSON.stringify(next) }, { baseRevision: revision }))).results[0];
      if (result?.status === 'applied') { history.splice(0, history.length, ...next); revision += 1; state = to; }
      return result;
    };
    expect((await move(a, 'confirmado', confirmOrderFields(a)))?.status).toBe('applied');
    for (const step of ['en_produccion', 'listo', 'en_camino'] as const) expect((await move(a, step))?.status).toBe('applied');
    const first: DeliveryEvent = { deliveredAt: '2026-11-29T05:49:00Z', deliveryCapturedAt: at, deliveryCapturedBy: a.link.uid, receiverName: 'Receptora ficticia A', receiverRelation: 'Madre' };
    const second: DeliveryEvent = { ...first, deliveredAt: '2026-11-29T05:59:00Z', deliveryCapturedBy: b.link.uid, receiverName: 'Receptora ficticia B', receiverRelation: 'Hermana' };
    expect((await move(a, 'entregado', { ...first, deliveryHistory: JSON.stringify([first]) }))?.status).toBe('applied');
    expect(await move(b, 'pendiente_anticipo')).toMatchObject({ status: 'invalid', reason: 'bad_fields:stateHistory:transicion' });
    expect((await move(b, 'en_camino', {}, 'Corrección ficticia'))?.status).toBe('applied');
    expect(await move(b, 'entregado', { ...second, deliveryHistory: JSON.stringify([{ ...first, receiverName: 'Alterado' }, second]) }))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:deliveryHistory:auditoria' });
    expect((await move(b, 'entregado', { ...second, deliveryHistory: JSON.stringify([first, second]) }))?.status).toBe('applied');
    expect(deliveriesOf(JSON.parse((await serverRecord('order', oid))!.fields))).toEqual([first, second]);
  });

  it('rolls back a failed counter batch and repeats the same canonical order on retry', async () => {
    const user = await newClient();
    const quote = id();
    const oid = id();
    const accepted = quoteFields(user, 1000, { entry: 'mostrador', status: 'aceptada', acceptedAt: '2026-11-26T19:00:00Z' });
    const fields = orderFields(user, quote, accepted, { folio: user.link.deviceCode + '-0001', state: 'confirmado' });
    const payment = id();
    const initialPayment = { id: payment, fields: paymentFields(user, oid, 400) };
    const create = op(user, 'order', oid, 'create', fields, { counterQuote: { fields: accepted, baseRevision: 0 }, initialPayment });
    const failing = intercept(async (_, statements) => env.DB.batch([
      ...statements.slice(0, -1),
      env.DB.prepare('INSERT INTO abort_guard (must_not_be_null) VALUES (NULL)'),
    ]));
    await expect(send(user, create, failing)).resolves.toMatchObject({ results: [], retries: 4 });
    expect(await serverRecord('quote', quote)).toBeNull();
    expect(await serverRecord('order', oid)).toBeNull();
    expect(await serverRecord('payment', payment)).toBeNull();
    expect(await count('SELECT COUNT(*) AS n FROM applied_ops WHERE op_id = ?', create.opId)).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM change_log WHERE entity_id IN (?, ?, ?)', quote, oid, payment)).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM order_quote WHERE quote_id = ?', quote)).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM folios WHERE order_id = ?', oid)).toBe(0);
    const applied = (await send(user, create)).results[0];
    const again = (await send(user, create)).results[0];
    expect(applied).toMatchObject({
      status: 'applied', record: { fields: { folio: fields.folio, folioReview: false } },
      related: [{ id: payment, fields: { amountCents: 400 } }],
    });
    expect(applied?.related?.[0]?.seq).toBe(Number(applied?.record?.seq) + 1);
    expect(again).toEqual({ ...applied, status: 'duplicate' });
    expect(JSON.parse((await serverRecord('quote', quote))!.fields).status).toBe('aceptada');
  });

  it('refuses a counter sale over a draft the retention anonymized (#97)', async () => {
    const user = await newClient();
    const quote = id();
    const draft = quoteFields(user, 1000, { entry: 'mostrador', status: 'borrador' });
    expect((await send(user, op(user, 'quote', quote, 'create', draft))).results[0]?.status).toBe('applied');
    await env.DB.prepare("UPDATE records SET fields = json_set(json_remove(fields, '$.imageKeys'), '$.anonymizedAt', '2026-11-28T00:00:00Z') WHERE entity = 'quote' AND id = ?").bind(quote).run();
    const accepted = { ...draft, status: 'aceptada', acceptedAt: '2026-11-26T19:00:00Z' };
    const oid = id();
    const fields = orderFields(user, quote, accepted, { folio: user.link.deviceCode + '-0001', state: 'confirmado' });
    const create = op(user, 'order', oid, 'create', fields, { counterQuote: { fields: accepted, baseRevision: 1 }, initialPayment: { id: id(), fields: paymentFields(user, oid, 400) } });
    expect((await send(user, create)).results[0]).toMatchObject({ status: 'invalid', reason: 'anonymized' });
    expect(JSON.parse((await serverRecord('quote', quote))!.fields)).toMatchObject({ status: 'borrador', anonymizedAt: '2026-11-28T00:00:00Z' });
    expect(await serverRecord('order', oid)).toBeNull();
  });

  it('rejects forged inherited fields and keeps the quote reserved after deletion', async () => {
    const user = await newClient();
    const { create, oid, quote, fields } = await ownOrder(user);
    for (const [key, value] of Object.entries({ modelId: 'inventado', variantId: 'inventado', clientId: 'inventado', description: 'Otra cosa', itemsCents: 900, imageKeys: '["' + 'a'.repeat(32) + '"]', lines: '[{"type":"ajuste","label":"Ramo falso","amountCents":100,"applyFactor":false}]' })) {
      const changed = { ...fields, [key]: value, ...(key === 'itemsCents' ? { totalCents: value } : {}) };
      expect((await send(user, { ...create, fields: changed })).results[0]).toMatchObject({ status: 'invalid', reason: 'quote_snapshot:' + key });
    }
    expect((await send(user, { ...create, fields: { ...fields, createdBy: 'falso' } })).results[0]?.reason).toBe('bad_fields:createdBy:autor');
    expect((await send(user, create)).results[0]?.status).toBe('applied');
    await send(user, op(user, 'order', oid, 'delete', {}));
    expect((await send(user, op(user, 'order', id(), 'create', fields))).results[0]).toMatchObject({ status: 'conflict', reason: 'order_exists', record: { id: oid, deleted: true } });
    expect(await count('SELECT COUNT(*) AS n FROM order_quote WHERE quote_id = ?', quote)).toBe(1);
  });

  it.each([false, true])('commits a payment only if the order is active in the batch (reversal %s)', async (reverse) => {
    const user = await newClient();
    const { create, oid } = await ownOrder(user);
    await send(user, create);
    const original = op(user, 'payment', id(), 'append', paymentFields(user, oid, 400));
    if (reverse) await send(user, original);
    const payment = op(user, 'payment', id(), 'append', reverse
      ? paymentFields(user, oid, -400, { reverses: original.entityId }) : paymentFields(user, oid, 400));
    const deletion = op(user, 'order', oid, 'delete', {});
    const racing = intercept(async (next) => {
      await send(user, deletion);
      return next();
    });
    expect(await send(user, payment, racing)).toMatchObject({ retries: 1, results: [{ status: 'gone' }] });
    expect(await serverRecord('payment', payment.entityId)).toBeNull();
    expect(await count('SELECT COUNT(*) AS n FROM applied_ops WHERE op_id = ?', payment.opId)).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM change_log WHERE entity_id = ?', payment.entityId)).toBe(0);
    expect(await count('SELECT COUNT(*) AS n FROM payment_reversal WHERE payment_id = ?', payment.entityId)).toBe(0);

    const nextOrder = await ownOrder(user);
    await send(user, nextOrder.create);
    const winning = op(user, 'payment', id(), 'append', paymentFields(user, nextOrder.oid, 400));
    await send(user, winning);
    await send(user, op(user, 'order', nextOrder.oid, 'delete', {}));
    expect((await serverRecord('payment', winning.entityId))?.deleted_at).toBeNull();
  });

  it('binds transitions and payments to the signed-in author and preserves earlier audit', async () => {
    const user = await newClient();
    const { create, oid } = await ownOrder(user);
    await send(user, create);
    const confirmation = confirmOrderFields(user);
    const update = op(user, 'order', oid, 'update', confirmation, { baseRevision: 1 });
    expect((await send(user, { ...update, fields: { ...confirmation, stateHistory: String(confirmation.stateHistory).replace(user.link.uid, 'falso') } })).results[0]?.reason).toBe('bad_fields:stateHistory:auditoria');
    expect((await send(user, update)).results[0]?.status).toBe('applied');
    expect((await send(user, op(user, 'order', oid, 'update', { stateHistory: '[]' }, { baseRevision: 2 }))).results[0]?.reason).toBe('bad_fields:stateHistory:auditoria');
    const future = paymentFields(user, oid, 400, { effectiveDate: '2026-11-30' });
    expect((await send(user, op(user, 'payment', id(), 'append', future))).results[0]?.reason).toBe('bad_fields:effectiveDate:futuro');
    // 05:59 UTC is still 28 Nov in the shop; a phone a minute ahead already says 29 Nov.
    const beforeShopMidnight = asOf - 60_000;
    const aheadDay = paymentFields(user, oid, 400, { effectiveDate: '2026-11-29' });
    expect((await send(user, op(user, 'payment', id(), 'append', aheadDay), env.DB, beforeShopMidnight)).results[0]?.status).toBe('applied');
    expect((await send(user, op(user, 'payment', id(), 'append', future), env.DB, beforeShopMidnight)).results[0]?.reason).toBe('bad_fields:effectiveDate:futuro');
    expect((await send(user, op(user, 'payment', id(), 'append', paymentFields(user, oid, 400, { createdBy: 'falso' })))).results[0]?.reason).toBe('bad_fields:createdBy:autor');
  });

  it('allows six hours of skew in capture and effective instants and validates delivery authorship', async () => {
    const user = await newClient();
    const { create, oid } = await ownOrder(user);
    await send(user, create);
    const confirmed = confirmOrderFields(user);
    const at = '2026-11-29T12:00:00Z';
    const by = user.link.uid;
    const history = JSON.parse(String(confirmed.stateHistory));
    await send(user, op(user, 'order', oid, 'update', confirmed, { baseRevision: 1 }));
    history.push({ from: 'confirmado', to: 'en_produccion', at, by });
    await send(user, op(user, 'order', oid, 'update', { state: 'en_produccion', stateHistory: JSON.stringify(history) }, { baseRevision: 2 }));
    history.push({ from: 'en_produccion', to: 'listo', at, by });
    await send(user, op(user, 'order', oid, 'update', { state: 'listo', stateHistory: JSON.stringify(history) }, { baseRevision: 3 }));
    history.push({ from: 'listo', to: 'entregado', at, by });
    const fields = { state: 'entregado', deliveredAt: '2026-11-29T05:55:00Z', deliveryCapturedAt: at, deliveryCapturedBy: by, stateHistory: JSON.stringify(history) };
    const deliver = (patch: Fields) => send(user, op(user, 'order', oid, 'update', { ...fields, ...patch }, { baseRevision: 4 }));
    expect((await deliver({ deliveryCapturedBy: 'falso' })).results[0]?.reason).toBe('bad_fields:deliveryCapturedBy:autor');
    expect((await deliver({ deliveryCapturedAt: '2026-11-29T12:00:01Z' })).results[0]?.reason).toBe('bad_fields:deliveryCapturedAt:futuro');
    expect((await deliver({ deliveredAt: '2026-11-29T12:00:01Z' })).results[0]?.reason).toBe('bad_fields:deliveredAt:futuro');
    // A phone a few minutes ahead still records the delivery.
    expect((await deliver({ deliveredAt: '2026-11-29T06:05:00Z' })).results[0]?.status).toBe('applied');
  });

  it('devuelve el pago canónico en related cuando initialPayment colisiona con payment_id_in_use', async () => {
    const [a, b] = await Promise.all([newClient(), newClient()]);
    const orderA = await ownOrder(a);
    const orderB = await ownOrder(b);
    const sharedPaymentId = id();
    const first = op(a, 'order', orderA.oid, 'create', { ...orderA.fields, state: 'confirmado' }, {
      initialPayment: { id: sharedPaymentId, fields: paymentFields(a, orderA.oid, 8800, { effectiveDate: '2026-11-27' }) },
    });
    expect((await send(a, first)).results[0]?.status).toBe('applied');

    const second = op(b, 'order', orderB.oid, 'create', { ...orderB.fields, state: 'confirmado' }, {
      initialPayment: { id: sharedPaymentId, fields: paymentFields(b, orderB.oid, 1200, { effectiveDate: '2026-11-29' }) },
    });
    const result = (await send(b, second)).results[0];
    expect(result).toMatchObject({
      status: 'invalid',
      reason: 'payment_id_in_use',
      related: [{
        id: sharedPaymentId,
        entity: 'payment',
        deleted: false,
        fields: { orderId: orderA.oid, amountCents: 8800, effectiveDate: '2026-11-27' },
      }],
    });
    expect(await serverRecord('order', orderB.oid)).toBeNull();
  });
});
