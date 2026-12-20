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
import { push } from '../src/sync';
import { acceptedQuote, deviceOf, newClient, orderFields, paymentFields, serverRecord, type TestClient } from './helpers';

const asOf = Date.parse('2026-11-29T06:00:00Z');
const id = () => crypto.randomUUID();
const CODE = new RegExp(`^[${TRACK_CODE_ALPHABET117}]{10}$`);
const op = (user: TestClient, entity: Operation['entity'], entityId: string, kind: Operation['kind'], fields: Fields, extras: Partial<Operation> = {}): Operation =>
  ({ opId: id(), deviceId: user.link.deviceId, entity, entityId, kind, fields, protocolVersion: 1, ...extras });

const HOLD = { HOLD_MATERIAL_PRESENTATIONS117: 'true' } as const;

function send(user: TestClient, operation: Operation, device: DeviceContext = deviceOf(user), now = asOf, overrides: Partial<Env> = {}) {
  const budget = new QueryBudget();
  return push({ ...env, ...overrides, DB: countingDb(env.DB, budget) } as Env, device, [operation], budget, now);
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

describe('seguimiento en el Worker (#560)', () => {
  it('un pedido nuevo con track117 encendido sale con código y su instante', async () => {
    const user = await newClient();
    const { oid, create } = await ownOrder(user, { track117: '{"on":true}' });
    const { results } = await send(user, create);
    expect(results[0]?.status).toBe('applied');
    const fields = await stored(oid);
    expect(String(fields.trackCode117)).toMatch(CODE);
    expect(fields.trackSince117).toBe(new Date(asOf).toISOString());
    expect(results[0]?.record?.fields.trackCode117).toBe(fields.trackCode117);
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

  it('un pedido nuevo con anticipo y foto no permitida se crea sin foto', async () => {
    const user = await newClient();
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
  });

  it('durante la pausa rechaza trackNew117 y los cambios de track117 sin tocar el código', async () => {
    const user = await newClient();
    const { oid, create } = await ownOrder(user);
    await send(user, create);
    const on = await send(user, op(user, 'order', oid, 'update', { track117: '{"on":true}' }, { baseRevision: 1 }));
    expect(on.results[0]?.status).toBe('applied');
    const before = await stored(oid);

    const setting = await send(user, await settingOp(user, { trackNew117: true }), deviceOf(user), asOf, HOLD);
    expect(setting.results[0]).toMatchObject({ status: 'invalid', reason: PRESENTATIONS_HOLD_REASON });
    const off = await send(user, op(user, 'order', oid, 'update', { track117: '{"on":false}' }, { baseRevision: 2 }), deviceOf(user), asOf, HOLD);
    expect(off.results[0]).toMatchObject({ status: 'invalid', reason: PRESENTATIONS_HOLD_REASON });

    const after = await stored(oid);
    expect(after.track117).toBe(before.track117);
    expect(after.trackCode117).toBe(before.trackCode117);
    const ordinary = await send(user, op(user, 'order', oid, 'update', { notes: 'Pausa' }, { baseRevision: 2 }), deviceOf(user), asOf, HOLD);
    expect(ordinary.results[0]?.status).toBe('applied');
    expect((await stored(oid)).trackCode117).toBe(before.trackCode117);
  });

  it('durante la pausa el permiso se revisa antes que la pausa', async () => {
    const user = await newClient();
    const { oid, create } = await ownOrder(user);
    await send(user, create);
    const catalogOnly: DeviceContext = { ...deviceOf(user), role: 'colaboradora', permissions: ['catalogo'] };
    const order = await send(user, op(user, 'order', oid, 'update', { track117: '{"on":true}' }, { baseRevision: 1 }), catalogOnly, asOf, HOLD);
    expect(order.results[0]).toMatchObject({ status: 'invalid', reason: 'sin_permiso' });
    const ordersOnly: DeviceContext = { ...deviceOf(user), role: 'colaboradora', permissions: ['pedidos'] };
    const setting = await send(user, op(user, 'setting', SETTING_ID, 'update', { trackNew117: true }), ordersOnly, asOf, HOLD);
    expect(setting.results[0]).toMatchObject({ status: 'invalid', reason: 'sin_permiso' });
  });

  it('durante la pausa el alta normal con seguimiento automático descarta solo la metadata track', async () => {
    const user = await newClient();
    await send(user, await settingOp(user, { trackNew117: true }));
    const { oid, create } = await ownOrder(user, { track117: '{"on":true}' });
    const result = await send(user, create, deviceOf(user), asOf, HOLD);
    expect(result.results[0]?.status).toBe('applied');
    const fields = await stored(oid);
    expect(fields.folio).toBeTruthy();
    expect(fields.track117).toBeUndefined();
    expect(fields.trackCode117).toBeUndefined();
    expect(fields.trackSince117).toBeUndefined();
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

  it('alta sin pausa toma el ajuste D1 canónico y respeta la opción explícita sin tumbar el pedido', async () => {
    const user = await newClient();
    await send(user, await settingOp(user, { trackNew117: true }));

    const auto = await ownOrder(user);
    const autoResult = await send(user, auto.create);
    expect(autoResult.results[0]?.status).toBe('applied');
    const autoFields = await stored(auto.oid);
    expect(autoFields.track117).toBe('{"on":true}');
    expect(String(autoFields.trackCode117)).toMatch(CODE);

    const explicitOff = await ownOrder(user, { track117: '{"on":false}' });
    const explicitResult = await send(user, explicitOff.create);
    expect(explicitResult.results[0]?.status).toBe('applied');
    const explicitFields = await stored(explicitOff.oid);
    expect(explicitFields.track117).toBe('{"on":false}');
    expect(explicitFields.trackCode117).toBeUndefined();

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
