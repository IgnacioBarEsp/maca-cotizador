// #560 (tareas 2.1 y 2.2, P1 y P2 de hot-patch.md): el Worker genera el código de seguimiento en la misma escritura
// que lo enciende, lo cambia al volver a encender, rechaza que un dispositivo lo escriba y rechaza fotos que no puede
// publicar. Datos ficticios.
import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { SETTING_ID } from '../../shared/src/domain/seed';
import { TRACK_CODE_ALPHABET117 } from '../../shared/src/domain/tracking117';
import { PRESENTATIONS_HOLD_REASON, type Fields, type Operation } from '../../shared/src/protocol/types';
import { countingDb, QueryBudget } from '../src/db-budget';
import type { Env, DeviceContext } from '../src/env';
import { HttpError } from '../src/http';
import { push } from '../src/sync';
import { acceptedQuote, deviceOf, newClient, orderFields, paymentFields, serverRecord, type TestClient } from './helpers';

const asOf = Date.parse('2026-11-29T06:00:00Z');
const id = () => crypto.randomUUID();
const CODE = new RegExp(`^[${TRACK_CODE_ALPHABET117}]{10}$`);
const op = (user: TestClient, entity: Operation['entity'], entityId: string, kind: Operation['kind'], fields: Fields, extras: Partial<Operation> = {}): Operation =>
  ({ opId: id(), deviceId: user.link.deviceId, entity, entityId, kind, fields, protocolVersion: 1, ...extras });

const HOLD = { HOLD_MATERIAL_PRESENTATIONS117: 'true' } as const;
const ENABLED = { ORDER_EXTENSIONS117_ENABLED: 'true' } as const;

function pushWith(
  user: TestClient,
  operation: Operation,
  device: DeviceContext = deviceOf(user),
  now = asOf,
  overrides: Partial<Env> = {},
) {
  const budget = new QueryBudget();
  return push({ ...env, ...overrides, DB: countingDb(env.DB, budget) } as Env, device, [operation], budget, now);
}

/** Positive fixture for #560/#628: the explicit flag is enabled unless a case overrides it. */
function send(user: TestClient, operation: Operation, device: DeviceContext = deviceOf(user), now = asOf, overrides: Partial<Env> = {}) {
  return pushWith(user, operation, device, now, { ...ENABLED, ...overrides });
}

/** Negative fixture: leaves ORDER_EXTENSIONS117_ENABLED absent (the default compatibility mode). */
function sendWithoutFlag(
  user: TestClient,
  operation: Operation,
  device: DeviceContext = deviceOf(user),
  now = asOf,
  overrides: Partial<Env> = {},
) {
  return pushWith(user, operation, device, now, overrides);
}

async function stored(oid: string): Promise<Fields> {
  const row = await serverRecord('order', oid);
  return JSON.parse(row!.fields) as Fields;
}

async function settingOp(user: TestClient, fields: Fields, extras: Partial<Operation> = {}): Promise<Operation> {
  const row = await serverRecord('setting', SETTING_ID);
  return op(user, 'setting', SETTING_ID, 'update', fields, { baseRevision: row!.revision, ...extras });
}

async function ownOrder(user: TestClient, patch: Fields = {}) {
  const quote = id();
  const accepted = await acceptedQuote(user, quote);
  await user.engine.sync();
  const oid = id();
  const fields = orderFields(user, quote, accepted, { folio: user.link.deviceCode + '-0001', ...patch });
  return { quote, oid, create: op(user, 'order', oid, 'create', fields) };
}

const EPOCH_BASE = 'epoca-base-560';
const EPOCH_FAKE = 'epoca-ficticia-560';
const RESTORED_BASE = 41;
const RESTORED_FAKE = 97;
type SavedEpochMeta = { epoch?: string; restoredAtSeq?: string };

async function saveEpochMeta(): Promise<SavedEpochMeta> {
  const { results } = await env.DB.prepare(
    "SELECT key, value FROM meta WHERE key IN ('epoch', 'restored_at_seq')",
  ).all<{ key: string; value: string }>();
  const values = Object.fromEntries(results.map((row) => [row.key, row.value]));
  return { epoch: values.epoch, restoredAtSeq: values.restored_at_seq };
}

async function writeEpochMeta(epoch: string, restoredAtSeq: number): Promise<void> {
  await env.DB.batch([
    env.DB.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('epoch', ?)").bind(epoch),
    env.DB.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('restored_at_seq', ?)").bind(String(restoredAtSeq)),
  ]);
}

async function restoreEpochMeta(saved: SavedEpochMeta): Promise<void> {
  const statements = [env.DB.prepare("DELETE FROM meta WHERE key IN ('epoch', 'restored_at_seq')")];
  if (saved.epoch !== undefined) statements.push(env.DB.prepare("INSERT INTO meta (key, value) VALUES ('epoch', ?)").bind(saved.epoch));
  if (saved.restoredAtSeq !== undefined) {
    statements.push(env.DB.prepare("INSERT INTO meta (key, value) VALUES ('restored_at_seq', ?)").bind(saved.restoredAtSeq));
  }
  await env.DB.batch(statements);
}

async function pushStateSnapshot(): Promise<Record<string, unknown[]>> {
  const tables: readonly (readonly [string, string])[] = [
    ['records', 'entity, id'],
    ['applied_ops', 'op_id'],
    ['change_log', 'seq'],
    ['order_quote', 'quote_id, order_id'],
    ['folios', 'folio'],
    ['payment_reversal', 'reverses'],
  ];
  const snapshot: Record<string, unknown[]> = {};
  for (const [table, order] of tables) {
    const { results } = await env.DB.prepare(`SELECT * FROM ${table} ORDER BY ${order}`).all();
    snapshot[table] = results;
  }
  return snapshot;
}

async function withEpochFixture(run: () => Promise<void>): Promise<void> {
  const saved = await saveEpochMeta();
  await writeEpochMeta(EPOCH_BASE, RESTORED_BASE);
  try {
    await run();
  } finally {
    await restoreEpochMeta(saved);
  }
}

/** Defensive race: flips the epoch just before the selected D1 batch, after validation. */
async function expectEpochChangedOnBatch(
  user: TestClient,
  operations: Operation[],
  flipAtBatch = 1,
): Promise<void> {
  const budget = new QueryBudget();
  const counted = countingDb(env.DB, budget);
  let batches = 0;
  let flips = 0;
  const db = new Proxy(counted, {
    get(target, prop) {
      if (prop === 'batch') {
        return async (statements: D1PreparedStatement[]) => {
          batches += 1;
          if (batches === flipAtBatch) {
            flips += 1;
            await writeEpochMeta(EPOCH_FAKE, RESTORED_FAKE);
          }
          return target.batch(statements);
        };
      }
      const value = Reflect.get(target, prop, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  }) as D1Database;
  let caught: unknown;
  try {
    await push({ ...env, ...ENABLED, DB: db } as Env, deviceOf(user), operations, budget, asOf, undefined, EPOCH_BASE);
  } catch (error) {
    caught = error;
  } finally {
    await writeEpochMeta(EPOCH_BASE, RESTORED_BASE);
  }
  expect(flips).toBe(1);
  expect(caught).toBeInstanceOf(HttpError);
  expect((caught as HttpError).code).toBe('epoch_changed');
  expect((caught as HttpError).extra).toEqual({ epoch: EPOCH_FAKE, restoredAtSeq: RESTORED_FAKE });
}

async function expectEpochChanged117(user: TestClient, operations: Operation[], flipAtBatch = 1): Promise<void> {
  await expectEpochChangedOnBatch(user, operations, flipAtBatch);
}

describe('seguimiento en el Worker (#560)', () => {
  it('un pedido nuevo con el ajuste canónico encendido sale con código y su instante', async () => {
    const user = await newClient();
    await send(user, await settingOp(user, { trackNew117: true }));
    const { oid, create } = await ownOrder(user);
    const { results } = await send(user, create);
    expect(results[0]?.status).toBe('applied');
    const fields = await stored(oid);
    expect(fields.track117).toBe('{"on":true}');
    expect(String(fields.trackCode117)).toMatch(CODE);
    expect(fields.trackSince117).toBe(new Date(asOf).toISOString());
    expect(results[0]?.record?.fields.trackCode117).toBe(fields.trackCode117);
    await send(user, await settingOp(user, { trackNew117: false }));
  });

  it('encender guarda un código; apagar lo conserva; volver a encender lo cambia', async () => {
    const user = await newClient();
    const { oid, create } = await ownOrder(user);
    await send(user, create);
    expect((await stored(oid)).trackCode117).toBeUndefined();

    const on = await send(user, op(user, 'order', oid, 'update', { track117: '{"on":true}' }, { baseRevision: 1 }));
    expect(on.results[0]?.status).toBe('applied');
    const first = (await stored(oid)).trackCode117;
    expect(String(first)).toMatch(CODE);

    const off = await send(user, op(user, 'order', oid, 'update', { track117: '{"on":false}' }, { baseRevision: 2 }));
    expect(off.results[0]?.status).toBe('applied');
    expect((await stored(oid)).trackCode117).toBe(first);

    await send(user, op(user, 'order', oid, 'update', { track117: '{"on":true}' }, { baseRevision: 3 }));
    const again = (await stored(oid)).trackCode117;
    expect(String(again)).toMatch(CODE);
    expect(again).not.toBe(first);
  });

  it('dos sesiones que encienden sobre la misma revisión dejan un solo código', async () => {
    const user = await newClient();
    const { oid, create } = await ownOrder(user);
    await send(user, create);
    const left = await send(user, op(user, 'order', oid, 'update', { track117: '{"on":true}' }, { baseRevision: 1 }));
    const right = await send(user, op(user, 'order', oid, 'update', { track117: '{"on":true}' }, { baseRevision: 1 }));
    expect(left.results[0]?.status).toBe('applied');
    expect(right.results[0]).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    const row = await serverRecord('order', oid);
    expect(row?.revision).toBe(2);
  });

  it('un dispositivo no escribe el código ni su instante', async () => {
    const user = await newClient();
    const { oid, create } = await ownOrder(user, { trackCode117: 'B2C3D4F5G6' });
    expect((await send(user, create)).results[0]).toMatchObject({ status: 'invalid', reason: 'server_only_field:trackCode117' });
    const clean = await ownOrder(user);
    await send(user, clean.create);
    const update = op(user, 'order', clean.oid, 'update', { trackSince117: '2026-11-29T05:00:00.000Z' }, { baseRevision: 1 });
    expect((await send(user, update)).results[0]).toMatchObject({ status: 'invalid', reason: 'server_only_field:trackSince117' });
    expect(await serverRecord('order', oid)).toBeNull();
  });

  it('una cuenta sin «Gestionar pedidos y pagos» no enciende un pedido', async () => {
    const user = await newClient();
    const { oid, create } = await ownOrder(user);
    await send(user, create);
    const catalogOnly: DeviceContext = { ...deviceOf(user), role: 'colaboradora', permissions: ['catalogo'] };
    const result = await send(user, op(user, 'order', oid, 'update', { track117: '{"on":true}' }, { baseRevision: 1 }), catalogOnly);
    expect(result.results[0]).toMatchObject({ status: 'invalid', reason: 'sin_permiso' });
    expect((await stored(oid)).track117).toBeUndefined();
  });

  it('«Activar en pedidos nuevos» pide «Editar catálogo, precios y reglas»', async () => {
    const user = await newClient();
    const ordersOnly: DeviceContext = { ...deviceOf(user), role: 'colaboradora', permissions: ['pedidos'] };
    const refused = await send(user, op(user, 'setting', SETTING_ID, 'update', { trackNew117: true }), ordersOnly);
    expect(refused.results[0]).toMatchObject({ status: 'invalid', reason: 'sin_permiso' });
    const applied = await send(user, await settingOp(user, { trackNew117: true }));
    expect(applied.results[0]).toMatchObject({ status: 'applied' });
    // Deja el ajuste como estaba para las demás pruebas.
    await send(user, await settingOp(user, { trackNew117: false }));
  });

  it('rechaza como foto una de referencia o una que no se puede publicar', async () => {
    const user = await newClient();
    const { oid, create } = await ownOrder(user);
    await send(user, create);
    const reference = 'ab'.repeat(16);
    await env.DB.prepare(
      "INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields) VALUES ('quote', ?, 1, NULL, 'D0', 0, 0, NULL, ?)",
    ).bind(id(), JSON.stringify({ imageKeys: JSON.stringify([reference]) })).run();
    const withReference = op(user, 'order', oid, 'update', { track117: JSON.stringify({ on: true, photoKey: reference }) }, { baseRevision: 1 });
    expect((await send(user, withReference)).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:track117:foto_referencia' });
    const unknown = op(user, 'order', oid, 'update', { track117: JSON.stringify({ on: true, photoKey: 'cd'.repeat(16) }) }, { baseRevision: 1 });
    expect((await send(user, unknown)).results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:track117:foto_no_permitida' });
    expect((await stored(oid)).trackCode117).toBeUndefined();
  });

  it('un pedido nuevo con anticipo descarta la foto implícita y sigue el ajuste canónico', async () => {
    const user = await newClient();
    await send(user, await settingOp(user, { trackNew117: true }));
    const { oid, create } = await ownOrder(user, {
      state: 'confirmado',
      track117: JSON.stringify({ on: true, photoKey: 'ef'.repeat(16) }),
    });
    const result = await send(user, {
      ...create,
      initialPayment: { id: id(), fields: paymentFields(user, oid, 250) },
    });
    expect(result.results[0]?.status).toBe('applied');
    const fields = await stored(oid);
    expect(fields.track117).toBe('{"on":true}');
    expect(String(fields.trackCode117)).toMatch(CODE);
    expect(fields.trackSince117).toBe(new Date(asOf).toISOString());
    await send(user, await settingOp(user, { trackNew117: false }));
  });

  it('sin flag por omisión rechaza trackNew117 y track117 con D1 y ACK intactos; el resto de ventas sigue', async () => {
    const user = await newClient();
    const { oid, create } = await ownOrder(user);
    const created = await sendWithoutFlag(user, create);
    expect(created.results[0]?.status).toBe('applied');
    const createdFields = await stored(oid);
    expect(createdFields.folio).toBeTruthy();
    expect(created.results[0]?.record?.fields.folio).toBe(createdFields.folio);
    expect(created.results[0]?.record?.fields.track117).toBeUndefined();
    expect(createdFields.trackCode117).toBeUndefined();

    const beforeOrder = await serverRecord('order', oid);
    const beforeSetting = await serverRecord('setting', SETTING_ID);
    const beforeSettingSeq = await env.DB.prepare("SELECT seq FROM records WHERE entity = 'setting' AND id = ?").bind(SETTING_ID).first<{ seq: number }>();
    const settingChange = await settingOp(user, { trackNew117: true });
    const setting = await sendWithoutFlag(user, settingChange);
    expect(setting.results[0]).toMatchObject({ status: 'invalid', reason: PRESENTATIONS_HOLD_REASON });
    expect(setting.results[0]?.status).not.toBe('applied');
    const afterSetting = await serverRecord('setting', SETTING_ID);
    const afterSettingSeq = await env.DB.prepare("SELECT seq FROM records WHERE entity = 'setting' AND id = ?").bind(SETTING_ID).first<{ seq: number }>();
    expect(afterSetting?.fields).toBe(beforeSetting?.fields);
    expect(afterSetting?.revision).toBe(beforeSetting?.revision);
    expect(afterSettingSeq?.seq).toBe(beforeSettingSeq?.seq);
    expect(await env.DB.prepare('SELECT op_id FROM applied_ops WHERE op_id = ?').bind(settingChange.opId).first()).toBeNull();

    const on = await sendWithoutFlag(user, op(user, 'order', oid, 'update', { track117: '{"on":true}' }, { baseRevision: 1 }));
    expect(on.results[0]).toMatchObject({ status: 'invalid', reason: PRESENTATIONS_HOLD_REASON });
    expect(on.results[0]?.record?.revision).toBe(1);
    const afterOrder = await serverRecord('order', oid);
    expect(afterOrder?.revision).toBe(beforeOrder?.revision);
    const after = await stored(oid);
    expect(after.track117).toBeUndefined();
    expect(after.trackCode117).toBeUndefined();
    expect(after.trackSince117).toBeUndefined();

    const ordinary = await sendWithoutFlag(user, op(user, 'order', oid, 'update', { notes: 'Venta legacy' }, { baseRevision: 1 }));
    expect(ordinary.results[0]?.status).toBe('applied');
    expect(ordinary.results[0]?.record?.fields.notes).toBe('Venta legacy');
    expect((await stored(oid)).notes).toBe('Venta legacy');
    expect((await serverRecord('order', oid))?.revision).toBe(2);
  });

  it('solo ORDER_EXTENSIONS117_ENABLED exactamente true activa las escrituras de seguimiento', async () => {
    const user = await newClient();
    const { oid, create } = await ownOrder(user);
    const created = await sendWithoutFlag(user, create);
    expect(created.results[0]?.status).toBe('applied');
    for (const value of ['1', 'TRUE', 'false', '']) {
      const result = await pushWith(
        user,
        op(user, 'order', oid, 'update', { track117: '{"on":true}' }, { baseRevision: 1 }),
        deviceOf(user),
        asOf,
        { ORDER_EXTENSIONS117_ENABLED: value },
      );
      expect(result.results[0]).toMatchObject({ status: 'invalid', reason: PRESENTATIONS_HOLD_REASON });
    }
    expect((await stored(oid)).track117).toBeUndefined();
    const enabled = await send(user, op(user, 'order', oid, 'update', { track117: '{"on":true}' }, { baseRevision: 1 }));
    expect(enabled.results[0]?.status).toBe('applied');
    expect(String((await stored(oid)).trackCode117)).toMatch(CODE);
  });

  it('HOLD_MATERIAL_PRESENTATIONS117 ya no bloquea seguimiento cuando ORDER_EXTENSIONS117_ENABLED está activo', async () => {
    const user = await newClient();
    const { oid, create } = await ownOrder(user);
    await sendWithoutFlag(user, create);
    const device = deviceOf(user);
    const on = await send(user, op(user, 'order', oid, 'update', { track117: '{"on":true}' }, { baseRevision: 1 }), device, asOf, HOLD);
    expect(on.results[0]?.status).toBe('applied');
    expect(String((await stored(oid)).trackCode117)).toMatch(CODE);
    const setting = await send(user, await settingOp(user, { trackNew117: true }), device, asOf, HOLD);
    expect(setting.results[0]?.status).toBe('applied');
    expect(JSON.parse((await serverRecord('setting', SETTING_ID))!.fields).trackNew117).toBe(true);
    await send(user, await settingOp(user, { trackNew117: false }));
  });

  it('sin permiso se revisa antes que el bloqueo de extensiones de pedido', async () => {
    const user = await newClient();
    const { oid, create } = await ownOrder(user);
    await sendWithoutFlag(user, create);
    const catalogOnly: DeviceContext = { ...deviceOf(user), role: 'colaboradora', permissions: ['catalogo'] };
    const order = await sendWithoutFlag(user, op(user, 'order', oid, 'update', { track117: '{"on":true}' }, { baseRevision: 1 }), catalogOnly);
    expect(order.results[0]).toMatchObject({ status: 'invalid', reason: 'sin_permiso' });
    const ordersOnly: DeviceContext = { ...deviceOf(user), role: 'colaboradora', permissions: ['pedidos'] };
    const setting = await sendWithoutFlag(user, op(user, 'setting', SETTING_ID, 'update', { trackNew117: true }), ordersOnly);
    expect(setting.results[0]).toMatchObject({ status: 'invalid', reason: 'sin_permiso' });
    expect((await stored(oid)).track117).toBeUndefined();
  });

  it('sin flag el alta legacy sigue y descarta solo la metadata track, también con anticipo', async () => {
    const user = await newClient();
    await send(user, await settingOp(user, { trackNew117: true }));
    const auto = await ownOrder(user);
    const autoResult = await sendWithoutFlag(user, auto.create);
    expect(autoResult.results[0]?.status).toBe('applied');
    const autoFields = await stored(auto.oid);
    expect(autoFields.folio).toBeTruthy();
    expect(autoFields.track117).toBeUndefined();
    expect(autoFields.trackCode117).toBeUndefined();
    expect(autoFields.trackSince117).toBeUndefined();

    const explicit = await ownOrder(user, { track117: '{"on":true}' });
    const explicitResult = await sendWithoutFlag(user, explicit.create);
    expect(explicitResult.results[0]?.status).toBe('applied');
    expect(explicitResult.results[0]?.record?.fields.track117).toBeUndefined();
    expect(explicitResult.results[0]?.record?.fields.trackCode117).toBeUndefined();
    const explicitFields = await stored(explicit.oid);
    expect(explicitFields.folio).toBeTruthy();
    expect(explicitFields.track117).toBeUndefined();
    expect(explicitFields.trackCode117).toBeUndefined();
    expect(explicitFields.trackSince117).toBeUndefined();

    const paid = await ownOrder(user, {
      state: 'confirmado',
      track117: JSON.stringify({ on: true, photoKey: 'ef'.repeat(16) }),
    });
    const paymentId = id();
    const paidResult = await sendWithoutFlag(user, {
      ...paid.create,
      initialPayment: { id: paymentId, fields: paymentFields(user, paid.oid, 250) },
    });
    expect(paidResult.results[0]?.status).toBe('applied');
    const paidFields = await stored(paid.oid);
    expect(paidFields.track117).toBeUndefined();
    expect(paidFields.trackCode117).toBeUndefined();
    expect(await serverRecord('payment', paymentId)).not.toBeNull();
    await send(user, await settingOp(user, { trackNew117: false }));
  });

  it('trackNew117 exige revisión vigente y dos teléfonos no se pisan', async () => {
    const user = await newClient();
    const rev = (await serverRecord('setting', SETTING_ID))!.revision;
    const missing = await send(user, op(user, 'setting', SETTING_ID, 'update', { trackNew117: true }));
    expect(missing.results[0]).toMatchObject({ status: 'invalid', reason: 'missing_revision' });

    const first = await send(user, op(user, 'setting', SETTING_ID, 'update', { trackNew117: true }, { baseRevision: rev }));
    expect(first.results[0]?.status).toBe('applied');
    const stale = await send(user, op(user, 'setting', SETTING_ID, 'update', { trackNew117: false }, { baseRevision: rev }));
    expect(stale.results[0]).toMatchObject({ status: 'conflict', reason: 'stale_revision' });

    // La concurrencia legítima: el otro teléfono relee la revisión vigente y su cambio entra.
    const second = await send(user, op(user, 'setting', SETTING_ID, 'update', { trackNew117: false }, { baseRevision: rev + 1 }));
    expect(second.results[0]?.status).toBe('applied');
    expect(JSON.parse((await serverRecord('setting', SETTING_ID))!.fields).trackNew117).toBe(false);
  });

  it('alta sin pausa toma siempre el ajuste D1 canónico y descarta cualquier track117 del teléfono', async () => {
    const user = await newClient();
    await send(user, await settingOp(user, { trackNew117: true }));

    const auto = await ownOrder(user);
    const autoResult = await send(user, auto.create);
    expect(autoResult.results[0]?.status).toBe('applied');
    const autoFields = await stored(auto.oid);
    expect(autoFields.track117).toBe('{"on":true}');
    expect(String(autoFields.trackCode117)).toMatch(CODE);

    const phoneOff = await ownOrder(user, { track117: '{"on":false}' });
    const phoneOffResult = await send(user, phoneOff.create);
    expect(phoneOffResult.results[0]?.status).toBe('applied');
    const phoneOffFields = await stored(phoneOff.oid);
    expect(phoneOffFields.track117).toBe('{"on":true}');
    expect(String(phoneOffFields.trackCode117)).toMatch(CODE);

    const paid = await ownOrder(user, { state: 'confirmado' });
    const paymentId = id();
    const paidResult = await send(user, {
      ...paid.create,
      initialPayment: { id: paymentId, fields: paymentFields(user, paid.oid, 250) },
    });
    expect(paidResult.results[0]?.status).toBe('applied');
    expect(String((await stored(paid.oid)).trackCode117)).toMatch(CODE);
    expect(await serverRecord('payment', paymentId)).not.toBeNull();

    await send(user, await settingOp(user, { trackNew117: false }));
  });

  it('alta con cliente desactualizado que envía track117 true y ajuste canónico false: sin publicación, pedido y anticipo intactos', async () => {
    const user = await newClient();
    await send(user, await settingOp(user, { trackNew117: false }));
    const stale = await ownOrder(user, { state: 'confirmado', track117: '{"on":true}' });
    const paymentId = id();
    const result = await send(user, {
      ...stale.create,
      initialPayment: { id: paymentId, fields: paymentFields(user, stale.oid, 250) },
    });
    expect(result.results[0]?.status).toBe('applied');
    const fields = await stored(stale.oid);
    expect(fields.folio).toBeTruthy();
    expect(fields.track117).toBeUndefined();
    expect(fields.trackCode117).toBeUndefined();
    expect(fields.trackSince117).toBeUndefined();
    expect(result.results[0]?.record?.fields.track117).toBeUndefined();
    expect(result.results[0]?.record?.fields.trackCode117).toBeUndefined();
    expect(result.results[0]?.record?.fields.trackSince117).toBeUndefined();
    expect(await serverRecord('order', stale.oid)).not.toBeNull();
    expect(await serverRecord('payment', paymentId)).not.toBeNull();

    // La edición explícita posterior sigue permitida y genera el código.
    const explicit = await send(user, op(user, 'order', stale.oid, 'update', { track117: '{"on":true}' }, { baseRevision: 1 }));
    expect(explicit.results[0]?.status).toBe('applied');
    const after = await stored(stale.oid);
    expect(after.track117).toBe('{"on":true}');
    expect(String(after.trackCode117)).toMatch(CODE);
  });

  it('revalida dispositivo, cuenta y permiso en D1 dentro de tracking', async () => {
    const user = await newClient();
    const { oid, create } = await ownOrder(user);
    await send(user, create);
    const device = deviceOf(user);
    await env.DB.prepare("UPDATE accounts SET role = 'colaboradora', permissions = ? WHERE uid = ?")
      .bind(JSON.stringify(['pedidos']), device.uid).run();
    const collaborator: DeviceContext = { ...device, role: 'colaboradora', permissions: ['pedidos'] };
    const allowed = await send(user, op(user, 'order', oid, 'update', { track117: '{"on":true}' }, { baseRevision: 1 }), collaborator);
    expect(allowed.results[0]?.status).toBe('applied');

    await env.DB.prepare('UPDATE accounts SET permissions = ? WHERE uid = ?')
      .bind(JSON.stringify(['catalogo']), device.uid).run();
    const refused = await send(user, op(user, 'order', oid, 'update', { track117: '{"on":false}' }, { baseRevision: 2 }), collaborator);
    expect(refused.results[0]).toMatchObject({ status: 'invalid', reason: 'forbidden' });
    expect((await stored(oid)).track117).toBe('{"on":true}');

    await env.DB.prepare("UPDATE accounts SET role = 'admin', permissions = ? WHERE uid = ?")
      .bind(JSON.stringify(['catalogo', 'pedidos']), device.uid).run();
    await env.DB.prepare('UPDATE devices SET revoked_at = ? WHERE id = ?')
      .bind(new Date(asOf).toISOString(), device.id).run();
    const revoked = await send(user, op(user, 'order', oid, 'update', { track117: '{"on":false}' }, { baseRevision: 2 }));
    expect(revoked.results[0]).toMatchObject({ status: 'invalid', reason: 'forbidden' });
    expect((await stored(oid)).track117).toBe('{"on":true}');

    await env.DB.prepare('UPDATE devices SET revoked_at = NULL WHERE id = ?').bind(device.id).run();
    await env.DB.prepare('UPDATE accounts SET role = ?, permissions = ? WHERE uid = ?')
      .bind(device.role, JSON.stringify(device.permissions), device.uid).run();
  });
});

describe('seguimiento en el Worker: época exacta dentro del lote nuevo (#560)', () => {
  it('una época ficticia entre validación y lote no cambia el ajuste de seguimiento ni deja recibo o log', async () => {
    await withEpochFixture(async () => {
      const user = await newClient();
      const change = await settingOp(user, { trackNew117: true });
      const before = await pushStateSnapshot();
      await expectEpochChanged117(user, [change]);
      expect(await pushStateSnapshot()).toEqual(before);
      expect(JSON.parse((await serverRecord('setting', SETTING_ID))!.fields).trackNew117).not.toBe(true);
    });
  });

  it('la época ficticia rechaza el alta automática con y sin anticipo sin tocar pedido, pago, recibo ni log', async () => {
    await withEpochFixture(async () => {
      const user = await newClient();
      await send(user, await settingOp(user, { trackNew117: true }));
      try {
        const plain = await ownOrder(user);
        let before = await pushStateSnapshot();
        await expectEpochChanged117(user, [plain.create]);
        expect(await pushStateSnapshot()).toEqual(before);
        expect(await serverRecord('order', plain.oid)).toBeNull();

        const paid = await ownOrder(user, { state: 'confirmado' });
        const paymentId = id();
        const checkout: Operation = {
          ...paid.create,
          initialPayment: { id: paymentId, fields: paymentFields(user, paid.oid, 250) },
        };
        before = await pushStateSnapshot();
        await expectEpochChanged117(user, [checkout]);
        expect(await pushStateSnapshot()).toEqual(before);
        expect(await serverRecord('order', paid.oid)).toBeNull();
        expect(await serverRecord('payment', paymentId)).toBeNull();
      } finally {
        await send(user, await settingOp(user, { trackNew117: false }));
      }
    });
  });

  it('la época ficticia no enciende ni apaga el seguimiento individual', async () => {
    await withEpochFixture(async () => {
      const user = await newClient();
      const { oid, create } = await ownOrder(user);
      await send(user, create);

      const on = op(user, 'order', oid, 'update', { track117: '{"on":true}' }, { baseRevision: 1 });
      let before = await pushStateSnapshot();
      await expectEpochChanged117(user, [on]);
      expect(await pushStateSnapshot()).toEqual(before);
      expect((await stored(oid)).track117).toBeUndefined();

      expect((await send(user, on)).results[0]?.status).toBe('applied');
      const off = op(user, 'order', oid, 'update', { track117: '{"on":false}' }, { baseRevision: 2 });
      before = await pushStateSnapshot();
      await expectEpochChanged117(user, [off]);
      expect(await pushStateSnapshot()).toEqual(before);
      expect((await stored(oid)).track117).toBe('{"on":true}');
    });
  });

  it('la época ficticia conserva la operación previa ya aplicada y rechaza el lote de seguimiento siguiente', async () => {
    await withEpochFixture(async () => {
      const user = await newClient();
      const { oid, create } = await ownOrder(user);
      await send(user, create);
      const previous = op(user, 'order', oid, 'update', { notes: 'Operación previa' }, { baseRevision: 1 });
      const tracking = op(user, 'order', oid, 'update', { track117: '{"on":true}' }, { baseRevision: 2 });
      await expectEpochChanged117(user, [previous, tracking], 2);
      const row = await serverRecord('order', oid);
      const fields = JSON.parse(row!.fields) as Fields;
      expect(row?.revision).toBe(2);
      expect(fields.notes).toBe('Operación previa');
      expect(fields.track117).toBeUndefined();
      expect(fields.trackCode117).toBeUndefined();
    });
  });
});
