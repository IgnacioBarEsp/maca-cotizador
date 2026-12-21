import { env } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  GIFT_PICKUP_TIME, clubView, loadClubRedemptions, redeemClubCard, resolveClubClientIds, type ClubOrderInput,
} from '../../shared/src/domain/club-florece-card';
import { giftOrderIdFor, redemptionId } from '../../shared/src/domain/club-florece';
import { firstGiftDay, giftCalendar117 } from '../../shared/src/domain/club-gift-day117';
import { localDate } from '../../shared/src/domain/quote';
import { SETTING_ID } from '../../shared/src/domain/seed';
import { CLUB_ACK_117, NetworkError, SyncEngine, type Transport } from '../../shared/src/protocol/engine';
import { ORDERS_CAPABILITY, PROTOCOL_VERSION, type EntityName, type Fields, type Operation } from '../../shared/src/protocol/types';
import { countingDb, D1_QUERY_LIMIT, QueryBudget } from '../src/db-budget';
import { clubRedemption117Enabled, type Env } from '../src/env';
import { CLUB_REDEMPTION_HOLD_REASON, pull, push } from '../src/sync';
import { acceptedQuote, deviceOf, newClient, orderFields, serverRecord, type TestClient } from './helpers';

// #566 tasks 2.2 to 2.4: the Worker stores a redemption with its $0 gift order in one write, recounts the garden from
// D1, and undoes it cancelling the gift. Fictitious data only.
const NOW_ISO = '2026-12-14T18:00:00.000Z';
const NOW = Date.parse(NOW_ISO);
const TODAY = '2026-12-14';
const LATER = '2026-12-14T19:00:00.000Z';
const LATER_MS = Date.parse(LATER);
const HISTORICAL_CUTOFF = '2026-12-19T06:00:00.000Z';
/** Production default: no flag and no DIAGNOSTICS fixture. */
const WRITES_OFF = { CLUB_REDEMPTION117_ENABLED: undefined, DIAGNOSTICS: undefined } as Partial<Env>;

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

async function put(entity: string, id: string, fields: Record<string, unknown>): Promise<void> {
  await env.DB.batch([
    env.DB.prepare("INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES (?, ?, 'create', 'prueba', ?)").bind(entity, id, NOW_ISO),
    env.DB.prepare(
      "INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields) VALUES (?, ?, 1, NULL, 'D0', last_insert_rowid(), last_insert_rowid(), NULL, ?)",
    ).bind(entity, id, JSON.stringify(fields)),
  ]);
}

function seedOrderId(holder: string, n: number): string {
  return `${holder}-o${n}`;
}

function seedPaymentId(holder: string, n: number): string {
  return `${holder}-p${n}`;
}

async function seedGroup(holder: string, count = 8): Promise<void> {
  await put('client', holder, { createdBy: 'prueba', createdAt: NOW_ISO, name: 'Clienta ficticia', channel: 'whatsapp' });
  for (let n = 1; n <= count; n += 1) {
    const orderId = seedOrderId(holder, n);
    await put('order', orderId, {
      clientId: holder, state: 'entregado', itemsCents: 60_000, totalCents: 60_000, createdAt: '2026-06-10T18:00:00.000Z',
    });
    await put('payment', seedPaymentId(holder, n), { orderId, amountCents: 60_000 });
  }
}

function operation(client: TestClient, entity: EntityName, entityId: string, kind: Operation['kind'], fields: Fields, extra: Partial<Operation> = {}): Operation {
  return { opId: crypto.randomUUID(), deviceId: client.link.deviceId, entity, entityId, kind, fields, protocolVersion: PROTOCOL_VERSION, ...extra };
}

function send(
  client: TestClient,
  op: Operation,
  options: { db?: D1Database; now?: number; device?: ReturnType<typeof deviceOf>; env?: Partial<Env> } = {},
) {
  const budget = new QueryBudget();
  return push({ ...env, ...options.env, DB: options.db ?? env.DB } as Env, options.device ?? deviceOf(client), [op], budget, options.now ?? NOW);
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

/** Runs `change` once immediately before the real write batch, not before readClubGroup's two-statement read batch. */
function beforeWriteBatch(change: () => Promise<void>): D1Database {
  let pending = true;
  return new Proxy(env.DB, {
    get(target, property) {
      if (property === 'batch') {
        return async (statements: D1PreparedStatement[]) => {
          if (pending && statements.length > 2) {
            pending = false;
            await change();
          }
          return target.batch(statements);
        };
      }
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

  it('a reversible group of two real cards with 4 stamps each allows one canje and its one gift', async () => {
    const client = await newClient();
    const a = `${prefix}-a`;
    const b = `${prefix}-b`;
    await seedGroup(a, 4);
    await seedGroup(b, 4);
    await put('reserved', `${prefix}-group`, { kind: 'client-profile-group', active: 1, primaryId: a, memberIds: [a, b] });
    const data = redemption(client, a);
    const applied = await send(client, createRedeemOp(client, a, data));
    expect(applied.results[0]).toMatchObject({ status: 'applied', record: { entity: 'order', id: data.giftId } });
    const second = redemption(client, a, 2);
    const extra = await send(client, createRedeemOp(client, a, second, {}, `${client.link.deviceCode}-0002`));
    expect(extra.results[0]).toMatchObject({ status: 'invalid', reason: 'jardin_incompleto' });
    const gifts = await env.DB.prepare("SELECT id FROM records WHERE entity = 'order' AND json_extract(fields, '$.clientId') = ? AND json_extract(fields, '$.gift') = 1").bind(a).all<{ id: string }>();
    expect(gifts.results.map((row) => row.id)).toEqual([data.giftId]);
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
      const orderId = seedOrderId(absorbed, n);
      await put('order', orderId, { clientId: absorbed, state: 'entregado', itemsCents: 60_000, totalCents: 60_000, createdAt: '2026-06-10T18:00:00.000Z' });
      await put('payment', seedPaymentId(absorbed, n), { orderId, amountCents: 60_000 });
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

  it('deleting a delivered gift keeps its redemption and never enables a later undo or returns stamps (negative)', async () => {
    const other = await newClient();
    const holderB = `${prefix}-b`;
    const delivered = await redeemed(other, holderB);
    await env.DB.prepare("UPDATE records SET revision = 2, fields = json_set(fields, '$.state', 'entregado') WHERE entity = 'order' AND id = ?")
      .bind(delivered.giftId).run();
    const gone = await send(other, operation(other, 'order', delivered.giftId, 'delete', {}, { baseRevision: 2 }), { now: LATER_MS });
    expect(gone.results[0]?.status).toBe('applied');
    expect(JSON.parse((await serverRecord('redemption', delivered.id))!.fields).undoneAt).toBeNull();
    const undo = await send(other, undoOp(other, delivered.id, delivered.giftId, 1, 3, cancelPatch(other)), { now: LATER_MS });
    expect(undo.results[0]).toMatchObject({ status: 'invalid', reason: 'bad_gift' });
    expect(JSON.parse((await serverRecord('redemption', delivered.id))!.fields).undoneAt).toBeNull();
  });

  it('refuses undo when the linked synchronized gift order is absent (negative)', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    const data = await redeemed(client, holder);
    await env.DB.prepare("DELETE FROM records WHERE entity = 'order' AND id = ?").bind(data.giftId).run();
    const undo = await send(client, undoOp(client, data.id, data.giftId, 1, 1, cancelPatch(client)), { now: LATER_MS });
    expect(undo.results[0]).toMatchObject({ status: 'invalid', reason: 'bad_gift' });
    expect(JSON.parse((await serverRecord('redemption', data.id))!.fields).undoneAt).toBeNull();
  });

  it('refuses correcting a delivered gift back to listo so undo stays irreversible (negative)', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    const data = await redeemed(client, holder);
    await env.DB.prepare("UPDATE records SET revision = 2, fields = json_set(fields, '$.state', 'entregado') WHERE entity = 'order' AND id = ?")
      .bind(data.giftId).run();
    const correction = operation(client, 'order', data.giftId, 'update', {
      state: 'listo',
      stateHistory: JSON.stringify([{ from: 'entregado', to: 'listo', at: LATER, by: client.link.uid, reason: 'Devuelto a listo' }]),
    }, { baseRevision: 2 });
    const refused = await send(client, correction, { now: LATER_MS });
    expect(refused.results[0]).toMatchObject({ status: 'invalid', reason: 'regalo_entregado' });
    expect(JSON.parse((await serverRecord('order', data.giftId))!.fields).state).toBe('entregado');
    const undo = await send(client, undoOp(client, data.id, data.giftId, 1, 2, cancelPatch(client)), { now: LATER_MS });
    expect(undo.results[0]).toMatchObject({ status: 'invalid', reason: 'regalo_entregado' });
    expect(JSON.parse((await serverRecord('redemption', data.id))!.fields).undoneAt).toBeNull();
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
    const outcome = await send(client, op, {
      now: Date.parse('2027-01-05T18:00:00.000Z'),
      env: { CLUB_HISTORICAL_CUTOFF117: HISTORICAL_CUTOFF },
    });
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
    const outcome = await send(client, op, {
      now: Date.parse(now),
      env: { CLUB_HISTORICAL_CUTOFF117: HISTORICAL_CUTOFF },
    });
    expect(outcome.results[0]).toMatchObject({ status: 'invalid', reason: 'historico_invalido' });
    expect(await serverRecord('redemption', data.id)).toBeNull();
    expect(await serverRecord('order', data.giftId)).toBeNull();
  });

  it('never returns the stamps when its historical gift is cancelled or deleted', async () => {
    const client = await newClient();
    const holder = `${prefix}-h`;
    const { data, op } = await historical(client, holder);
    expect((await send(client, op, {
      now: Date.parse('2027-01-05T18:00:00.000Z'),
      env: { CLUB_HISTORICAL_CUTOFF117: HISTORICAL_CUTOFF },
    })).results[0]?.status).toBe('applied');
    const cancel = await send(client, operation(client, 'order', data.giftId, 'update', cancelPatch(client, LATER), { baseRevision: 1 }), { now: Date.parse('2027-01-05T19:00:00.000Z') });
    expect(cancel.results[0]).toMatchObject({ status: 'invalid', reason: 'regalo_historico' });
    const remove = await send(client, operation(client, 'order', data.giftId, 'delete', {}, { baseRevision: 1 }),
      { now: Date.parse('2027-01-05T19:00:00.000Z') });
    expect(remove.results[0]).toMatchObject({ status: 'invalid', reason: 'regalo_historico' });
    expect(JSON.parse((await serverRecord('order', data.giftId))!.fields).state).toBe('entregado');
    expect(JSON.parse((await serverRecord('redemption', data.id))!.fields).undoneAt).toBeNull();
  });
});

describe('Club writes hold flag and configurable historical cutoff (D-063 p7)', () => {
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

  it('only exact literal true enables writes; production default is off and DIAGNOSTICS fixtures stay compatible', async () => {
    expect(clubRedemption117Enabled({ DIAGNOSTICS: '1' })).toBe(true);
    expect(clubRedemption117Enabled({ DIAGNOSTICS: '1', CLUB_REDEMPTION117_ENABLED: undefined })).toBe(true);
    expect(clubRedemption117Enabled({})).toBe(false);
    expect(clubRedemption117Enabled({ DIAGNOSTICS: 'true' })).toBe(false);
    expect(clubRedemption117Enabled({ CLUB_REDEMPTION117_ENABLED: 'true' })).toBe(true);
    for (const value of ['1', 'TRUE', 'false', '']) {
      expect(clubRedemption117Enabled({ CLUB_REDEMPTION117_ENABLED: value, DIAGNOSTICS: '1' })).toBe(false);
    }

    const client = await newClient();
    const holder = `${prefix}-flag`;
    await seedGroup(holder);
    const data = redemption(client, holder);
    const op = createRedeemOp(client, holder, data);
    const held = await send(client, op, { env: WRITES_OFF });
    expect(held.results[0]).toMatchObject({ status: 'invalid', reason: CLUB_REDEMPTION_HOLD_REASON, record: null });
    expect(await serverRecord('redemption', data.id)).toBeNull();
    expect(await serverRecord('order', data.giftId)).toBeNull();
    expect(await env.DB.prepare('SELECT 1 AS ok FROM applied_ops WHERE op_id = ?').bind(op.opId).first()).toBeNull();
    // Reading rows continues with the same disabled environment.
    const pulled = await pull({ ...env, ...WRITES_OFF } as Env, deviceOf(client), 0, client.link.epoch);
    expect(pulled.records.some((record) => record.entity === 'order' && record.id === seedOrderId(holder, 1))).toBe(true);

    // The held op was not consumed: when the exact flag is enabled, the same op still applies and its rows are readable.
    const enabled = await send(client, op, {
      env: { CLUB_REDEMPTION117_ENABLED: 'true', DIAGNOSTICS: undefined },
    });
    expect(enabled.results[0]).toMatchObject({ status: 'applied', record: { entity: 'order', id: data.giftId } });
    const after = await pull({ ...env, ...WRITES_OFF } as Env, deviceOf(client), 0, client.link.epoch);
    expect(after.records.some((record) => record.entity === 'redemption' && record.id === data.id)).toBe(true);
    expect(after.records.some((record) => record.entity === 'order' && record.id === data.giftId)).toBe(true);
  });

  it('leaves ordinary non-Club writes available while the Club flag is off', async () => {
    const client = await newClient();
    const quoteId = `${prefix}-quote`;
    const accepted = await acceptedQuote(client, quoteId);
    await client.engine.sync();
    const orderId = `${prefix}-order`;
    const fields = orderFields(client, quoteId, accepted, { folio: `${client.link.deviceCode}-0001` });
    const create = operation(client, 'order', orderId, 'create', fields);
    expect((await send(client, create, { env: WRITES_OFF })).results[0]).toMatchObject({ status: 'applied', record: { id: orderId } });
    // An ordinary order update (not a Club gift) is not held by the Club guard.
    const update = operation(client, 'order', orderId, 'update', { notes: 'Nota ordinaria ficticia' }, { baseRevision: 1 });
    const outcome = await send(client, update, { env: WRITES_OFF });
    expect(outcome.results[0]).toMatchObject({ status: 'applied', record: { id: orderId, fields: { notes: 'Nota ordinaria ficticia' } } });
  });

  it('keeps the rest of the push suffix working after a held Club write', async () => {
    const client = await newClient();
    const holder = `${prefix}-suffix`;
    await seedGroup(holder);
    const data = redemption(client, holder);
    const clubOp = createRedeemOp(client, holder, data);
    const ordinary = operation(client, 'client', holder, 'update', { notes: 'Sufijo ordinario ficticio' });
    const outcome = await push(
      { ...env, ...WRITES_OFF } as Env, deviceOf(client), [clubOp, ordinary], new QueryBudget(), NOW,
    );
    expect(outcome.results).toEqual([
      expect.objectContaining({ opId: clubOp.opId, status: 'invalid', reason: CLUB_REDEMPTION_HOLD_REASON }),
      expect.objectContaining({ opId: ordinary.opId, status: 'applied', record: expect.objectContaining({ id: holder }) }),
    ]);
    expect(await serverRecord('redemption', data.id)).toBeNull();
    expect(JSON.parse((await serverRecord('client', holder))!.fields).notes).toBe('Sufijo ordinario ficticio');
  });

  it('holds undo, gift cancellation and gift deletion instead of applying or altering stored data', async () => {
    const client = await newClient();
    const holder = `${prefix}-lanes`;
    await seedGroup(holder);
    const data = redemption(client, holder);
    const create = createRedeemOp(client, holder, data);
    expect((await send(client, create, {
      env: { CLUB_REDEMPTION117_ENABLED: 'true', DIAGNOSTICS: undefined },
    })).results[0]?.status).toBe('applied');
    const redBefore = await serverRecord('redemption', data.id);
    const giftBefore = await serverRecord('order', data.giftId);

    const lanes: Operation[] = [
      undoOp(client, data.id, data.giftId, 1, 1, cancelPatch(client)),
      operation(client, 'order', data.giftId, 'update', cancelPatch(client), { baseRevision: 1 }),
      operation(client, 'order', data.giftId, 'delete', {}, { baseRevision: 1 }),
    ];
    for (const lane of lanes) {
      const outcome = await send(client, lane, { now: LATER_MS, env: WRITES_OFF });
      expect(outcome.results[0]).toMatchObject({ status: 'invalid', reason: CLUB_REDEMPTION_HOLD_REASON });
      expect(await env.DB.prepare('SELECT 1 AS ok FROM applied_ops WHERE op_id = ?').bind(lane.opId).first()).toBeNull();
    }
    expect(await serverRecord('redemption', data.id)).toEqual(redBefore);
    expect(await serverRecord('order', data.giftId)).toEqual(giftBefore);
  });

  it('replays a previously applied Club op as duplicate even with the flag off', async () => {
    const client = await newClient();
    const holder = `${prefix}-replay`;
    await seedGroup(holder);
    const data = redemption(client, holder);
    const op = createRedeemOp(client, holder, data);
    expect((await send(client, op, {
      env: { CLUB_REDEMPTION117_ENABLED: 'true', DIAGNOSTICS: undefined },
    })).results[0]?.status).toBe('applied');
    const redBefore = await serverRecord('redemption', data.id);
    const giftBefore = await serverRecord('order', data.giftId);
    const replay = await send(client, op, { env: WRITES_OFF });
    expect(replay.results[0]).toMatchObject({
      status: 'duplicate', record: { entity: 'order', id: data.giftId },
      related: [{ entity: 'redemption', id: data.id }],
    });
    expect(await serverRecord('redemption', data.id)).toEqual(redBefore);
    expect(await serverRecord('order', data.giftId)).toEqual(giftBefore);
  });

  it('keeps a held Club write in the phone outbox and applies it when the flag is enabled later', async () => {
    const client = await newClient();
    const holder = `${prefix}-queue`;
    await seedGroup(holder);
    let serverEnv: Partial<Env> = WRITES_OFF;
    const transport: Transport = {
      push: async (request) => {
        const outcome = await push({ ...env, ...serverEnv } as Env, deviceOf(client), request.ops, new QueryBudget(), NOW);
        return { status: 200, body: { epoch: client.link.epoch, results: outcome.results } };
      },
      pull: async () => ({
        status: 200,
        body: {
          epoch: client.link.epoch, records: [], nextCursor: 0, hasMore: false, folioHighWater: 0,
          capabilities: [ORDERS_CAPABILITY],
        },
      }),
    };
    const engine = new SyncEngine(
      client.store, transport, { deviceId: client.link.deviceId, deviceCode: client.link.deviceCode }, () => crypto.randomUUID(),
    );
    const data = redemption(client, holder);
    const { folio: _folio, ...phoneGiftFields } = giftFields(client, holder);
    const heldOp = await engine.createRedemptionGift(data.giftId, phoneGiftFields, { id: data.id, kind: 'create', fields: data.fields });
    await expect(engine.sync()).resolves.toMatchObject({ failed: 0, pending: 1 });
    expect(await client.store.listFailed()).toEqual([]);
    expect(await client.store.listPending()).toHaveLength(1);
    expect(await client.store.getMeta(CLUB_ACK_117)).toBeNull();
    expect(await serverRecord('redemption', data.id)).toBeNull();
    expect(await serverRecord('order', data.giftId)).toBeNull();

    serverEnv = { CLUB_REDEMPTION117_ENABLED: 'true', DIAGNOSTICS: undefined };
    await expect(engine.sync()).resolves.toMatchObject({ failed: 0, pending: 0 });
    expect(await client.store.listPending()).toEqual([]);
    expect(await client.store.listFailed()).toEqual([]);
    expect(JSON.parse((await client.store.getMeta(CLUB_ACK_117))!)).toEqual({ [heldOp.opId]: 'applied' });
    expect(await serverRecord('redemption', data.id)).not.toBeNull();
    expect(await serverRecord('order', data.giftId)).not.toBeNull();
  });

  it('uses the configured canonical cutoff at the exact boundary and keeps the Club window', async () => {
    const client = await newClient();
    const cutoff = '2026-12-16T00:00:00.000Z';
    const before = await historical(client, `${prefix}-cut-a`, '2026-12-15T23:59:59.999Z');
    const accepted = await send(client, before.op, {
      now: Date.parse('2027-01-05T18:00:00.000Z'),
      env: { CLUB_HISTORICAL_CUTOFF117: cutoff },
    });
    expect(accepted.results[0]).toMatchObject({ status: 'applied', record: { entity: 'order', id: before.data.giftId } });
    const atCutoff = await historical(client, `${prefix}-cut-b`, cutoff);
    const refused = await send(client, atCutoff.op, {
      now: Date.parse('2027-01-05T18:00:00.000Z'),
      env: { CLUB_HISTORICAL_CUTOFF117: cutoff },
    });
    expect(refused.results[0]).toMatchObject({ status: 'invalid', reason: 'historico_invalido' });
    expect(await serverRecord('redemption', atCutoff.data.id)).toBeNull();
    expect(await serverRecord('order', atCutoff.data.giftId)).toBeNull();
    // A later historical upload is accepted with a later configured cutoff but never outside the window.
    const after = await historical(client, `${prefix}-cut-c`, '2026-12-20T18:00:00.000Z');
    const acceptedLater = await send(client, after.op, {
      now: Date.parse('2027-01-05T18:00:00.000Z'),
      env: { CLUB_HISTORICAL_CUTOFF117: '2026-12-21T00:00:00.000Z' },
    });
    expect(acceptedLater.results[0]?.status).toBe('applied');
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['date only', '2026-12-19'],
    ['without milliseconds', '2026-12-19T06:00:00Z'],
    ['with offset', '2026-12-19T06:00:00.000+00:00'],
    ['impossible date', '2026-02-30T00:00:00.000Z'],
    ['not an instant', 'ayer'],
  ])('rejects only historical legacy with a %s cutoff, preserves data and keeps current redemption valid', async (_name, cutoff) => {
    const client = await newClient();
    // Seed an unrelated existing row to prove the refusal preserves stored data.
    const existingHolder = `${prefix}-keep`;
    await seedGroup(existingHolder);
    const existing = redemption(client, existingHolder);
    expect((await send(client, createRedeemOp(client, existingHolder, existing), {
      env: { CLUB_REDEMPTION117_ENABLED: 'true', DIAGNOSTICS: undefined },
    })).results[0]?.status).toBe('applied');
    const existingRed = await serverRecord('redemption', existing.id);
    const existingGift = await serverRecord('order', existing.giftId);

    const historicalHolder = `${prefix}-hist`;
    const legacy = await historical(client, historicalHolder, NOW_ISO);
    const refused = await send(client, legacy.op, {
      now: Date.parse('2027-01-05T18:00:00.000Z'),
      env: { CLUB_HISTORICAL_CUTOFF117: cutoff },
    });
    expect(refused.results[0]).toMatchObject({ status: 'invalid', reason: 'historico_invalido' });
    expect(await serverRecord('redemption', legacy.data.id)).toBeNull();
    expect(await serverRecord('order', legacy.data.giftId)).toBeNull();
    expect(await serverRecord('redemption', existing.id)).toEqual(existingRed);
    expect(await serverRecord('order', existing.giftId)).toEqual(existingGift);

    // The same bad or missing cutoff never disables a valid current redemption when writes are enabled.
    const currentHolder = `${prefix}-curr`;
    await seedGroup(currentHolder);
    const current = redemption(client, currentHolder);
    const applied = await send(client, createRedeemOp(client, currentHolder, current), {
      env: { CLUB_HISTORICAL_CUTOFF117: cutoff },
    });
    expect(applied.results[0]).toMatchObject({ status: 'applied', record: { entity: 'order', id: current.giftId } });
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

describe('replay durable, snapshot guards and gift reactivation (#566 Worker review)', () => {
  it('replaying a redeem after the alias changes answers the canonical gift and redemption of the first ACK', async () => {
    const client = await newClient();
    const kept = `${prefix}-a`;
    const absorbed = `${prefix}-b`;
    await seedGroup(kept, 4);
    await put('client', absorbed, { createdBy: 'prueba', createdAt: NOW_ISO, name: 'Clienta ficticia B', channel: 'whatsapp' });
    for (let n = 11; n <= 14; n += 1) {
      const orderId = seedOrderId(absorbed, n);
      await put('order', orderId, {
        clientId: absorbed, state: 'entregado', itemsCents: 60_000, totalCents: 60_000, createdAt: '2026-06-10T18:00:00.000Z',
      });
      await put('payment', seedPaymentId(absorbed, n), { orderId, amountCents: 60_000 });
    }
    await env.DB.prepare('INSERT INTO client_alias (alias_id, target_id) VALUES (?, ?)').bind(absorbed, kept).run();
    const data = redemption(client, absorbed);
    const op = createRedeemOp(client, absorbed, data);
    expect((await send(client, op)).results[0]).toMatchObject({
      status: 'applied', record: { entity: 'order', id: giftOrderIdFor(redemptionId(kept, 1), 1) },
    });
    // The alias disappears after the ACK: a fresh normalization would pick the absorbed id, not the stored canonical one.
    await env.DB.prepare('DELETE FROM client_alias WHERE alias_id = ? AND target_id = ?').bind(absorbed, kept).run();
    const replay = await send(client, op);
    expect(replay.results[0]).toMatchObject({
      status: 'duplicate',
      record: { entity: 'order', id: giftOrderIdFor(redemptionId(kept, 1), 1) },
      related: [{ entity: 'redemption', id: redemptionId(kept, 1), fields: { clientId: kept } }],
    });
    expect(await serverRecord('redemption', redemptionId(absorbed, 1))).toBeNull();
    expect(await serverRecord('order', giftOrderIdFor(redemptionId(absorbed, 1), 1))).toBeNull();
  });

  it('replaying a normalized redeem after another florist undoes it returns canonical identity without old related', async () => {
    const client = await newClient();
    const other = await newClient(client.link.uid);
    const kept = `${prefix}-a`;
    const absorbed = `${prefix}-b`;
    await seedGroup(kept, 4);
    await put('client', absorbed, { createdBy: 'prueba', createdAt: NOW_ISO, name: 'Clienta ficticia B', channel: 'whatsapp' });
    for (let n = 11; n <= 14; n += 1) {
      const orderId = seedOrderId(absorbed, n);
      await put('order', orderId, {
        clientId: absorbed, state: 'entregado', itemsCents: 60_000, totalCents: 60_000, createdAt: '2026-06-10T18:00:00.000Z',
      });
      await put('payment', seedPaymentId(absorbed, n), { orderId, amountCents: 60_000 });
    }
    await env.DB.prepare('INSERT INTO client_alias (alias_id, target_id) VALUES (?, ?)').bind(absorbed, kept).run();
    const local = redemption(client, absorbed);
    const op = createRedeemOp(client, absorbed, local);
    expect((await send(client, op)).results[0]).toMatchObject({
      status: 'applied', record: { entity: 'order', id: giftOrderIdFor(redemptionId(kept, 1), 1) },
    });
    const canonicalId = redemptionId(kept, 1);
    const canonicalGift = giftOrderIdFor(canonicalId, 1);
    const receivedBefore = await env.DB.prepare('SELECT received FROM records WHERE entity = ? AND id = ?')
      .bind('order', canonicalGift).first<{ received: string | null }>();
    // Another florist undoes the redemption before the first phone retries its lost ACK.
    expect((await send(other, undoOp(other, canonicalId, canonicalGift, 1, 1, cancelPatch(other)), { now: LATER_MS })).results[0]?.status)
      .toBe('applied');
    const replay = await send(client, op, { now: LATER_MS + 1000 });
    const result = replay.results[0]!;
    expect(result).toMatchObject({
      status: 'duplicate',
      record: { entity: 'order', id: canonicalGift, fields: { state: 'cancelado' } },
    });
    expect(result.canonical).toEqual([
      { entity: 'order', id: canonicalGift },
      { entity: 'redemption', id: canonicalId },
    ]);
    expect(result.related).toBeUndefined();
    expect(await serverRecord('redemption', redemptionId(absorbed, 1))).toBeNull();
    expect(await serverRecord('order', giftOrderIdFor(redemptionId(absorbed, 1), 1))).toBeNull();
    // The original reception instant of createdAt survives the other florist's undo and the replay.
    const receivedAfter = await env.DB.prepare('SELECT received FROM records WHERE entity = ? AND id = ?')
      .bind('order', canonicalGift).first<{ received: string | null }>();
    const before = JSON.parse(receivedBefore?.received ?? '{}') as Record<string, { v: string; at?: string }>;
    const after = JSON.parse(receivedAfter?.received ?? '{}') as Record<string, { v: string; at?: string }>;
    expect(after.createdAt).toEqual(before.createdAt);
    expect(after.createdAt).toEqual({ v: NOW_ISO, at: NOW_ISO });
    expect(after.cancelledAt).toEqual({ v: LATER, at: LATER });
  });

  it('a revoked session and another device scope never receive the durable receipt data on replay', async () => {
    const client = await newClient();
    const other = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder);
    const data = redemption(client, holder);
    const op = createRedeemOp(client, holder, data);
    expect((await send(client, op)).results[0]).toMatchObject({
      status: 'applied', record: { entity: 'order', id: data.giftId },
    });
    const foreign = await push({ ...env } as Env, deviceOf(other), [{ ...op, deviceId: other.link.deviceId }], new QueryBudget(), LATER_MS);
    expect(foreign.results).toEqual([{ opId: op.opId, status: 'invalid', record: null, reason: 'device_mismatch' }]);
    await env.DB.prepare('UPDATE devices SET revoked_at = ? WHERE id = ?').bind(NOW_ISO, client.link.deviceId).run();
    const revoked = await push({ ...env } as Env, deviceOf(client), [op], new QueryBudget(), LATER_MS);
    expect(revoked.results).toEqual([{ opId: op.opId, status: 'invalid', record: null, reason: 'forbidden' }]);
  });

  it('revoking the session between plan and batch refuses the redeem with a minimal rejection, no rows or ACK, and cuts the push suffix', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder, 16);
    const data = redemption(client, holder, 1);
    const second = redemption(client, holder, 2);
    const op = createRedeemOp(client, holder, data);
    const after = createRedeemOp(client, holder, second, {}, `${client.link.deviceCode}-0002`);
    let revoked = false;
    const db = beforeWriteBatch(async () => {
      await env.DB.prepare('UPDATE devices SET revoked_at = ? WHERE id = ?').bind(NOW_ISO, client.link.deviceId).run();
      revoked = true;
    });
    const outcome = await push({ ...env, DB: db } as Env, deviceOf(client), [op, after], new QueryBudget(), NOW);
    expect(revoked).toBe(true);
    expect(outcome.results).toEqual([{ opId: op.opId, status: 'invalid', record: null, reason: 'forbidden' }]);
    expect(await serverRecord('redemption', data.id)).toBeNull();
    expect(await serverRecord('order', data.giftId)).toBeNull();
    expect(await serverRecord('redemption', second.id)).toBeNull();
    expect(await serverRecord('order', second.giftId)).toBeNull();
  });

  it('revoking the session between plan and batch refuses undo, redo, cancel and delete with the minimal rejection', async () => {
    const runRevoked = async (lane: 'undo' | 'redo' | 'cancel' | 'delete') => {
      const client = await newClient();
      const holder = `${prefix}-${lane}`;
      await seedGroup(holder);
      const data = redemption(client, holder);
      expect((await send(client, createRedeemOp(client, holder, data))).results[0]?.status).toBe('applied');
      if (lane === 'redo') {
        expect((await send(client, undoOp(client, data.id, data.giftId, 1, 1, cancelPatch(client)), { now: LATER_MS })).results[0]?.status).toBe('applied');
      }
      const storedRedemption = await serverRecord('redemption', data.id);
      const storedGift = await serverRecord('order', data.giftId);
      const targetGift = lane === 'redo' ? giftOrderIdFor(data.id, 2) : data.giftId;
      let op: Operation;
      let now = NOW;
      let db: D1Database;
      const revoke = async () => {
        await env.DB.prepare('UPDATE devices SET revoked_at = ? WHERE id = ?').bind(NOW_ISO, client.link.deviceId).run();
      };
      if (lane === 'undo') {
        op = undoOp(client, data.id, data.giftId, 1, 1, cancelPatch(client));
        now = LATER_MS;
        db = beforeWriteBatch(revoke);
      } else if (lane === 'redo') {
        const redo = redoData(client, holder, 2);
        op = redoOp(client, holder, redo, 2, `${client.link.deviceCode}-0002`);
        now = LATEST_MS;
        db = beforeWriteBatch(revoke);
      } else if (lane === 'cancel') {
        op = operation(client, 'order', data.giftId, 'update', cancelPatch(client), { baseRevision: 1 });
        now = LATER_MS;
        db = beforeWriteBatch(revoke);
      } else {
        op = operation(client, 'order', data.giftId, 'delete', {}, { baseRevision: 1 });
        now = LATER_MS;
        db = beforeWriteBatch(revoke);
      }
      const outcome = await send(client, op, { db, now });
      expect(outcome.results).toEqual([{ opId: op.opId, status: 'invalid', record: null, reason: 'forbidden' }]);
      expect(await serverRecord('redemption', data.id)).toEqual(storedRedemption);
      expect(await serverRecord('order', data.giftId)).toEqual(storedGift);
      expect(await serverRecord('redemption', targetGift)).toBeNull();
      expect(await env.DB.prepare('SELECT 1 AS ok FROM applied_ops WHERE op_id = ?').bind(op.opId).first()).toBeNull();
    };
    await runRevoked('undo');
    await runRevoked('redo');
    await runRevoked('cancel');
    await runRevoked('delete');
  });

  it('an active session that only lost pedidos keeps sin_permiso and does not cut the push suffix', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    const other = `${prefix}-b`;
    await seedGroup(holder);
    await seedGroup(other);
    const first = redemption(client, holder, 1);
    const second = redemption(client, other, 1);
    const op = createRedeemOp(client, holder, first);
    const suffix = createRedeemOp(client, other, second);
    await env.DB.prepare("UPDATE accounts SET role = 'colaboradora', permissions = ? WHERE uid = ?")
      .bind(JSON.stringify(['pedidos']), client.link.uid).run();
    const helper = { ...deviceOf(client), role: 'colaboradora', permissions: ['pedidos'] } as unknown as ReturnType<typeof deviceOf>;
    const db = beforeWriteBatch(async () => {
      await env.DB.prepare('UPDATE accounts SET permissions = ? WHERE uid = ?')
        .bind(JSON.stringify(['catalogo']), client.link.uid).run();
    });
    try {
      const outcome = await push({ ...env, DB: db } as Env, helper, [op, suffix], new QueryBudget(), NOW);
      expect(outcome.results).toEqual([
        expect.objectContaining({ opId: op.opId, status: 'invalid', reason: 'sin_permiso' }),
        expect.objectContaining({ opId: suffix.opId, status: 'invalid', reason: 'sin_permiso' }),
      ]);
      expect(await serverRecord('redemption', first.id)).toBeNull();
      expect(await serverRecord('order', first.giftId)).toBeNull();
      expect(await serverRecord('redemption', second.id)).toBeNull();
      expect(await serverRecord('order', second.giftId)).toBeNull();
    } finally {
      await env.DB.prepare("UPDATE accounts SET role = 'admin', permissions = '[]' WHERE uid = ?").bind(client.link.uid).run();
    }
  });

  it('a payment deleted after planning aborts the stale garden recount and replans to jardin_incompleto', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder, 8);
    const data = redemption(client, holder);
    let changed = false;
    const db = beforeWriteBatch(async () => {
      await env.DB.prepare("UPDATE records SET deleted_at = ? WHERE entity = 'payment' AND id = ?")
        .bind(NOW_ISO, seedPaymentId(holder, 1)).run();
      changed = true;
    });
    const outcome = await send(client, createRedeemOp(client, holder, data), { db });
    expect(changed).toBe(true);
    expect(outcome.results[0]).toMatchObject({ status: 'invalid', reason: 'jardin_incompleto' });
    expect(await serverRecord('redemption', data.id)).toBeNull();
    expect(await serverRecord('order', data.giftId)).toBeNull();
  });

  it('a calendar setting changed after planning aborts the stale pickup-day check', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder);
    const data = redemption(client, holder);
    const original = await env.DB.prepare("SELECT fields FROM records WHERE entity = 'setting' AND id = 'global'")
      .first<{ fields: string }>();
    let changed = false;
    const db = beforeWriteBatch(async () => {
      await env.DB.prepare("UPDATE records SET fields = json_set(fields, '$.noDeliveryDates', ?) WHERE entity = 'setting' AND id = 'global'")
        .bind(JSON.stringify(['2026-12-16'])).run();
      changed = true;
    });
    try {
      const outcome = await send(client, createRedeemOp(client, holder, data), { db });
      expect(changed).toBe(true);
      expect(outcome.results[0]).toMatchObject({ status: 'invalid', reason: 'bad_pickup_date:sin_envio' });
      expect(await serverRecord('redemption', data.id)).toBeNull();
      expect(await serverRecord('order', data.giftId)).toBeNull();
    } finally {
      if (original) {
        await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'setting' AND id = 'global'")
          .bind(original.fields).run();
      }
    }
  });

  it('a later card added before the undo batch aborts the stale undo and replans as no_es_la_ultima', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder, 16);
    const first = redemption(client, holder, 1);
    expect((await send(client, createRedeemOp(client, holder, first))).results[0]?.status).toBe('applied');
    const op = undoOp(client, first.id, first.giftId, 1, 1, cancelPatch(client));
    let added = false;
    const db = beforeWriteBatch(async () => {
      const second = redemption(client, holder, 2);
      await put('redemption', second.id, second.fields);
      added = true;
    });
    const outcome = await send(client, op, { db, now: LATER_MS });
    expect(added).toBe(true);
    expect(outcome.results[0]).toMatchObject({ status: 'invalid', reason: 'no_es_la_ultima' });
    expect(JSON.parse((await serverRecord('redemption', first.id))!.fields).undoneAt).toBeNull();
    expect(JSON.parse((await serverRecord('order', first.giftId))!.fields).state).toBe('confirmado');
  });

  it('never reactivates a cancelled Club gift from the generic Papelera path (earlier card kept later one)', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder, 16);
    const first = redemption(client, holder, 1);
    expect((await send(client, createRedeemOp(client, holder, first))).results[0]?.status).toBe('applied');
    const second = redemption(client, holder, 2);
    expect((await send(client, createRedeemOp(client, holder, second, {}, `${client.link.deviceCode}-0002`))).results[0]?.status).toBe('applied');
    expect((await send(client, operation(client, 'order', first.giftId, 'update', cancelPatch(client), { baseRevision: 1 }), { now: LATER_MS })).results[0])
      .toMatchObject({ status: 'applied', record: { id: first.giftId, fields: { state: 'cancelado' } } });
    const current = (await serverRecord('order', first.giftId))!;
    const at = '2026-12-14T21:00:00.000Z';
    const history = JSON.parse(String((JSON.parse(current.fields) as Fields).stateHistory)) as unknown[];
    const reactivate = operation(client, 'order', first.giftId, 'update', {
      state: 'confirmado',
      stateHistory: JSON.stringify([...history, { from: 'cancelado', to: 'confirmado', at, by: client.link.uid }]),
    }, { baseRevision: current.revision });
    const outcome = await send(client, reactivate, { now: Date.parse(at) });
    expect(outcome.results[0]).toMatchObject({ status: 'invalid', reason: 'bad_state_transition' });
    expect(JSON.parse((await serverRecord('order', first.giftId))!.fields).state).toBe('cancelado');
    expect(JSON.parse((await serverRecord('redemption', first.id))!.fields).undoneAt).toBeNull();
    expect(JSON.parse((await serverRecord('redemption', second.id))!.fields).undoneAt).toBeNull();
  });

  it('budgets the real statements of the redeem lane and answers a prefix without writing when short', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder, 8);
    const data = redemption(client, holder);
    const op = createRedeemOp(client, holder, data);
    const short = new QueryBudget(19);
    const prefixOutcome = await push(
      { ...env, DB: countingDb(env.DB, short) } as Env, deviceOf(client), [op], short, NOW,
    );
    expect(prefixOutcome.results).toEqual([]);
    expect(short.used).toBe(0);
    expect(await serverRecord('redemption', data.id)).toBeNull();
    expect(await serverRecord('order', data.giftId)).toBeNull();
    const exact = new QueryBudget(20);
    const applied = await push(
      { ...env, DB: countingDb(env.DB, exact) } as Env, deviceOf(client), [op], exact, NOW,
    );
    expect(applied.results[0]).toMatchObject({ status: 'applied', record: { id: data.giftId } });
    expect(exact.used).toBe(20);
  });

  it('reserves the real catch requireEpoch statements so a just budget never crosses 50', async () => {
    const client = await newClient();
    const holder = `${prefix}-a`;
    await seedGroup(holder);
    const data = redemption(client, holder);
    const op = createRedeemOp(client, holder, data);
    const epoch = client.link.epoch;
    // src/sync.ts documents the create lane at 20 statements plus +3 for the armed epoch preflight, batch guard and catch.
    const laneReserve = 20 + 3;
    // src/index.ts authenticates and reads currentEpoch before push in the same request budget.
    const httpRead = 2;
    const short = new QueryBudget(laneReserve - 1);
    const prefixOutcome = await push(
      { ...env, DB: countingDb(env.DB, short) } as Env, deviceOf(client), [op], short, NOW, undefined, epoch,
    );
    expect(prefixOutcome.results).toEqual([]);
    expect(short.used).toBe(0);
    const exact = new QueryBudget(D1_QUERY_LIMIT - httpRead);
    const db = beforeWriteBatch(async () => {
      await env.DB.prepare('UPDATE devices SET revoked_at = ? WHERE id = ?').bind(NOW_ISO, client.link.deviceId).run();
    });
    const outcome = await push(
      { ...env, DB: countingDb(db, exact) } as Env, deviceOf(client), [op], exact, NOW, undefined, epoch,
    );
    expect(outcome.results).toEqual([{ opId: op.opId, status: 'invalid', record: null, reason: 'forbidden' }]);
    expect(exact.used).toBeLessThanOrEqual(50);
    expect(await serverRecord('redemption', data.id)).toBeNull();
    expect(await serverRecord('order', data.giftId)).toBeNull();
  });
});
