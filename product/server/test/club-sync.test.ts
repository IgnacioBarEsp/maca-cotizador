import { env } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { giftOrderIdFor, redemptionId } from '../../shared/src/domain/club-florece';
import { PROTOCOL_VERSION, type EntityName, type Fields, type Operation } from '../../shared/src/protocol/types';
import { QueryBudget } from '../src/db-budget';
import type { Env } from '../src/env';
import { push } from '../src/sync';
import { deviceOf, newClient, serverRecord, type TestClient } from './helpers';

// #566 tasks 2.2 to 2.4: the Worker stores a redemption with its $0 gift order in one write, recounts the garden from
// D1, and undoes it cancelling the gift. Fictitious data only.
const NOW_ISO = '2026-12-14T18:00:00.000Z';
const NOW = Date.parse(NOW_ISO);
const TODAY = '2026-12-14';
const LATER = '2026-12-14T19:00:00.000Z';
const LATER_MS = Date.parse(LATER);

let prefix = '';
beforeEach(() => {
  prefix = `cs-${crypto.randomUUID().slice(0, 8)}`;
});
afterEach(async () => {
  const p = prefix;
  const cp = `cf-${prefix}`;
  await env.DB.batch([
    env.DB.prepare("DELETE FROM records WHERE id LIKE ? || '%' OR id LIKE ? || '%'").bind(p, cp),
    env.DB.prepare("DELETE FROM change_log WHERE entity_id LIKE ? || '%' OR entity_id LIKE ? || '%'").bind(p, cp),
    env.DB.prepare("DELETE FROM applied_ops WHERE entity_id LIKE ? || '%' OR entity_id LIKE ? || '%'").bind(p, cp),
    env.DB.prepare("DELETE FROM folios WHERE order_id LIKE ? || '%' OR order_id LIKE ? || '%'").bind(p, cp),
  ]);
});

async function put(entity: string, id: string, fields: Fields): Promise<void> {
  await env.DB.batch([
    env.DB.prepare("INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES (?, ?, 'create', 'prueba', ?)").bind(entity, id, NOW_ISO),
    env.DB.prepare(
      "INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields) VALUES (?, ?, 1, NULL, 'D0', last_insert_rowid(), last_insert_rowid(), NULL, ?)",
    ).bind(entity, id, JSON.stringify(fields)),
  ]);
}

async function seedGroup(holder: string, count = 8): Promise<void> {
  await put('client', holder, { createdBy: 'prueba', createdAt: NOW_ISO, name: 'Clienta ficticia', channel: 'whatsapp' });
  for (let n = 1; n <= count; n += 1) {
    const orderId = `${prefix}-o${n}`;
    await put('order', orderId, {
      clientId: holder, state: 'entregado', itemsCents: 60_000, totalCents: 60_000, createdAt: '2026-06-10T18:00:00.000Z',
    });
    await put('payment', `${prefix}-p${n}`, { orderId, amountCents: 60_000 });
  }
}

function operation(client: TestClient, entity: EntityName, entityId: string, kind: Operation['kind'], fields: Fields, extra: Partial<Operation> = {}): Operation {
  return { opId: crypto.randomUUID(), deviceId: client.link.deviceId, entity, entityId, kind, fields, protocolVersion: PROTOCOL_VERSION, ...extra };
}

function send(client: TestClient, op: Operation, options: { db?: D1Database; now?: number; device?: ReturnType<typeof deviceOf> } = {}) {
  const budget = new QueryBudget();
  return push({ ...env, DB: options.db ?? env.DB } as Env, options.device ?? deviceOf(client), [op], budget, options.now ?? NOW);
}

function redemption(client: TestClient, holder: string, card = 1, attempt = 1) {
  const id = redemptionId(holder, card);
  const giftId = giftOrderIdFor(id, attempt);
  const fields: Fields = {
    createdBy: client.link.uid, createdAt: NOW_ISO, clientId: holder, cardNumber: card, attempt,
    giftOrderId: giftId, redeemedAt: NOW_ISO, redeemedBy: client.link.uid, undoneAt: null,
  };
  return { id, giftId, fields };
}

function giftFields(client: TestClient, holder: string, patch: Fields = {}): Fields {
  return {
    createdBy: client.link.uid, createdAt: NOW_ISO, gift: true, clientId: holder,
    description: 'Arreglo sorpresa · Club Florece',
    lines: JSON.stringify([{ type: 'ajuste', label: 'Arreglo sorpresa · Club Florece', amountCents: 0, applyFactor: false }]),
    itemsCents: 0, shippingCents: 0, totalCents: 0, modality: 'recoleccion',
    deliveryDate: '2026-12-16', deliveryTime: '12:00', origin: 'propio', state: 'confirmado', stateHistory: '[]',
    folio: `${client.link.deviceCode}-0001`, ...patch,
  };
}

function createRedeemOp(client: TestClient, holder: string, data = redemption(client, holder), giftPatch: Fields = {}, folio?: string): Operation {
  const fields = giftFields(client, holder, { ...(folio ? { folio } : {}), ...giftPatch });
  const op = operation(client, 'order', data.giftId, 'create', fields, { baseRevision: 0, prevOpId: null });
  op.redemption = { id: data.id, kind: 'create', fields: data.fields };
  return op;
}

function cancelPatch(client: TestClient, at = LATER, history: unknown[] = [], from = 'confirmado'): Fields {
  return {
    state: 'cancelado',
    stateHistory: JSON.stringify([...history, { from, to: 'cancelado', at, by: client.link.uid }]),
    cancelledAt: at,
    cancelOutcome: 'ninguno',
  };
}

function undoOp(client: TestClient, redemptionIdValue: string, giftId: string, baseRevision: number, giftBaseRevision: number, cancel: Fields): Operation {
  return operation(client, 'redemption', redemptionIdValue, 'update', { undoneAt: LATER }, {
    baseRevision,
    giftCancel: { orderId: giftId, baseRevision: giftBaseRevision, fields: cancel },
  });
}

function intercept(run: (next: () => Promise<D1Result[]>) => Promise<D1Result[]>): D1Database {
  return new Proxy(env.DB, {
    get(target, property) {
      if (property === 'batch') return (statements: D1PreparedStatement[]) => run(() => target.batch(statements));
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

describe('redemption entity on the Worker', () => {
  it('rejects an update of redemption without baseRevision with missing_revision (P1)', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    const data = redemption(client, holder);
    const op = operation(client, 'redemption', data.id, 'update', { undoneAt: LATER });
    const outcome = await send(client, op);
    expect(outcome.results[0]).toMatchObject({ status: 'invalid', reason: 'missing_revision' });
  });

  it('stores a redemption uploaded without a gift order and answers a repeat with id_in_use', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    const data = redemption(client, holder);
    const fields = { ...data.fields, giftOrderId: `${data.id}-r1` };
    const first = await send(client, operation(client, 'redemption', data.id, 'create', fields));
    expect(first.results[0]).toMatchObject({ status: 'applied', record: { entity: 'redemption', id: data.id } });
    const second = await send(client, operation(client, 'redemption', data.id, 'create', fields));
    expect(second.results[0]).toMatchObject({ status: 'invalid', reason: 'id_in_use', record: { id: data.id } });
    expect(await serverRecord('order', fields.giftOrderId as string)).toBeNull();
  });
});

describe('redeem with its gift order in one write', () => {
  it('applies the redemption and the $0 gift order in one transaction', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder);
    const data = redemption(client, holder);
    const op = createRedeemOp(client, holder, data);
    const outcome = await send(client, op);
    expect(outcome.results[0]).toMatchObject({ status: 'applied', record: { entity: 'order', id: data.giftId } });
    const redemptionRow = await serverRecord('redemption', data.id);
    const giftRow = await serverRecord('order', data.giftId);
    expect(JSON.parse(redemptionRow!.fields)).toMatchObject({ clientId: holder, cardNumber: 1, attempt: 1, giftOrderId: data.giftId, undoneAt: null });
    expect(JSON.parse(giftRow!.fields)).toMatchObject({ gift: true, clientId: holder, itemsCents: 0, shippingCents: 0, totalCents: 0, modality: 'recoleccion', state: 'confirmado' });
    expect(redemptionRow!.revision).toBe(1);
    expect(giftRow!.revision).toBe(1);
    const applied = await env.DB.prepare('SELECT COUNT(*) AS n FROM applied_ops WHERE op_id = ?').bind(op.opId).first<{ n: number }>();
    expect(applied?.n).toBe(1);
  });

  it('rejects a gift order without a quote when no redemption travels with it', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder);
    const data = redemption(client, holder);
    const op = operation(client, 'order', data.giftId, 'create', giftFields(client, holder), { baseRevision: 0, prevOpId: null });
    const outcome = await send(client, op);
    expect(outcome.results[0]).toMatchObject({ status: 'invalid' });
    expect(await serverRecord('order', data.giftId)).toBeNull();
    expect(await serverRecord('redemption', data.id)).toBeNull();
  });

  it.each([
    ['bad_redemption', { redemptionPatch: { attempt: 2 } }],
    ['jardin_incompleto', { count: 7 }],
    ['tarjeta_equivocada', { card: 2 }],
    ['bad_gift', { giftPatch: { itemsCents: 100, totalCents: 100 } }],
    ['bad_pickup_date:domingo', { giftPatch: { deliveryDate: '2026-12-20' } }],
  ] as const)('rejects with %s and writes nothing', async (reason, options) => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder, 'count' in options ? options.count : 8);
    const data = redemption(client, holder, 'card' in options ? options.card : 1);
    if ('redemptionPatch' in options) Object.assign(data.fields, options.redemptionPatch);
    if ('card' in options) {
      const wrong = redemption(client, holder, options.card);
      data.id = wrong.id;
      data.giftId = wrong.giftId;
      const patch: unknown = 'redemptionPatch' in options ? options.redemptionPatch : {};
      data.fields = { ...wrong.fields, ...(patch && typeof patch === 'object' ? patch : {}) };
    }
    const op = createRedeemOp(client, holder, data, 'giftPatch' in options ? options.giftPatch : {});
    const outcome = await send(client, op);
    expect(outcome.results[0]).toMatchObject({ status: 'invalid', reason });
    expect(await serverRecord('redemption', data.id)).toBeNull();
    expect(await serverRecord('order', data.giftId)).toBeNull();
  });

  it('rejects outside the club dates with fuera_de_fechas', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder);
    const data = redemption(client, holder);
    const op = createRedeemOp(client, holder, data, { deliveryDate: '2027-01-07' });
    const outcome = await send(client, op, { now: Date.parse('2027-01-05T18:00:00.000Z') });
    expect(outcome.results[0]).toMatchObject({ status: 'invalid', reason: 'fuera_de_fechas' });
  });

  it('two offline sessions redeem the same card: the second gets id_in_use with the stored record and no second gift', async () => {
    const a = await newClient();
    const b = await newClient(a.link.uid);
    const holder = `${prefix}-a`;
    await seedGroup(holder);
    const data = redemption(a, holder);
    const first = await send(a, createRedeemOp(a, holder, data, { deliveryDate: '2026-12-16' }));
    expect(first.results[0]?.status).toBe('applied');
    const secondData = redemption(b, holder);
    const second = await send(b, createRedeemOp(b, holder, secondData, { deliveryDate: '2026-12-17', folio: `${b.link.deviceCode}-0001` }));
    expect(second.results[0]).toMatchObject({
      status: 'invalid', reason: 'id_in_use',
      related: [{ entity: 'redemption', id: data.id, fields: { clientId: holder, cardNumber: 1, undoneAt: null } }],
    });
    const gifts = await env.DB.prepare("SELECT id FROM records WHERE entity = 'order' AND json_extract(fields, '$.clientId') = ? AND json_extract(fields, '$.gift') = 1").bind(holder).all<{ id: string }>();
    expect(gifts.results.map((row) => row.id)).toEqual([data.giftId]);
    expect(JSON.parse((await serverRecord('order', data.giftId))!.fields).deliveryDate).toBe('2026-12-16');
  });

  it('a collaborator without pedidos gets sin_permiso and writes nothing', async () => {
    const admin = await newClient();
    const helper = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder);
    const data = redemption(helper, holder);
    const device = { ...deviceOf(helper), role: 'colaboradora', permissions: [] } as unknown as ReturnType<typeof deviceOf>;
    const outcome = await send(helper, createRedeemOp(helper, holder, data), { device });
    expect(outcome.results[0]).toMatchObject({ status: 'invalid', reason: 'sin_permiso' });
    expect(await serverRecord('redemption', data.id)).toBeNull();
    expect(await serverRecord('order', data.giftId)).toBeNull();
    expect(admin.link.uid).not.toBe(helper.link.uid);
  });

  it('a revoked session gets device_revoked and writes nothing', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder);
    const data = redemption(client, holder);
    const op = createRedeemOp(client, holder, data);
    await env.DB.prepare('UPDATE devices SET revoked_at = ? WHERE id = ?').bind(NOW_ISO, client.link.deviceId).run();
    const response = await client.transport.push({ protocolVersion: PROTOCOL_VERSION, epoch: client.link.epoch, ops: [op] });
    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ error: 'device_revoked' });
    expect(await serverRecord('redemption', data.id)).toBeNull();
    expect(await serverRecord('order', data.giftId)).toBeNull();
  });
});

describe('undo the redemption before the gift is delivered', () => {
  async function redeemed(client: TestClient, holder: string, cardCount = 8) {
    await seedGroup(holder, cardCount);
    const data = redemption(client, holder);
    expect((await send(client, createRedeemOp(client, holder, data))).results[0]?.status).toBe('applied');
    return data;
  }

  it('marks the redemption undone and cancels the gift in one write', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    const data = await redeemed(client, holder);
    const op = undoOp(client, data.id, data.giftId, 1, 1, cancelPatch(client));
    const outcome = await send(client, op, { now: LATER_MS });
    expect(outcome.results[0]?.status).toBe('applied');
    const red = JSON.parse((await serverRecord('redemption', data.id))!.fields);
    const gift = JSON.parse((await serverRecord('order', data.giftId))!.fields);
    expect(red.undoneAt).toBe(LATER);
    expect(gift).toMatchObject({ state: 'cancelado', cancelledAt: LATER, cancelOutcome: 'ninguno' });
    expect((await serverRecord('redemption', data.id))!.revision).toBe(2);
    expect((await serverRecord('order', data.giftId))!.revision).toBe(2);
  });

  it('rejects with regalo_entregado once the gift was delivered', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    const data = await redeemed(client, holder);
    await env.DB.prepare("UPDATE records SET revision = 2, fields = json_set(fields, '$.state', 'entregado') WHERE entity = 'order' AND id = ?")
      .bind(data.giftId).run();
    const outcome = await send(client, undoOp(client, data.id, data.giftId, 1, 2, cancelPatch(client)), { now: LATER_MS });
    expect(outcome.results[0]).toMatchObject({ status: 'invalid', reason: 'regalo_entregado' });
    expect(JSON.parse((await serverRecord('redemption', data.id))!.fields).undoneAt).toBeNull();
  });

  it('rejects with no_es_la_ultima when a later card is active', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    const first = await redeemed(client, holder, 16);
    const secondData = redemption(client, holder, 2);
    const second = await send(client, createRedeemOp(client, holder, secondData, {}, `${client.link.deviceCode}-0002`));
    expect(second.results[0]?.status).toBe('applied');
    const outcome = await send(client, undoOp(client, first.id, first.giftId, 1, 1, cancelPatch(client)), { now: LATER_MS });
    expect(outcome.results[0]).toMatchObject({ status: 'invalid', reason: 'no_es_la_ultima' });
  });

  it('rejects when a revision changed: the gift cancellation saw another gift revision', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    const data = await redeemed(client, holder);
    const outcome = await send(client, undoOp(client, data.id, data.giftId, 1, 2, cancelPatch(client)), { now: LATER_MS });
    expect(outcome.results[0]).toMatchObject({ status: 'invalid', reason: 'conflict' });
  });

  it('deliver and undo at once from two clients leaves only one of the two', async () => {
    const [a, b] = await Promise.all([newClient(), newClient()]);
    const holder = `${prefix}-a`;
    await seedGroup(holder);
    const data = redemption(a, holder);
    expect((await send(a, createRedeemOp(a, holder, data))).results[0]?.status).toBe('applied');
    const gift = JSON.parse((await serverRecord('order', data.giftId))!.fields) as Fields;
    const history = [
      { from: 'confirmado', to: 'en_produccion', at: '2026-12-14T18:10:00.000Z', by: a.link.uid },
      { from: 'en_produccion', to: 'listo', at: '2026-12-14T18:20:00.000Z', by: a.link.uid },
    ];
    await env.DB.prepare('UPDATE records SET revision = 3, fields = ? WHERE entity = ? AND id = ?')
      .bind(JSON.stringify({ ...gift, state: 'listo', stateHistory: JSON.stringify(history) }), 'order', data.giftId).run();
    const delivery = {
      deliveredAt: LATER, deliveryCapturedAt: LATER, deliveryCapturedBy: a.link.uid, receiverName: null, receiverRelation: null,
    };
    const deliver = operation(a, 'order', data.giftId, 'update', {
      state: 'entregado',
      stateHistory: JSON.stringify([...history, { from: 'listo', to: 'entregado', at: LATER, by: a.link.uid }]),
      deliveredAt: LATER, deliveryCapturedAt: LATER, deliveryCapturedBy: a.link.uid,
      deliveryHistory: JSON.stringify([delivery]),
    }, { baseRevision: 3 });
    const undo = undoOp(b, data.id, data.giftId, 1, 3, cancelPatch(b, LATER, history, 'listo'));
    const race = raceBeforeBatch();
    const results = (await Promise.all([
      send(a, deliver, { db: race, now: LATER_MS }),
      send(b, undo, { db: race, now: LATER_MS }),
    ])).flatMap((outcome) => outcome.results);
    expect(results.filter((result) => result.status === 'applied')).toHaveLength(1);
    const red = JSON.parse((await serverRecord('redemption', data.id))!.fields);
    const after = JSON.parse((await serverRecord('order', data.giftId))!.fields);
    const deliveredFirst = red.undoneAt === null && after.state === 'entregado';
    const undoneFirst = red.undoneAt === LATER && after.state === 'cancelado';
    expect(deliveredFirst || undoneFirst).toBe(true);
  });
});
