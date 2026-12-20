import { env } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  GIFT_PICKUP_TIME, clubView, loadClubRedemptions, redeemClubCard, resolveClubClientIds, type ClubOrderInput,
} from '../../shared/src/domain/club-florece-card';
import { giftOrderIdFor, redemptionId } from '../../shared/src/domain/club-florece';
import { firstGiftDay, giftCalendar117 } from '../../shared/src/domain/club-gift-day117';
import { localDate } from '../../shared/src/domain/quote';
import { SETTING_ID } from '../../shared/src/domain/seed';
import { NetworkError, SyncEngine, type Transport } from '../../shared/src/protocol/engine';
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
    env.DB.prepare("DELETE FROM client_alias WHERE alias_id LIKE ? || '%'").bind(p),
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

  it('never stores a redemption without its gift order: a direct create is refused and burns no stamp (M1)', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder);
    const data = redemption(client, holder);
    const alone = await send(client, operation(client, 'redemption', data.id, 'create', data.fields));
    expect(alone.results[0]).toMatchObject({ status: 'invalid', reason: 'bad_gift', record: null });
    expect(await serverRecord('redemption', data.id)).toBeNull();
    expect(await serverRecord('order', data.giftId)).toBeNull();
    // The 8 stamps are still there: the real redemption, with its gift, is applied.
    expect((await send(client, createRedeemOp(client, holder, data))).results[0]?.status).toBe('applied');
    const repeat = await send(client, operation(client, 'redemption', data.id, 'create', data.fields));
    expect(repeat.results[0]).toMatchObject({ status: 'invalid', reason: 'id_in_use', record: { id: data.id } });
  });

  it('refuses a holder id written with the client of another group as bad_fields, and the real redemption still applies (M1)', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    const other = `${prefix}-z`;
    await seedGroup(holder);
    await put('client', other, { createdBy: 'prueba', createdAt: NOW_ISO, name: 'Otra clienta ficticia', channel: 'whatsapp' });
    const data = redemption(client, holder);
    const stray = await send(client, operation(client, 'redemption', data.id, 'create', { ...data.fields, clientId: other }));
    expect(stray.results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:id:titular' });
    expect(await serverRecord('redemption', data.id)).toBeNull();
    expect((await send(client, createRedeemOp(client, holder, data))).results[0]?.status).toBe('applied');
  });

  it('a stray row with the holder id of another group answers bad_fields, never server_error (M1)', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder);
    const data = redemption(client, holder);
    // Written before this check existed: the id of this group with the client of another one.
    await put('redemption', data.id, { ...data.fields, clientId: `${prefix}-z` });
    const outcome = await send(client, createRedeemOp(client, holder, data));
    expect(outcome.results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:id:titular', related: [{ entity: 'redemption', id: data.id }] });
    expect(await serverRecord('order', data.giftId)).toBeNull();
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

const LATEST = '2026-12-14T20:00:00.000Z';
const LATEST_MS = Date.parse(LATEST);

function redoData(client: TestClient, holder: string, attempt: number, at = LATEST) {
  const data = redemption(client, holder, 1, attempt);
  data.fields = { ...data.fields, redeemedAt: at, createdAt: at };
  return data;
}

function redoOp(client: TestClient, holder: string, data: ReturnType<typeof redemption>, baseRevision: number, folio: string): Operation {
  const op = operation(client, 'order', data.giftId, 'create', giftFields(client, holder, { folio, createdAt: LATEST }), { baseRevision: 0, prevOpId: null });
  op.redemption = { id: data.id, kind: 'update', baseRevision, fields: data.fields };
  return op;
}

describe('redo, merged cards and the answer of each write', () => {
  it('another florist with «pedidos» redoes a card the first one undid (M2)', async () => {
    const a = await newClient();
    const b = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder);
    const data = redemption(a, holder);
    expect((await send(a, createRedeemOp(a, holder, data))).results[0]?.status).toBe('applied');
    expect((await send(a, undoOp(a, data.id, data.giftId, 1, 1, cancelPatch(a)), { now: LATER_MS })).results[0]?.status).toBe('applied');
    const helper = { ...deviceOf(b), role: 'colaboradora', permissions: ['pedidos'] } as unknown as ReturnType<typeof deviceOf>;
    const redo = redoData(b, holder, 2);
    const outcome = await send(b, redoOp(b, holder, redo, 2, `${b.link.deviceCode}-0001`), { now: LATEST_MS, device: helper });
    expect(outcome.results[0]).toMatchObject({ status: 'applied', record: { id: redo.giftId } });
    const stored = JSON.parse((await serverRecord('redemption', data.id))!.fields);
    expect(stored).toMatchObject({ attempt: 2, giftOrderId: redo.giftId, redeemedBy: b.link.uid, createdBy: a.link.uid, undoneAt: null });
  });

  it('a redeem from the absorbed card is normalized to the group holder (M1)', async () => {
    const client = await newClient();
    const kept = `${prefix}-a`;
    const absorbed = `${prefix}-b`;
    await seedGroup(kept, 4);
    await put('client', absorbed, { createdBy: 'prueba', createdAt: NOW_ISO, name: 'Clienta ficticia B', channel: 'whatsapp' });
    for (let n = 11; n <= 14; n += 1) {
      await put('order', `${prefix}-o${n}`, { clientId: absorbed, state: 'entregado', itemsCents: 60_000, totalCents: 60_000, createdAt: '2026-06-10T18:00:00.000Z' });
      await put('payment', `${prefix}-p${n}`, { orderId: `${prefix}-o${n}`, amountCents: 60_000 });
    }
    const keptData = redemption(client, kept);
    expect((await send(client, createRedeemOp(client, kept, keptData))).results[0]).toMatchObject({ status: 'invalid', reason: 'jardin_incompleto' });
    await env.DB.prepare('INSERT INTO client_alias (alias_id, target_id) VALUES (?, ?)').bind(absorbed, kept).run();
    const absorbedData = redemption(client, absorbed);
    const outcome = await send(client, createRedeemOp(client, absorbed, absorbedData));
    expect(outcome.results[0]).toMatchObject({
      status: 'applied', record: { entity: 'order', id: giftOrderIdFor(redemptionId(kept, 1), 1) },
      related: [{ entity: 'redemption', id: redemptionId(kept, 1), fields: { clientId: kept, giftOrderId: giftOrderIdFor(redemptionId(kept, 1), 1) } }],
    });
    expect(await serverRecord('redemption', redemptionId(kept, 1))).not.toBeNull();
    expect(JSON.parse((await serverRecord('order', giftOrderIdFor(redemptionId(kept, 1), 1)))!.fields).clientId).toBe(kept);
  });

  it('the redemption comes back with its gift, the redo and the undo, so an undo after a redo is not a conflict (m8)', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder);
    const data = redemption(client, holder);
    const first = await send(client, createRedeemOp(client, holder, data));
    expect(first.results[0]).toMatchObject({ status: 'applied', related: [{ entity: 'redemption', id: data.id, revision: 1, fields: { undoneAt: null } }] });
    const undone = await send(client, undoOp(client, data.id, data.giftId, 1, 1, cancelPatch(client)), { now: LATER_MS });
    expect(undone.results[0]).toMatchObject({
      status: 'applied', record: { id: data.id, revision: 2 }, related: [{ entity: 'order', id: data.giftId, revision: 2, fields: { state: 'cancelado' } }],
    });
    const redo = redoData(client, holder, 2);
    const redone = await send(client, redoOp(client, holder, redo, 2, `${client.link.deviceCode}-0002`), { now: LATEST_MS });
    const back = redone.results[0]?.related?.find((item) => item.entity === 'redemption');
    expect(back).toMatchObject({ id: data.id, revision: 3, fields: { attempt: 2, undoneAt: null } });
    const again = undoOp(client, data.id, redo.giftId, back!.revision, 1, cancelPatch(client, '2026-12-14T20:30:00.000Z'));
    again.fields = { undoneAt: '2026-12-14T20:30:00.000Z' };
    const outcome = await send(client, again, { now: Date.parse('2026-12-14T20:30:00.000Z') });
    expect(outcome.results[0]?.status).toBe('applied');
  });
});

describe('a gift order cancelled or deleted from Pedidos undoes its redemption (M4)', () => {
  async function redeemed(client: TestClient, holder: string, count = 8) {
    await seedGroup(holder, count);
    const data = redemption(client, holder);
    expect((await send(client, createRedeemOp(client, holder, data))).results[0]?.status).toBe('applied');
    return data;
  }

  function cancelGift(client: TestClient, giftId: string, baseRevision = 1): Operation {
    return operation(client, 'order', giftId, 'update', cancelPatch(client), { baseRevision });
  }

  it('cancelling the gift gives the stamps back in the same write; the card is redeemed again without id_in_use', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    const data = await redeemed(client, holder);
    const cancelled = await send(client, cancelGift(client, data.giftId), { now: LATER_MS });
    expect(cancelled.results[0]).toMatchObject({
      status: 'applied', record: { id: data.giftId, fields: { state: 'cancelado' } },
      related: [{ entity: 'redemption', id: data.id, revision: 2, fields: { undoneAt: LATER } }],
    });
    expect(JSON.parse((await serverRecord('redemption', data.id))!.fields).undoneAt).toBe(LATER);
    const redo = redoData(client, holder, 2);
    const again = await send(client, redoOp(client, holder, redo, 2, `${client.link.deviceCode}-0002`), { now: LATEST_MS });
    expect(again.results[0]).toMatchObject({ status: 'applied', record: { id: redo.giftId } });
  });

  it('cancelling the gift of an earlier card keeps its redemption while a later card is active (m-a)', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    const first = await redeemed(client, holder, 16);
    const second = redemption(client, holder, 2);
    expect((await send(client, createRedeemOp(client, holder, second, {}, `${client.link.deviceCode}-0002`))).results[0]?.status).toBe('applied');
    const outcome = await send(client, cancelGift(client, first.giftId), { now: LATER_MS });
    expect(outcome.results[0]).toMatchObject({ status: 'applied', record: { id: first.giftId, fields: { state: 'cancelado' } } });
    expect(JSON.parse((await serverRecord('order', first.giftId))!.fields).state).toBe('cancelado');
    expect(JSON.parse((await serverRecord('redemption', first.id))!.fields).undoneAt).toBeNull();
    expect(JSON.parse((await serverRecord('order', second.giftId))!.fields).state).toBe('confirmado');
    expect(JSON.parse((await serverRecord('redemption', second.id))!.fields).undoneAt).toBeNull();
  });

  it('deleting the gift undoes its redemption', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    const data = await redeemed(client, holder);
    const deleted = await send(client, operation(client, 'order', data.giftId, 'delete', {}, { baseRevision: 1 }), { now: LATER_MS });
    expect(deleted.results[0]).toMatchObject({ status: 'applied', related: [{ entity: 'redemption', id: data.id, fields: { undoneAt: LATER } }] });
  });

  it('deleting a delivered gift keeps its redemption: the stamps stay spent', async () => {
    const other = await newClient();
    const holderB = `${prefix}-b`;
    const delivered = await redeemed(other, holderB);
    await env.DB.prepare("UPDATE records SET revision = 2, fields = json_set(fields, '$.state', 'entregado') WHERE entity = 'order' AND id = ?")
      .bind(delivered.giftId).run();
    const gone = await send(other, operation(other, 'order', delivered.giftId, 'delete', {}, { baseRevision: 2 }), { now: LATER_MS });
    expect(gone.results[0]?.status).toBe('applied');
    expect(JSON.parse((await serverRecord('redemption', delivered.id))!.fields).undoneAt).toBeNull();
  });

  it('refuses to change the modality or shipping of a Club gift, but lets the pickup date move (m-b)', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    const data = await redeemed(client, holder);
    const change = (fields: Fields) => send(client, operation(client, 'order', data.giftId, 'update', fields, { baseRevision: 1 }), { now: LATER_MS });
    expect((await change({ modality: 'envio', address: 'Calle ficticia 1', shiftId: 'turno-ficticio' })).results[0])
      .toMatchObject({ status: 'invalid', reason: 'immutable_field:modality' });
    expect((await change({ shippingCents: 500, totalCents: 500 })).results[0])
      .toMatchObject({ status: 'invalid', reason: 'immutable_field:shippingCents' });
    expect((await change({ deliveryDate: '2026-12-17' })).results[0]?.status).toBe('applied');
    expect(JSON.parse((await serverRecord('order', data.giftId))!.fields)).toMatchObject({
      modality: 'recoleccion', shippingCents: 0, totalCents: 0, deliveryDate: '2026-12-17',
    });
  });
});

describe('historical legacy redemptions on the Worker (M2)', () => {
  async function historical(client: TestClient, holder: string, at = NOW_ISO) {
    await seedGroup(holder);
    const data = redemption(client, holder);
    const redeemedAt = at;
    data.fields = { ...data.fields, redeemedAt, historical: true };
    const event = {
      deliveredAt: redeemedAt, deliveryCapturedAt: redeemedAt, deliveryCapturedBy: client.link.uid,
      receiverName: null, receiverRelation: null,
    };
    const op = createRedeemOp(client, holder, data, {
      state: 'entregado', deliveredAt: redeemedAt, deliveryCapturedAt: redeemedAt,
      deliveryCapturedBy: client.link.uid, deliveryHistory: JSON.stringify([event]), deliveryDate: '2027-01-07',
    }, `${client.link.deviceCode}-0001`);
    return { data, redeemedAt, op };
  }

  it('accepts a historical redemption outside the club dates and without pickup validation', async () => {
    const client = await newClient();
    const holder = `${prefix}-h`;
    const { data, redeemedAt, op } = await historical(client, holder);
    const outcome = await send(client, op, { now: Date.parse('2027-01-05T18:00:00.000Z') });
    expect(outcome.results[0]).toMatchObject({ status: 'applied', record: { entity: 'order', id: data.giftId } });
    expect(JSON.parse((await serverRecord('redemption', data.id))!.fields)).toMatchObject({
      historical: true, clientId: holder, undoneAt: null,
    });
    expect(JSON.parse((await serverRecord('order', data.giftId))!.fields)).toMatchObject({
      state: 'entregado', deliveredAt: redeemedAt, itemsCents: 0, shippingCents: 0, totalCents: 0,
    });
  });

  it.each([
    // After 19 Dec 00:00 in the shop (#566 ships): any phone with «pedidos» could otherwise skip the agenda.
    { name: 'después del corte', at: '2026-12-20T18:00:00.000Z', now: '2027-01-05T18:00:00.000Z' },
    // One hour ahead of the server's clock: inside the 6 h margin of the delivery check, refused here.
    { name: 'futuro', at: '2026-12-14T19:00:00.000Z', now: NOW_ISO },
    // Before 1 March in the shop: outside the club dates.
    { name: 'fuera de fechas', at: '2026-02-20T18:00:00.000Z', now: '2027-01-05T18:00:00.000Z' },
  ])('refuses with historico_invalido a historical redemption $name, and stores nothing (re-revisión v3)', async ({ at, now }) => {
    const client = await newClient();
    const holder = `${prefix}-h`;
    const { data, op } = await historical(client, holder, at);
    const outcome = await send(client, op, { now: Date.parse(now) });
    expect(outcome.results[0]).toMatchObject({ status: 'invalid', reason: 'historico_invalido' });
    expect(await serverRecord('redemption', data.id)).toBeNull();
    expect(await serverRecord('order', data.giftId)).toBeNull();
  });

  it('never returns the stamps when its historical gift is cancelled or deleted', async () => {
    const client = await newClient();
    const holder = `${prefix}-h`;
    const { data, op } = await historical(client, holder);
    expect((await send(client, op, { now: Date.parse('2027-01-05T18:00:00.000Z') })).results[0]?.status).toBe('applied');
    const cancel = await send(client, operation(client, 'order', data.giftId, 'update', cancelPatch(client, LATER), { baseRevision: 1 }), { now: Date.parse('2027-01-05T19:00:00.000Z') });
    expect(cancel.results[0]).toMatchObject({ status: 'invalid', reason: 'regalo_historico' });
    const remove = await send(client, operation(client, 'order', data.giftId, 'delete', {}, { baseRevision: 1 }),
      { now: Date.parse('2027-01-05T19:00:00.000Z') });
    expect(remove.results[0]).toMatchObject({ status: 'invalid', reason: 'regalo_historico' });
    expect(JSON.parse((await serverRecord('order', data.giftId))!.fields).state).toBe('entregado');
    expect(JSON.parse((await serverRecord('redemption', data.id))!.fields).undoneAt).toBeNull();
  });
});

describe('the phone after each answer, before any pull', () => {
  /** An engine over the client's store whose push runs the Worker at a fixed instant and whose pull never arrives. */
  function engineAt(client: TestClient, now: () => number): SyncEngine {
    const transport: Transport = {
      push: async (request) => {
        const outcome = await push({ ...env } as Env, deviceOf(client), request.ops, new QueryBudget(), now());
        return { status: 200, body: { epoch: client.link.epoch, results: outcome.results } };
      },
      pull: async () => { throw new NetworkError(); },
    };
    return new SyncEngine(client.store, transport, { deviceId: client.link.deviceId, deviceCode: client.link.deviceCode }, () => crypto.randomUUID());
  }

  function phoneGift(client: TestClient, holder: string, patch: Fields = {}): Fields {
    const { folio: _folio, ...fields } = giftFields(client, holder, patch);
    return fields;
  }

  it('redeem, undo, redo and undo again from one phone: no conflict, no failed write (m8)', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder);
    let clock = NOW;
    const phone = engineAt(client, () => clock);
    const data = redemption(client, holder);
    await phone.createRedemptionGift(data.giftId, phoneGift(client, holder), { id: data.id, kind: 'create', fields: data.fields });
    expect(await phone.sync()).toMatchObject({ failed: 0, conflicts: 0 });
    expect(await client.store.getRecord('redemption', data.id)).toMatchObject({ revision: 1 });
    clock = LATER_MS;
    await phone.undoRedemption(data.id, { undoneAt: LATER }, { orderId: data.giftId, fields: cancelPatch(client) });
    expect(await phone.sync()).toMatchObject({ failed: 0, conflicts: 0 });
    clock = LATEST_MS;
    const redo = redoData(client, holder, 2);
    const local = await client.store.getRecord('redemption', data.id);
    expect(local?.revision).toBe(2);
    await phone.createRedemptionGift(redo.giftId, phoneGift(client, holder, { createdAt: LATEST }), { id: data.id, kind: 'update', baseRevision: local!.revision, fields: redo.fields });
    expect(await phone.sync()).toMatchObject({ failed: 0, conflicts: 0 });
    expect(await client.store.getRecord('redemption', data.id)).toMatchObject({ revision: 3, fields: { attempt: 2 } });
    clock = Date.parse('2026-12-14T20:30:00.000Z');
    await phone.undoRedemption(data.id, { undoneAt: '2026-12-14T20:30:00.000Z' }, { orderId: redo.giftId, fields: cancelPatch(client, '2026-12-14T20:30:00.000Z') });
    expect(await phone.sync()).toMatchObject({ failed: 0, conflicts: 0 });
    expect(JSON.parse((await serverRecord('redemption', data.id))!.fields).undoneAt).toBe('2026-12-14T20:30:00.000Z');
  });

  it('a phone that lost the race holds the stored redemption and gifts at once, without its own gift (m9)', async () => {
    const a = await newClient();
    const b = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder);
    const data = redemption(a, holder);
    expect((await send(a, createRedeemOp(a, holder, data))).results[0]?.status).toBe('applied');
    expect((await send(a, undoOp(a, data.id, data.giftId, 1, 1, cancelPatch(a)), { now: LATER_MS })).results[0]?.status).toBe('applied');
    const redo = redoData(a, holder, 2);
    expect((await send(a, redoOp(a, holder, redo, 2, `${a.link.deviceCode}-0002`), { now: LATEST_MS })).results[0]?.status).toBe('applied');
    // B never pulled: it redeems the card as new, with the first gift id and another day.
    const phone = engineAt(b, () => LATEST_MS);
    const mine = redemption(b, holder);
    await phone.createRedemptionGift(mine.giftId, phoneGift(b, holder, { deliveryDate: '2026-12-17' }), { id: mine.id, kind: 'create', fields: mine.fields });
    expect(await phone.sync()).toMatchObject({ failed: 0 });
    expect(await b.store.getRecord('redemption', data.id)).toMatchObject({ fields: { attempt: 2, giftOrderId: redo.giftId, undoneAt: null } });
    expect(await b.store.getRecord('order', mine.giftId)).toMatchObject({ deleted: false, fields: { state: 'cancelado', deliveryDate: '2026-12-16' } });
    expect(await b.store.getRecord('order', redo.giftId)).toMatchObject({ deleted: false, fields: { state: 'confirmado' } });
    expect(await b.store.listPending()).toHaveLength(0);
  });

  it('the redemption the app builds, as useClubFlorece does, is stored by the Worker as sent (m-d)', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder);
    // The phone has pulled the workshop: the setting, the orders and the payments come from its own store.
    expect(await client.engine.sync()).toMatchObject({ state: 'synced', failed: 0 });
    const phone = engineAt(client, () => NOW);
    const deps = { store: client.store, engine: phone, author: client.link.uid };
    const records = (await client.store.listRecords()).filter((record) => !record.deleted);
    const orders: ClubOrderInput[] = records.filter((record) => record.entity === 'order' && record.fields.clientId === holder)
      .map((record) => ({
        id: record.id, clientId: holder, state: record.fields.state as ClubOrderInput['state'],
        itemsCents: Number(record.fields.itemsCents), totalCents: Number(record.fields.totalCents), createdAt: String(record.fields.createdAt),
      }));
    const ids = new Set(orders.map((order) => order.id));
    const payments = records.filter((record) => record.entity === 'payment' && ids.has(String(record.fields.orderId)))
      .map((record) => ({ orderId: String(record.fields.orderId), amountCents: Number(record.fields.amountCents) }));
    expect(orders).toHaveLength(8);
    expect(payments).toHaveLength(8);
    // The same steps as the hook: the group, the stored redemptions, the card in hand and the first pickup day.
    const [stored, clientIds] = await Promise.all([loadClubRedemptions(deps), resolveClubClientIds(deps, holder)]);
    const base = { clientIds, orders, payments, today: localDate(new Date(NOW)), synced: true };
    const view = clubView({ ...base, stored });
    expect(view).toMatchObject({ cardNumber: 1, canRedeem: true });
    const setting = await client.store.getRecord('setting', SETTING_ID);
    const day = firstGiftDay(base.today, giftCalendar117(setting && !setting.deleted ? setting.fields : {}, base.today));
    expect(day).not.toBeNull();
    const written = await redeemClubCard(deps, {
      ...base, cardNumber: view.cardNumber, now: NOW_ISO, by: client.link.uid, pickup: { date: day!, time: GIFT_PICKUP_TIME },
    });
    expect(written).toMatchObject({ ok: true });
    const [pending] = await client.store.listPending();
    expect(pending?.op.redemption?.fields).not.toHaveProperty('historical');

    expect(await phone.sync()).toMatchObject({ failed: 0, conflicts: 0 });
    const id = redemptionId(holder, 1);
    const giftId = giftOrderIdFor(id, 1);
    expect(JSON.parse((await serverRecord('redemption', id))!.fields)).toMatchObject({
      clientId: holder, cardNumber: 1, attempt: 1, giftOrderId: giftId, redeemedAt: NOW_ISO, undoneAt: null,
    });
    expect(JSON.parse((await serverRecord('redemption', id))!.fields)).not.toHaveProperty('historical');
    expect(JSON.parse((await serverRecord('order', giftId))!.fields)).toMatchObject({
      gift: true, clientId: holder, state: 'confirmado', modality: 'recoleccion', totalCents: 0, deliveryDate: day,
    });
    expect(await client.store.getRecord('redemption', id)).toMatchObject({ deleted: false, revision: 1 });
    expect(await client.store.listPending()).toHaveLength(0);
  });

  it('a refused redemption leaves no redemption and no gift on the phone (m9)', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder, 7);
    const phone = engineAt(client, () => NOW);
    const data = redemption(client, holder);
    await phone.createRedemptionGift(data.giftId, phoneGift(client, holder), { id: data.id, kind: 'create', fields: data.fields });
    expect(await phone.sync()).toMatchObject({ failed: 1 });
    expect(await client.store.getRecord('redemption', data.id)).toMatchObject({ deleted: true });
    expect(await client.store.getRecord('order', data.giftId)).toMatchObject({ deleted: true });
  });
});
