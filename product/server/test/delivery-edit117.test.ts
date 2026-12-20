import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { readDeliveryRules } from '../../shared/src/domain/delivery';
import { prepareDeliveryEdit117 } from '../../shared/src/domain/delivery-edit117';
import { validateRecord } from '../../shared/src/domain/dictionary';
import { SEED_SETTINGS } from '../../shared/src/domain/seed';
import { PROTOCOL_VERSION, type Fields, type Operation } from '../../shared/src/protocol/types';
import { QueryBudget } from '../src/db-budget';
import worker from '../src/index';
import { push } from '../src/sync';
import {
  BASE_URL, acceptedQuote, allow, confirmOrderFields, deviceOf, newClient, orderFields, paymentFields, serverRecord,
} from './helpers';

const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;
const rules = readDeliveryRules(SEED_SETTINGS);
/** Fixture for positive cases: own enumerable release flag as the Worker expects it. */
const dbProxy = new Proxy(env.DB, {
  get(target, property) {
    const value = Reflect.get(target, property, target) as unknown;
    return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
  },
});
const enabledEnv = {
  ...env,
  ORDER_EXTENSIONS117_ENABLED: 'true',
  DB: dbProxy,
} as typeof env;

function futureWeekday(weekday: number, daysAhead = 14): string {
  const date = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  while (date.getUTCDay() !== weekday) date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

async function settingFields(): Promise<Fields> {
  const row = await env.DB.prepare("SELECT fields FROM records WHERE entity = 'setting' AND id = 'global'")
    .first<{ fields: string }>();
  return JSON.parse(row?.fields ?? JSON.stringify(SEED_SETTINGS)) as Fields;
}

/** Simulates a concurrent D1 write between the plan read and the write batch (only once, right before batch). */
function withBatchChange(change: () => Promise<void>, baseEnv: typeof env = enabledEnv): typeof env {
  let pending = true;
  const originalBatch = baseEnv.DB.batch.bind(baseEnv.DB);
  const DB = new Proxy(baseEnv.DB, {
    get(target, property) {
      if (property === 'batch') {
        return async (statements: D1PreparedStatement[]) => {
          if (pending) {
            pending = false;
            await change();
          }
          return originalBatch(statements);
        };
      }
      const value = Reflect.get(target, property, target) as unknown;
      return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
    },
  });
  return { ...baseEnv, DB } as typeof env;
}

describe('Worker · Editar entrega vigente v1.17', () => {
  it('aplica una corrección En ruta → Recoge con revisión exacta, trazas y sin tocar importes, receta ni pagos', async () => {
    const a = await newClient();
    const quote = id('quo');
    const order = id('ord');
    const payment = id('pay');
    const accepted = await acceptedQuote(a, quote, 100000);
    await a.engine.createOrder(order, orderFields(a, quote, accepted, {
      shippingCents: 5000,
      totalCents: 105000,
      deliveryDate: '2026-12-24',
      modality: 'envio',
      address: 'Calle ficticia 1',
      addressRefs: 'Portón azul',
      recipientName: 'Lía ficticia',
      shiftId: 't1',
      cardMessage: 'Feliz día',
      state: 'pendiente_anticipo',
      stateHistory: '[]',
    }));
    expect((await a.engine.sync()).state).toBe('synced');
    await a.engine.update('order', order, confirmOrderFields(a));
    expect((await a.engine.sync()).state).toBe('synced');
    const step = async (from: string, to: string) => {
      const current = await a.store.getRecord('order', order);
      const history = JSON.parse(String(current?.fields.stateHistory ?? '[]')) as unknown[];
      history.push({ from, to, at: new Date().toISOString(), by: a.link.uid });
      await a.engine.update('order', order, { state: to, stateHistory: JSON.stringify(history) });
      expect((await a.engine.sync()).state).toBe('synced');
    };
    await step('confirmado', 'en_produccion');
    await step('en_produccion', 'listo');
    await step('listo', 'en_camino');
    await a.engine.appendPayment(payment, paymentFields(a, order, 30000));
    expect((await a.engine.sync()).state).toBe('synced');
    const paymentBefore = await serverRecord('payment', payment);
    const before = await serverRecord('order', order);
    expect(before?.revision).toBeGreaterThan(0);

    const now = new Date().toISOString();
    const plan = prepareDeliveryEdit117(JSON.parse(String(before?.fields)) as Fields, {
      day: '2027-01-15', ship: false, pickup: '12:30', card: 'Nueva tarjeta',
    }, { at: now, by: a.link.uid, rules, leadHours: 0 });
    const operation = (fields: Fields, baseRevision?: number, prevOpId: string | null = null): Operation => ({
      opId: crypto.randomUUID(), deviceId: a.link.deviceId, entity: 'order', entityId: order,
      kind: 'update', fields, ...(baseRevision === undefined ? {} : { baseRevision }),
      prevOpId, protocolVersion: PROTOCOL_VERSION,
    });

    const missingRevision = (await push(enabledEnv, deviceOf(a), [operation(plan.patch)], new QueryBudget(), Date.parse(now))).results[0];
    expect(missingRevision).toMatchObject({ status: 'invalid', reason: 'missing_revision' });

    const applied = (await push(enabledEnv, deviceOf(a), [operation(plan.patch, before?.revision)], new QueryBudget(), Date.parse(now))).results[0];
    expect(applied).toMatchObject({ status: 'applied' });
    const after = await serverRecord('order', order);
    const stored = JSON.parse(String(after?.fields)) as Fields;
    expect(stored).toMatchObject({
      state: 'listo', modality: 'recoleccion', deliveryTime: '12:30',
      address: null, addressRefs: null, shiftId: null, recipientName: null,
      shippingCents: 5000, totalCents: 105000, itemsCents: 100000,
    });
    expect(stored.lines).toBe(before ? JSON.parse(String(before.fields)).lines : undefined);
    expect(JSON.parse(String(stored.stateHistory)).at(-1)).toMatchObject({
      from: 'en_camino', to: 'listo', reason: 'Cambio a recolección · Listo para recoger',
    });
    expect(JSON.parse(String(stored.ruleOverrides)).at(-1)).toMatchObject({ rule: 'entrega' });
    expect(await serverRecord('payment', payment)).toEqual(paymentBefore);

    const stale = (await push(enabledEnv, deviceOf(a), [operation(plan.patch, before?.revision)], new QueryBudget(), Date.parse(now))).results[0];
    expect(stale).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
  });

  it('rechaza cambios de cargo/importe, pedidos terminales y falta de permiso', async () => {
    const a = await newClient();
    const quote = id('quo');
    const order = id('ord');
    const accepted = await acceptedQuote(a, quote, 100000);
    await a.engine.createOrder(order, orderFields(a, quote, accepted, {
      shippingCents: 5000, totalCents: 105000, deliveryDate: '2026-12-24', modality: 'envio',
      address: 'Calle ficticia 1', recipientName: 'Lía ficticia', shiftId: 't1',
      state: 'pendiente_anticipo', stateHistory: '[]',
    }));
    expect((await a.engine.sync()).state).toBe('synced');
    const before = await serverRecord('order', order);
    const now = new Date().toISOString();
    const fields = JSON.parse(String(before?.fields)) as Fields;
    const plan = prepareDeliveryEdit117(fields, {
      day: '2026-12-27', ship: true, shift: 'Turno 1', dest: 'Otra ficticia', addr: 'Calle ficticia 2',
      zone: 'Centro', reason: 'Cambio de domicilio ficticio',
    }, { at: now, by: a.link.uid, rules: { ...rules, zones: [{ id: 'z1', name: 'Centro', suggestedCents: 5000 }] }, leadHours: 0 });
    const op = (fieldsPatch: Fields, baseRevision: number | undefined, deviceId = a.link.deviceId): Operation => ({
      opId: crypto.randomUUID(), deviceId, entity: 'order', entityId: order,
      kind: 'update', fields: fieldsPatch, ...(baseRevision === undefined ? {} : { baseRevision }),
      prevOpId: null, protocolVersion: PROTOCOL_VERSION,
    });

    const feeChanged = (await push(enabledEnv, deviceOf(a), [op({
      ...plan.patch, shippingCents: 6000, totalCents: 106000,
    }, before?.revision)], new QueryBudget(), Date.parse(now))).results[0];
    expect(feeChanged).toMatchObject({ status: 'invalid', reason: 'immutable_field:shippingCents' });
    expect(await serverRecord('order', order)).toEqual(before);

    // The same operation without permission is rejected before touching the record.
    const uid = `uid-${crypto.randomUUID()}`;
    await allow(uid);
    await env.DB.prepare(
      "INSERT INTO accounts (uid, role, status, permissions) VALUES (?, 'colaboradora', 'activa', '[\"catalogo\"]')",
    ).bind(uid).run();
    const helper = await newClient(uid);
    const helperDevice = {
      id: helper.link.deviceId, code: helper.link.deviceCode, uid,
      role: 'colaboradora' as const, permissions: ['catalogo' as const],
    };
    const noPermission = (await push(enabledEnv, helperDevice, [op(plan.patch, before?.revision, helper.link.deviceId)],
      new QueryBudget(), Date.parse(now))).results[0];
    expect(noPermission).toMatchObject({ status: 'invalid', reason: 'sin_permiso' });
    expect(await serverRecord('order', order)).toEqual(before);

    // Terminal state: cancelled order cannot receive a delivery edit.
    const at = new Date().toISOString();
    const current = await a.store.getRecord('order', order);
    const start = await serverRecord('order', order);
    const currentFields = JSON.parse(String(start?.fields)) as Fields;
    const history = JSON.parse(String(currentFields.stateHistory)) as unknown[];
    history.push({ from: currentFields.state, to: 'cancelado', at, by: a.link.uid });
    const cancelledPatch: Fields = {
      state: 'cancelado', stateHistory: JSON.stringify(history), cancelledAt: at, cancelOutcome: 'ninguno',
      cancelNote: 'Cancelación ficticia',
    };
    expect((await push(enabledEnv, deviceOf(a), [op(cancelledPatch, start?.revision)], new QueryBudget(), Date.parse(at))).results[0])
      .toMatchObject({ status: 'applied' });
    const cancelled = await serverRecord('order', order);
    await a.engine.sync();
    const terminal = (await push(enabledEnv, deviceOf(a), [op(plan.patch, cancelled?.revision)], new QueryBudget(), Date.parse(at))).results[0];
    expect(terminal).toMatchObject({ status: 'invalid', reason: 'order_not_active' });
    expect(await serverRecord('order', order)).toEqual(cancelled);
    expect(current).not.toBeNull();
  });

  it('al guardar lee setting/global vigente, exige motivo y traza exacta aunque el pedido no cambie de revisión', async () => {
    const a = await newClient();
    const quote = id('quo');
    const order = id('ord');
    const accepted = await acceptedQuote(a, quote, 100000);
    const day = futureWeekday(2);
    await a.engine.createOrder(order, orderFields(a, quote, accepted, {
      shippingCents: 5000, totalCents: 105000, deliveryDate: day, modality: 'envio',
      address: 'Calle ficticia 1', recipientName: 'Lía ficticia', shiftId: 't1',
      deliveryTime: null, state: 'pendiente_anticipo', stateHistory: '[]',
    }));
    expect((await a.engine.sync()).state).toBe('synced');
    const before = await serverRecord('order', order);
    const originalSetting = await settingFields();
    const oldRules = readDeliveryRules(originalSetting);
    const now = new Date().toISOString();
    const basePlan = prepareDeliveryEdit117(JSON.parse(String(before?.fields)) as Fields, {
      day, ship: true, shift: 'Turno 1', zone: 'Centro', addr: 'Calle ficticia 2', dest: 'Otra ficticia',
      driver: 'Ana Ficticia', job: 'Cumpleaños ficticio', surprise: true, card: 'Tarjeta ficticia',
    }, { at: now, by: a.link.uid, rules: oldRules, leadHours: Number(originalSetting.leadTimeHours ?? 48) });
    const changedSetting: Fields = {
      ...originalSetting,
      zones: JSON.stringify([{ id: 'z1', name: 'Centro', suggestedCents: 5000 }]),
      noDeliveryDates: JSON.stringify([day]),
    };
    await env.DB.prepare("UPDATE records SET fields = ?, revision = revision + 1 WHERE entity = 'setting' AND id = 'global'")
      .bind(JSON.stringify(changedSetting)).run();
    try {
      const operation = (fields: Fields, baseRevision: number): Operation => ({
        opId: crypto.randomUUID(), deviceId: a.link.deviceId, entity: 'order', entityId: order,
        kind: 'update', fields, baseRevision, prevOpId: null, protocolVersion: PROTOCOL_VERSION,
      });
      const rejected = (await push(enabledEnv, deviceOf(a), [operation(basePlan.patch, before!.revision)],
        new QueryBudget(), Date.parse(now))).results[0];
      expect(rejected).toMatchObject({ status: 'invalid', reason: 'delivery_reason_required' });
      expect(await serverRecord('order', order)).toEqual(before);

      const freshRules = readDeliveryRules(changedSetting);
      const freshPlan = prepareDeliveryEdit117(JSON.parse(String(before?.fields)) as Fields, {
        day, ship: true, shift: 'Turno 1', zone: 'Centro', addr: 'Calle ficticia 2', dest: 'Otra ficticia',
        driver: 'Ana Ficticia', job: 'Cumpleaños ficticio', surprise: true, card: 'Tarjeta ficticia',
        reason: 'Acuerdo ficticio con clienta',
      }, { at: now, by: a.link.uid, rules: freshRules, leadHours: Number(changedSetting.leadTimeHours ?? 48) });
      const entries = JSON.parse(String(freshPlan.next.ruleOverrides)) as Fields[];
      const badTrace = entries.map((entry, index) => index === entries.length - 1
        ? { ...entry, reason: 'Cambió la entrega a día equivocado' } : entry);
      const tampered = (await push(enabledEnv, deviceOf(a), [operation({
        ...freshPlan.patch, ruleOverrides: JSON.stringify(badTrace),
      }, before!.revision)], new QueryBudget(), Date.parse(now))).results[0];
      expect(tampered).toMatchObject({ status: 'invalid', reason: 'bad_fields:ruleOverrides:entrega' });
      expect(await serverRecord('order', order)).toEqual(before);

      const applied = (await push(enabledEnv, deviceOf(a), [operation(freshPlan.patch, before!.revision)],
        new QueryBudget(), Date.parse(now))).results[0];
      expect(applied).toMatchObject({ status: 'applied' });
      const stored = JSON.parse(String((await serverRecord('order', order))?.fields)) as Fields;
      expect(stored).toMatchObject({
        deliveryDate: day, modality: 'envio', shiftId: 't1', zoneId: 'z1',
        deliveryJob117: 'Cumpleaños ficticio', deliveryDriver117: 'Ana Ficticia', deliverySurprise117: true,
        deliveryShift117: 'Turno 1', deliveryZone117: 'Centro',
        deliveryReason117: 'Acuerdo ficticio con clienta',
      });
      expect(stored.booking117).toBeUndefined();
      expect(JSON.parse(String(stored.ruleOverrides)).slice(-2)).toMatchObject([
        { rule: 'entrega', reason: 'Excepción · Acuerdo ficticio con clienta', by: a.link.uid, at: now },
        { rule: 'entrega', reason: `Cambió la entrega a ${day} · Turno 1`, by: a.link.uid, at: now },
      ]);
    } finally {
      await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'setting' AND id = 'global'")
        .bind(JSON.stringify(originalSetting)).run();
    }
  });

  it('preserva job, repartidor y sorpresa al editar un pedido legacy sin booking117', async () => {
    const a = await newClient();
    const quote = id('quo');
    const order = id('ord');
    const accepted = await acceptedQuote(a, quote, 100000);
    const day = futureWeekday(2);
    await a.engine.createOrder(order, orderFields(a, quote, accepted, {
      shippingCents: 5000, totalCents: 105000, deliveryDate: day, modality: 'envio',
      address: 'Calle ficticia 1', recipientName: 'Lía ficticia', shiftId: 't1',
      deliveryTime: null, state: 'pendiente_anticipo', stateHistory: '[]',
    }));
    expect((await a.engine.sync()).state).toBe('synced');
    const currentSetting = await settingFields();
    const currentRules = readDeliveryRules(currentSetting);
    const now = new Date().toISOString();
    const before = await serverRecord('order', order);
    const plan = prepareDeliveryEdit117(JSON.parse(String(before?.fields)) as Fields, {
      day, ship: true, shift: 'Turno 1', zone: 'Centro', addr: 'Calle ficticia 2', dest: 'Otra ficticia',
      driver: 'Ana Ficticia', job: 'Cumpleaños ficticio', surprise: true, card: 'Tarjeta ficticia',
    }, { at: now, by: a.link.uid, rules: currentRules, leadHours: Number(currentSetting.leadTimeHours ?? 48) });
    const operation = (fields: Fields, baseRevision: number): Operation => ({
      opId: crypto.randomUUID(), deviceId: a.link.deviceId, entity: 'order', entityId: order,
      kind: 'update', fields, baseRevision, prevOpId: null, protocolVersion: PROTOCOL_VERSION,
    });
    expect((await push(enabledEnv, deviceOf(a), [operation(plan.patch, before!.revision)], new QueryBudget(), Date.parse(now))).results[0])
      .toMatchObject({ status: 'applied' });
    const saved = await serverRecord('order', order);
    const stored = JSON.parse(String(saved?.fields)) as Fields;
    expect(stored.booking117).toBeUndefined();
    expect(stored).toMatchObject({
      deliveryJob117: 'Cumpleaños ficticio', deliveryDriver117: 'Ana Ficticia', deliverySurprise117: true,
    });
    const second = prepareDeliveryEdit117(stored, {
      day, ship: true, card: 'Otra tarjeta ficticia',
    }, { at: now, by: a.link.uid, rules: currentRules, leadHours: Number(currentSetting.leadTimeHours ?? 48) });
    expect((await push(enabledEnv, deviceOf(a), [operation(second.patch, saved!.revision)], new QueryBudget(), Date.parse(now))).results[0])
      .toMatchObject({ status: 'applied' });
    const after = JSON.parse(String((await serverRecord('order', order))?.fields)) as Fields;
    expect(after.booking117).toBeUndefined();
    expect(after).toMatchObject({
      deliveryJob117: 'Cumpleaños ficticio', deliveryDriver117: 'Ana Ficticia', deliverySurprise117: true,
      cardMessage: 'Otra tarjeta ficticia',
    });
  });

  it('convierte a envío un pickup devuelto a listo sin reescribir su historial y valida solo el tramo nuevo', async () => {
    const a = await newClient();
    const quote = id('quo');
    const order = id('ord');
    const accepted = await acceptedQuote(a, quote, 100000);
    await a.engine.createOrder(order, orderFields(a, quote, accepted, {
      modality: 'recoleccion', deliveryDate: futureWeekday(2), deliveryTime: '12:00',
      shiftId: null, zoneId: null, shippingCents: 0, totalCents: 100000,
      state: 'pendiente_anticipo', stateHistory: '[]',
    }));
    expect((await a.engine.sync()).state).toBe('synced');
    await a.engine.update('order', order, confirmOrderFields(a));
    expect((await a.engine.sync()).state).toBe('synced');
    const step = async (from: string, to: string, extra: Fields = {}) => {
      const current = await a.store.getRecord('order', order);
      const history = JSON.parse(String(current?.fields.stateHistory ?? '[]')) as unknown[];
      history.push({ from, to, at: new Date().toISOString(), by: a.link.uid, ...(to === 'listo' && from === 'entregado' ? { reason: 'Devuelto a listo' } : {}) });
      await a.engine.update('order', order, { state: to, stateHistory: JSON.stringify(history), ...extra });
      expect((await a.engine.sync()).state).toBe('synced');
    };
    await step('confirmado', 'en_produccion');
    await step('en_produccion', 'listo');
    const deliveredAt = new Date().toISOString();
    const event = {
      deliveredAt, deliveryCapturedAt: deliveredAt, deliveryCapturedBy: a.link.uid,
      receiverName: null, receiverRelation: null,
    };
    await step('listo', 'entregado', {
      ...event, deliveryHistory: JSON.stringify([event]),
    });
    await step('entregado', 'listo');
    const before = await serverRecord('order', order);
    const beforeFields = JSON.parse(String(before?.fields)) as Fields;
    expect(beforeFields).toMatchObject({ modality: 'recoleccion', state: 'listo' });
    const currentSetting = await settingFields();
    const currentRules = readDeliveryRules(currentSetting);
    const day = futureWeekday(2);
    const now = new Date().toISOString();
    const plan = prepareDeliveryEdit117(beforeFields, {
      day, ship: true, shift: 'Turno 1', zone: 'Centro', addr: 'Calle ficticia 2', dest: 'Otra ficticia',
    }, { at: now, by: a.link.uid, rules: currentRules, leadHours: Number(currentSetting.leadTimeHours ?? 48) });
    expect(plan.state).toBe('listo');
    expect(plan.next.stateHistory).toBe(beforeFields.stateHistory);
    expect(validateRecord('order', plan.next)).toBeNull();
    const operation = (fields: Fields, baseRevision: number): Operation => ({
      opId: crypto.randomUUID(), deviceId: a.link.deviceId, entity: 'order', entityId: order,
      kind: 'update', fields, baseRevision, prevOpId: null, protocolVersion: PROTOCOL_VERSION,
    });
    expect((await push(enabledEnv, deviceOf(a), [operation(plan.patch, before!.revision)], new QueryBudget(), Date.parse(now))).results[0])
      .toMatchObject({ status: 'applied' });
    const converted = await serverRecord('order', order);
    const convertedFields = JSON.parse(String(converted?.fields)) as Fields;
    expect(convertedFields).toMatchObject({ modality: 'envio', state: 'listo', deliveryDate: day });
    expect(convertedFields.stateHistory).toBe(beforeFields.stateHistory);

    // The new leg must still follow the new modality: listo -> entregado is invalid for envío.
    const history = JSON.parse(String(convertedFields.stateHistory)) as unknown[];
    history.push({ from: 'listo', to: 'entregado', at: now, by: a.link.uid });
    const badEvent = {
      ...event, receiverName: 'Lía ficticia', receiverRelation: 'Clienta ficticia',
    };
    const badLeg = (await push(enabledEnv, deviceOf(a), [operation({
      state: 'entregado', stateHistory: JSON.stringify(history),
      receiverName: badEvent.receiverName, receiverRelation: badEvent.receiverRelation,
      deliveryHistory: JSON.stringify([badEvent]),
    }, converted!.revision)], new QueryBudget(), Date.parse(now))).results[0];
    expect(badLeg).toMatchObject({ status: 'invalid', reason: 'bad_fields:stateHistory:transicion' });
    expect(await serverRecord('order', order)).toEqual(converted);
  });

  it('#622: si cambia setting/global entre la lectura de reglas y el lote, revalida con la lectura nueva sin escribir ni recotizar', async () => {
    const a = await newClient();
    const quote = id('quo');
    const order = id('ord');
    const accepted = await acceptedQuote(a, quote, 100000);
    const day = futureWeekday(2);
    await a.engine.createOrder(order, orderFields(a, quote, accepted, {
      shippingCents: 5000, totalCents: 105000, deliveryDate: day, modality: 'envio',
      address: 'Calle ficticia 1', recipientName: 'Lía ficticia', shiftId: 't1',
      deliveryTime: null, state: 'pendiente_anticipo', stateHistory: '[]',
    }));
    expect((await a.engine.sync()).state).toBe('synced');
    const before = await serverRecord('order', order);
    const originalRow = await env.DB.prepare(
      "SELECT fields, revision FROM records WHERE entity = 'setting' AND id = 'global'",
    ).first<{ fields: string; revision: number }>();
    expect(originalRow).not.toBeNull();
    const originalSetting = JSON.parse(String(originalRow?.fields)) as Fields;
    const oldRules = readDeliveryRules(originalSetting);
    const now = new Date().toISOString();
    const plan = prepareDeliveryEdit117(JSON.parse(String(before?.fields)) as Fields, {
      day, ship: true, shift: 'Turno 1', zone: 'Centro', addr: 'Calle ficticia 2', dest: 'Otra ficticia',
      driver: 'Ana Ficticia', job: 'Cumpleaños ficticio', surprise: true, card: 'Tarjeta ficticia',
    }, { at: now, by: a.link.uid, rules: oldRules, leadHours: Number(originalSetting.leadTimeHours ?? 48) });
    const operation: Operation = {
      opId: crypto.randomUUID(), deviceId: a.link.deviceId, entity: 'order', entityId: order,
      kind: 'update', fields: plan.patch, baseRevision: before!.revision, prevOpId: null, protocolVersion: PROTOCOL_VERSION,
    };
    const changedSetting: Fields = {
      ...originalSetting,
      noDeliveryDates: JSON.stringify([day]),
      zones: JSON.stringify([{ id: 'z1', name: 'Centro', suggestedCents: 5000 }]),
    };
    try {
      const wrapped = withBatchChange(async () => {
        await env.DB.prepare("UPDATE records SET fields = ?, revision = revision + 1 WHERE entity = 'setting' AND id = 'global'")
          .bind(JSON.stringify(changedSetting)).run();
      });
      const rejected = (await push(wrapped, deviceOf(a), [operation], new QueryBudget(), Date.parse(now))).results[0];
      expect(rejected).toMatchObject({ status: 'invalid', reason: 'delivery_reason_required' });
      expect(await serverRecord('order', order)).toEqual(before);
      const applied = await env.DB.prepare('SELECT COUNT(*) AS n FROM applied_ops WHERE op_id = ?')
        .bind(operation.opId).first<{ n: number }>();
      expect(applied?.n).toBe(0);
    } finally {
      await env.DB.prepare("UPDATE records SET fields = ?, revision = ? WHERE entity = 'setting' AND id = 'global'")
        .bind(String(originalRow?.fields), originalRow?.revision).run();
    }
  });

  it('#622: si retiran el permiso de la sesión entre la lectura y el lote, rechaza sin escribir el pedido', async () => {
    const a = await newClient();
    const quote = id('quo');
    const order = id('ord');
    const accepted = await acceptedQuote(a, quote, 100000);
    const day = futureWeekday(2);
    await a.engine.createOrder(order, orderFields(a, quote, accepted, {
      shippingCents: 5000, totalCents: 105000, deliveryDate: day, modality: 'envio',
      address: 'Calle ficticia 1', recipientName: 'Lía ficticia', shiftId: 't1',
      deliveryTime: null, state: 'pendiente_anticipo', stateHistory: '[]',
    }));
    expect((await a.engine.sync()).state).toBe('synced');
    const uid = `uid-${crypto.randomUUID()}`;
    await allow(uid);
    await env.DB.prepare(
      "INSERT INTO accounts (uid, role, status, permissions) VALUES (?, 'colaboradora', 'activa', '[\"pedidos\"]')",
    ).bind(uid).run();
    const helper = await newClient(uid);
    const helperDevice = {
      id: helper.link.deviceId, code: helper.link.deviceCode, uid,
      role: 'colaboradora' as const, permissions: ['pedidos' as const],
    };
    const before = await serverRecord('order', order);
    const currentSetting = await settingFields();
    const currentRules = readDeliveryRules(currentSetting);
    const now = new Date().toISOString();
    const plan = prepareDeliveryEdit117(JSON.parse(String(before?.fields)) as Fields, {
      day, ship: true, shift: 'Turno 1', zone: 'Centro', addr: 'Calle ficticia 2', dest: 'Otra ficticia',
    }, { at: now, by: helper.link.uid, rules: currentRules, leadHours: Number(currentSetting.leadTimeHours ?? 48) });
    const operation: Operation = {
      opId: crypto.randomUUID(), deviceId: helper.link.deviceId, entity: 'order', entityId: order,
      kind: 'update', fields: plan.patch, baseRevision: before!.revision, prevOpId: null, protocolVersion: PROTOCOL_VERSION,
    };
    try {
      const wrapped = withBatchChange(async () => {
        await env.DB.prepare("UPDATE accounts SET permissions = '[\"catalogo\"]' WHERE uid = ?").bind(uid).run();
      });
      const rejected = (await push(wrapped, helperDevice, [operation], new QueryBudget(), Date.parse(now))).results[0];
      expect(rejected).toMatchObject({ status: 'invalid', reason: 'sin_permiso' });
      expect(await serverRecord('order', order)).toEqual(before);
      const applied = await env.DB.prepare('SELECT COUNT(*) AS n FROM applied_ops WHERE op_id = ?')
        .bind(operation.opId).first<{ n: number }>();
      expect(applied?.n).toBe(0);
    } finally {
      await env.DB.prepare("UPDATE accounts SET permissions = '[\"pedidos\"]' WHERE uid = ?").bind(uid).run();
    }
  });

  it('#622 epoch: si la época cambia entre la validación del push HTTP y el lote, responde epoch_changed sin filas ni recibos', async () => {
    const a = await newClient();
    const quote = id('quo');
    const order = id('ord');
    const accepted = await acceptedQuote(a, quote, 100000);
    const day = futureWeekday(2);
    await a.engine.createOrder(order, orderFields(a, quote, accepted, {
      shippingCents: 5000, totalCents: 105000, deliveryDate: day, modality: 'envio',
      address: 'Calle ficticia 1', recipientName: 'Lía ficticia', shiftId: 't1',
      deliveryTime: null, state: 'pendiente_anticipo', stateHistory: '[]',
    }));
    expect((await a.engine.sync()).state).toBe('synced');
    const before = await serverRecord('order', order);
    const currentSetting = await settingFields();
    const currentRules = readDeliveryRules(currentSetting);
    const now = new Date().toISOString();
    const plan = prepareDeliveryEdit117(JSON.parse(String(before?.fields)) as Fields, {
      day, ship: true, shift: 'Turno 1', zone: 'Centro', addr: 'Calle ficticia 2', dest: 'Otra ficticia',
      driver: 'Ana Ficticia', job: 'Cumpleaños ficticio', surprise: true, card: 'Tarjeta ficticia',
    }, { at: now, by: a.link.uid, rules: currentRules, leadHours: Number(currentSetting.leadTimeHours ?? 48) });
    const operation: Operation = {
      opId: crypto.randomUUID(), deviceId: a.link.deviceId, entity: 'order', entityId: order,
      kind: 'update', fields: plan.patch, baseRevision: before!.revision, prevOpId: null, protocolVersion: PROTOCOL_VERSION,
    };
    const readMeta = () => env.DB.prepare(
      "SELECT key, value FROM meta WHERE key IN (?, ?)",
    ).bind('epoch', 'restored_at_seq').all<{ key: string; value: string }>();
    const metaBefore = await readMeta();
    const originalEpoch = metaBefore.results.find((row) => row.key === 'epoch')?.value ?? '';
    const newEpoch = `${originalEpoch || 'epoch'}-restaurada-${crypto.randomUUID()}`;
    const newRestoredAtSeq = 622;
    const writeMeta = async (epoch: string, restoredAtSeq: number) => {
      await env.DB.prepare(
        "INSERT INTO meta (key, value) VALUES ('epoch', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      ).bind(epoch).run();
      await env.DB.prepare(
        "INSERT INTO meta (key, value) VALUES ('restored_at_seq', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      ).bind(String(restoredAtSeq)).run();
    };
    const restoreMeta = async () => {
      for (const key of ['epoch', 'restored_at_seq'] as const) {
        const row = metaBefore.results.find((entry) => entry.key === key);
        if (row) await env.DB.prepare('UPDATE meta SET value = ? WHERE key = ?').bind(row.value, key).run();
        else await env.DB.prepare('DELETE FROM meta WHERE key = ?').bind(key).run();
      }
    };
    const snapshot = () => env.DB.prepare(
      `SELECT (SELECT COUNT(*) FROM records) AS rows,
              (SELECT COUNT(*) FROM change_log) AS log,
              (SELECT COUNT(*) FROM applied_ops) AS receipts,
              (SELECT revision FROM records WHERE entity = 'order' AND id = ?) AS revision`,
    ).bind(order).first<{ rows: number; log: number; receipts: number; revision: number | null }>();
    const initialSnapshot = await snapshot();
    const requestWith = (epoch: string) => new Request(`${BASE_URL}/api/v1/push`, {
      method: 'POST',
      headers: {
        authorization: `Device ${a.link.credential}`,
        'content-type': 'application/json',
        'x-protocol-version': String(PROTOCOL_VERSION),
      },
      body: JSON.stringify({ protocolVersion: PROTOCOL_VERSION, epoch, ops: [operation] }),
    });
    try {
      // The preexisting HTTP epoch guard stays first: a change before it answers 409 without entering the batch.
      const httpEpoch = `${originalEpoch || 'epoch'}-http-${crypto.randomUUID()}`;
      const httpRestoredAtSeq = 621;
      await writeMeta(httpEpoch, httpRestoredAtSeq);
      try {
        const rejectedHttp = await worker.fetch(requestWith(originalEpoch), enabledEnv);
        expect(rejectedHttp.status).toBe(409);
        expect(await rejectedHttp.json()).toEqual({
          error: 'epoch_changed', epoch: httpEpoch, restoredAtSeq: httpRestoredAtSeq,
        });
      } finally {
        await restoreMeta();
      }
      expect(await snapshot()).toEqual(initialSnapshot);
      expect(await env.DB.prepare('SELECT op_id FROM applied_ops WHERE op_id = ?').bind(operation.opId).first()).toBeNull();

      // Deterministic meta change right before the real DB batch: the batch guard aborts and the route reads the new epoch.
      let metaChanges = 0;
      let realBatches = 0;
      let epochAtRealBatch = '';
      const nativeDb = enabledEnv.DB;
      const nativeBatch = nativeDb.batch.bind(nativeDb);
      const racedEnv = {
        ...enabledEnv,
        DB: new Proxy(nativeDb, {
          get(db, dbProperty) {
            if (dbProperty === 'batch') {
              return async (statements: D1PreparedStatement[]) => {
                metaChanges += 1;
                await writeMeta(newEpoch, newRestoredAtSeq);
                const row = await env.DB.prepare("SELECT value FROM meta WHERE key = 'epoch'").first<{ value: string }>();
                epochAtRealBatch = row?.value ?? '';
                realBatches += 1;
                return nativeBatch(statements);
              };
            }
            const value = Reflect.get(db, dbProperty, db) as unknown;
            return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(db) : value;
          },
        }),
      } as typeof env;
      const response = await worker.fetch(requestWith(originalEpoch), racedEnv);
      const body = await response.json() as { error?: string; epoch?: string; restoredAtSeq?: number };
      expect(metaChanges).toBe(1);
      expect(realBatches).toBe(1);
      expect(epochAtRealBatch).toBe(newEpoch);
      expect(response.status).toBe(409);
      expect(body).toEqual({ error: 'epoch_changed', epoch: newEpoch, restoredAtSeq: newRestoredAtSeq });
      expect(await serverRecord('order', order)).toEqual(before);
      expect(await snapshot()).toEqual(initialSnapshot);
      expect(await env.DB.prepare('SELECT op_id FROM applied_ops WHERE op_id = ?').bind(operation.opId).first()).toBeNull();
    } finally {
      await restoreMeta();
    }
  });

  it('#622 release: sin flag rechaza Editar entrega sin escrituras ni ACK; el reintento de una op aplicada sigue siendo idempotente', async () => {
    const a = await newClient();
    const quote = id('quo');
    const order = id('ord');
    const accepted = await acceptedQuote(a, quote, 100000);
    const day = futureWeekday(2);
    await a.engine.createOrder(order, orderFields(a, quote, accepted, {
      shippingCents: 5000, totalCents: 105000, deliveryDate: day, modality: 'envio',
      address: 'Calle ficticia 1', recipientName: 'Lía ficticia', shiftId: 't1',
      deliveryTime: null, state: 'pendiente_anticipo', stateHistory: '[]',
    }));
    expect((await a.engine.sync()).state).toBe('synced');
    const before = await serverRecord('order', order);
    const currentSetting = await settingFields();
    const currentRules = readDeliveryRules(currentSetting);
    const now = new Date().toISOString();
    const plan = prepareDeliveryEdit117(JSON.parse(String(before?.fields)) as Fields, {
      day, ship: true, shift: 'Turno 1', zone: 'Centro', addr: 'Calle ficticia 2', dest: 'Otra ficticia',
      driver: 'Ana Ficticia', job: 'Cumpleaños ficticio', surprise: true, card: 'Tarjeta ficticia',
    }, { at: now, by: a.link.uid, rules: currentRules, leadHours: Number(currentSetting.leadTimeHours ?? 48) });
    const operation: Operation = {
      opId: crypto.randomUUID(), deviceId: a.link.deviceId, entity: 'order', entityId: order,
      kind: 'update', fields: plan.patch, baseRevision: before!.revision, prevOpId: null, protocolVersion: PROTOCOL_VERSION,
    };
    const writes: string[] = [];
    const inspected = {
      ...env,
      DB: new Proxy(env.DB, {
        get(db, dbProperty) {
          if (dbProperty === 'batch') {
            return async (statements: D1PreparedStatement[]) => {
              writes.push('batch');
              return db.batch(statements);
            };
          }
          if (dbProperty === 'prepare') {
            return (query: string) => {
              if (/^\s*(?:INSERT|UPDATE|DELETE)\b/i.test(query)) writes.push(query);
              return db.prepare(query);
            };
          }
          const value = Reflect.get(db, dbProperty, db) as unknown;
          return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(db) : value;
        },
      }),
    } as typeof env;
    const snapshot = async () => env.DB.prepare(
      `SELECT (SELECT COUNT(*) FROM change_log) AS log,
              (SELECT COUNT(*) FROM applied_ops) AS acks,
              (SELECT revision FROM records WHERE entity = 'order' AND id = ?) AS revision`,
    ).bind(order).first<{ log: number; acks: number; revision: number | null }>();

    const initialSnapshot = await snapshot();
    const returned = (await push(inspected, deviceOf(a), [operation], new QueryBudget(), Date.parse(now))).results[0];
    expect(returned).toMatchObject({ status: 'invalid', reason: 'order_extensions_disabled' });
    expect(writes).toEqual([]);
    expect(await serverRecord('order', order)).toEqual(before);
    expect(await snapshot()).toEqual(initialSnapshot);
    expect(await env.DB.prepare('SELECT op_id FROM applied_ops WHERE op_id = ?').bind(operation.opId).first()).toBeNull();

    const applied = (await push(enabledEnv, deviceOf(a), [operation], new QueryBudget(), Date.parse(now))).results[0];
    expect(applied).toMatchObject({ status: 'applied' });
    const saved = await serverRecord('order', order);
    const appliedSnapshot = await snapshot();

    writes.length = 0;
    const replay = (await push(inspected, deviceOf(a), [operation], new QueryBudget(), Date.parse(now))).results[0];
    expect(replay).toMatchObject({ status: 'duplicate', opId: operation.opId, record: { revision: saved?.revision } });
    expect(writes).toEqual([]);
    expect(await serverRecord('order', order)).toEqual(saved);
    expect(await snapshot()).toEqual(appliedSnapshot);
  });
});
