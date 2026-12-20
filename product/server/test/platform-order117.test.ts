import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION, type Fields, type Operation } from '../../shared/src/protocol/types';
import { normalizePlatformReference117 } from '../../shared/src/domain/platform-order117';
import { QueryBudget } from '../src/db-budget';
import worker from '../src/index';
import { push, pull } from '../src/sync';
import { BASE_URL, allow, deviceOf, newClient, paymentFields, serverRecord, type TestClient } from './helpers';

const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;
const uniqueReference = () => `PLAT-${crypto.randomUUID().slice(0, 8)}`;
const NOW_ISO = '2026-11-13T18:00:00Z';
const PUSH_NOW = Date.parse('2026-11-13T19:00:00Z');

const platformLines = [{
  type: 'material',
  materialId: 'mat-plat',
  name: 'Rosa ficticia',
  kind: 'flor',
  recipeUnit: 'tallo',
  measure: 'unidad',
  qty: '3',
  packagePriceCents: 1500,
  unitsPerPackage: 10,
  applyFactor: true,
  seasonApplied: false,
  presentationId: 'pre-plat',
  presentationLabel: 'Ramo ficticio',
  presentationSize: 'Grande',
  colorId: 'col-plat',
  colorLabel: 'Rojo ficticio',
  colorHex: '#cc0000',
}];

function platformFields(client: TestClient, patch: Fields = {}): Fields {
  const reference = typeof patch.originRef === 'string' ? patch.originRef : uniqueReference();
  return {
    createdBy: client.link.uid,
    createdAt: NOW_ISO,
    origin: 'plataforma',
    originRef: reference,
    buyer: 'Compradora Ficticia',
    description: 'Ramo ficticio',
    lines: JSON.stringify(platformLines),
    itemsCents: 50050,
    shippingCents: 0,
    totalCents: 50050,
    modality: 'recoleccion',
    deliveryDate: '2026-11-29',
    deliveryTime: '12:00',
    shiftId: null,
    zoneId: null,
    address: null,
    addressRefs: null,
    recipientName: null,
    recipientPhone: null,
    cardMessage: 'Para ti',
    pickupByOther: false,
    state: 'confirmado',
    stateHistory: '[]',
    ruleOverrides: null,
    folio: `${client.link.deviceCode}-0001`,
    ...patch,
  };
}

function createOrderOp(client: TestClient, orderId: string, fields: Fields, extra: Partial<Operation> = {}): Operation {
  return {
    opId: crypto.randomUUID(),
    deviceId: client.link.deviceId,
    entity: 'order',
    entityId: orderId,
    kind: 'create',
    fields,
    baseRevision: 0,
    prevOpId: null,
    protocolVersion: PROTOCOL_VERSION,
    ...extra,
  };
}

function updateOrderOp(client: TestClient, orderId: string, baseRevision: number, fields: Fields): Operation {
  return {
    opId: crypto.randomUUID(),
    deviceId: client.link.deviceId,
    entity: 'order',
    entityId: orderId,
    kind: 'update',
    fields,
    baseRevision,
    prevOpId: null,
    protocolVersion: PROTOCOL_VERSION,
  };
}

const fieldOf = (raw: string): Fields => JSON.parse(raw) as Fields;

type Database = Parameters<typeof push>[0];

const enabledEnv = new Proxy(env as Database, {
  get(target, prop) {
    if (prop === 'ORDER_EXTENSIONS117_ENABLED') return 'true';
    return Reflect.get(target, prop, target);
  },
});
const disabledEnv = new Proxy(env as Database, {
  get(target, prop) {
    if (prop === 'ORDER_EXTENSIONS117_ENABLED') return undefined;
    return Reflect.get(target, prop, target);
  },
});

async function send(client: TestClient, op: Operation, database: Database = enabledEnv) {
  return (await push(database, deviceOf(client), [op], new QueryBudget(), PUSH_NOW)).results[0];
}

async function insertLegacyOrder(orderId: string, fields: Fields, deviceCode = 'legacy-dev'): Promise<void> {
  const max = await env.DB.prepare('SELECT COALESCE(MAX(seq), 0) AS seq FROM records').first<{ seq: number }>();
  const seq = (max?.seq ?? 0) + 1;
  await env.DB.prepare(
    `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields, received)
     VALUES ('order', ?, 1, NULL, ?, ?, ?, NULL, ?, NULL)`,
  ).bind(orderId, deviceCode, seq, seq, JSON.stringify(fields)).run();
}

function envWithBatchHook(onBatch: () => Promise<void>, enabled = true): Database {
  let fired = false;
  // Own enumerable flag so worker.fetch's spread keeps it; get traps alone are lost when the env is copied.
  const base = { ...(env as Database), ORDER_EXTENSIONS117_ENABLED: enabled ? 'true' : undefined };
  return new Proxy(base, {
    get(target, prop) {
      if (prop === 'ORDER_EXTENSIONS117_ENABLED') return enabled ? 'true' : undefined;
      if (prop === 'DB') {
        return new Proxy(target.DB, {
          get(db, method) {
            if (method === 'batch') {
              return async (statements: D1PreparedStatement[]) => {
                if (!fired) {
                  fired = true;
                  await onBatch();
                }
                return db.batch(statements);
              };
            }
            const value = Reflect.get(db, method, db) as unknown;
            return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(db) : value;
          },
        });
      }
      return Reflect.get(target, prop, target);
    },
  });
}

/** Simulates a restore after the HTTP epoch guard and before preparePlatformOrder117 re-reads meta. */
function envWithEpochRestoreBeforeMetaRead(onRestore: () => Promise<void>, enabled = true): Database {
  let fired = false;
  const base = { ...(env as Database), ORDER_EXTENSIONS117_ENABLED: enabled ? 'true' : undefined };
  return new Proxy(base, {
    get(target, prop) {
      if (prop === 'ORDER_EXTENSIONS117_ENABLED') return enabled ? 'true' : undefined;
      if (prop === 'DB') {
        return new Proxy(target.DB, {
          get(db, method) {
            if (method === 'prepare') {
              return (query: string) => {
                const statement = db.prepare(query);
                if (!query.includes("FROM meta WHERE key IN ('epoch', 'workshop_id')")) return statement;
                return new Proxy(statement, {
                  get(stmt, stmtMethod) {
                    if (stmtMethod === 'all') {
                      return async (...args: unknown[]) => {
                        if (!fired) {
                          fired = true;
                          await onRestore();
                        }
                        return (stmt.all as (...args: unknown[]) => unknown).apply(stmt, args);
                      };
                    }
                    const value = Reflect.get(stmt, stmtMethod, stmt) as unknown;
                    return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(stmt) : value;
                  },
                });
              };
            }
            const value = Reflect.get(db, method, db) as unknown;
            return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(db) : value;
          },
        });
      }
      return Reflect.get(target, prop, target);
    },
  });
}

describe('pedido de plataforma 117 · Worker', () => {
  it('guarda el pedido confirmado con receta/presentación congeladas, sin cotización ni pago, y el replay es idempotente', async () => {
    const a = await newClient();
    const orderId = id('ord');
    const reference = `  año-${crypto.randomUUID().slice(0, 6)}  `;
    const normalized = normalizePlatformReference117(reference);
    const fields = platformFields(a, { originRef: reference });
    const op = createOrderOp(a, orderId, fields);

    const first = await send(a, op);
    expect(first).toMatchObject({ status: 'applied' });
    const stored = await serverRecord('order', orderId);
    expect(stored).not.toBeNull();
    const saved = fieldOf(stored!.fields);
    expect(saved).toMatchObject({
      origin: 'plataforma',
      originRef: normalized,
      buyer: 'Compradora Ficticia',
      state: 'confirmado',
      stateHistory: '[]',
      folio: `${a.link.deviceCode}-0001`,
      itemsCents: 50050,
      shippingCents: 0,
      totalCents: 50050,
      modality: 'recoleccion',
      deliveryDate: '2026-11-29',
      deliveryTime: '12:00',
      cardMessage: 'Para ti',
    });
    expect(saved.quoteId ?? null).toBeNull();
    expect(saved.booking117 ?? null).toBeNull();
    expect(JSON.parse(String(saved.lines))).toEqual(platformLines);
    expect(JSON.parse(String(saved.lines))[0]).toMatchObject({
      presentationId: 'pre-plat', presentationLabel: 'Ramo ficticio', presentationSize: 'Grande',
      packagePriceCents: 1500, unitsPerPackage: 10,
    });

    const linked = await env.DB.prepare('SELECT COUNT(*) AS n FROM order_quote WHERE order_id = ?').bind(orderId).first<{ n: number }>();
    expect(linked?.n).toBe(0);
    const payments = await env.DB.prepare("SELECT COUNT(*) AS n FROM records WHERE entity = 'payment' AND json_extract(fields, '$.orderId') = ?").bind(orderId).first<{ n: number }>();
    expect(payments?.n).toBe(0);
    const quoteLink = await env.DB.prepare("SELECT COUNT(*) AS n FROM records WHERE entity = 'quote' AND id = ?").bind(String(saved.quoteId ?? '')).first<{ n: number }>();
    expect(quoteLink?.n).toBe(0);
    const folioRow = await env.DB.prepare('SELECT order_id FROM folios WHERE order_id = ?').bind(orderId).all<{ order_id: string }>();
    expect(folioRow.results).toHaveLength(1);

    const replay = await send(a, op);
    expect(replay).toMatchObject({ status: 'duplicate', record: { id: orderId } });
    const orders = await env.DB.prepare("SELECT COUNT(*) AS n FROM records WHERE entity = 'order' AND id = ?").bind(orderId).first<{ n: number }>();
    expect(orders?.n).toBe(1);
    const applied = await env.DB.prepare('SELECT COUNT(*) AS n FROM applied_ops WHERE op_id = ?').bind(op.opId).first<{ n: number }>();
    expect(applied?.n).toBe(1);
    const folioRows = await env.DB.prepare('SELECT COUNT(*) AS n FROM folios WHERE order_id = ?').bind(orderId).first<{ n: number }>();
    expect(folioRows?.n).toBe(1);
    const paymentsAfter = await env.DB.prepare("SELECT COUNT(*) AS n FROM records WHERE entity = 'payment' AND json_extract(fields, '$.orderId') = ?").bind(orderId).first<{ n: number }>();
    expect(paymentsAfter?.n).toBe(0);
  });

  it('prioriza y bloquea un folio externo activo normalizado, incluso entre operaciones del mismo push', async () => {
    const a = await newClient();
    const reference = `abc-ñ ${crypto.randomUUID().slice(0, 6)}`;
    const canonical = normalizePlatformReference117(reference);
    const equivalent = `  ${reference.toUpperCase().replace(/\s+/g, '   ')}  `;
    expect(normalizePlatformReference117(equivalent)).toBe(canonical);
    const firstId = id('ord');
    const secondId = id('ord');
    const firstFields = platformFields(a, { originRef: reference, folio: `${a.link.deviceCode}-0001` });
    const first = await send(a, createOrderOp(a, firstId, firstFields));
    expect(first).toMatchObject({ status: 'applied' });
    const savedFirst = await serverRecord('order', firstId);
    expect(savedFirst).not.toBeNull();
    expect(fieldOf(savedFirst!.fields)).toMatchObject({ originRef: canonical, folio: `${a.link.deviceCode}-0001` });

    const second = await send(a, createOrderOp(a, secondId, platformFields(a, {
      originRef: equivalent,
      buyer: 'Otra Compradora',
      folio: `${a.link.deviceCode}-0002`,
    })));
    expect(second).toMatchObject({ status: 'conflict', record: { id: firstId } });
    expect(await serverRecord('order', secondId)).toBeNull();

    const distinctId = id('ord');
    const distinctReference = `  año-${crypto.randomUUID().slice(0, 6)}  `;
    const distinctCanonical = normalizePlatformReference117(distinctReference);
    expect(await send(a, createOrderOp(a, distinctId, platformFields(a, {
      originRef: distinctReference,
      folio: `${a.link.deviceCode}-0003`,
    })))).toMatchObject({ status: 'applied' });
    const savedDistinct = await serverRecord('order', distinctId);
    expect(savedDistinct).not.toBeNull();
    expect(fieldOf(savedDistinct!.fields)).toMatchObject({ originRef: distinctCanonical, folio: `${a.link.deviceCode}-0003` });

    const batchId = id('ord');
    const duplicateId = id('ord');
    const batchReference = `  abc-ñ   ${crypto.randomUUID().slice(0, 6)}  `;
    const batchCanonical = normalizePlatformReference117(batchReference);
    const batchEquivalent = batchReference.toUpperCase().replace(/\s+/g, '   ');
    expect(normalizePlatformReference117(batchEquivalent)).toBe(batchCanonical);
    const outcome = await push(enabledEnv, deviceOf(a), [
      createOrderOp(a, batchId, platformFields(a, {
        originRef: batchReference,
        folio: `${a.link.deviceCode}-0004`,
      })),
      createOrderOp(a, duplicateId, platformFields(a, {
        originRef: batchEquivalent,
        buyer: 'Otra Compradora',
        folio: `${a.link.deviceCode}-0005`,
      })),
    ], new QueryBudget(), PUSH_NOW);
    expect(outcome.results[0]).toMatchObject({ status: 'applied' });
    expect(outcome.results[1]).toMatchObject({ status: 'conflict', record: { id: batchId } });
    const savedBatch = await serverRecord('order', batchId);
    expect(savedBatch).not.toBeNull();
    expect(fieldOf(savedBatch!.fields)).toMatchObject({ originRef: batchCanonical, folio: `${a.link.deviceCode}-0004` });
    expect(await serverRecord('order', duplicateId)).toBeNull();
  });

  it('los pedidos cancelados no bloquean reutilizar el folio externo', async () => {
    const a = await newClient();
    const reference = `  año-ñ ${crypto.randomUUID().slice(0, 6)}  `;
    const canonical = normalizePlatformReference117(reference);
    const firstId = id('ord');
    expect(await send(a, createOrderOp(a, firstId, platformFields(a, { originRef: reference, folio: `${a.link.deviceCode}-0001` })))).toMatchObject({ status: 'applied' });
    const cancelAt = '2026-11-13T18:10:00Z';
    const cancelOp: Operation = {
      opId: crypto.randomUUID(),
      deviceId: a.link.deviceId,
      entity: 'order',
      entityId: firstId,
      kind: 'update',
      baseRevision: 1,
      prevOpId: null,
      protocolVersion: PROTOCOL_VERSION,
      fields: {
        state: 'cancelado',
        stateHistory: JSON.stringify([{ from: 'confirmado', to: 'cancelado', at: cancelAt, by: a.link.uid }]),
        cancelledAt: cancelAt,
        cancelOutcome: 'ninguno',
      },
    };
    expect(await send(a, cancelOp)).toMatchObject({ status: 'applied' });
    const reusedReference = `  ${reference.toUpperCase().replace(/\s+/g, '   ')}  `;
    expect(normalizePlatformReference117(reusedReference)).toBe(canonical);
    const secondId = id('ord');
    expect(await send(a, createOrderOp(a, secondId, platformFields(a, {
      originRef: reusedReference,
      buyer: 'Otra Compradora',
      folio: `${a.link.deviceCode}-0002`,
    })))).toMatchObject({ status: 'applied' });
    const firstSaved = await serverRecord('order', firstId);
    const secondSaved = await serverRecord('order', secondId);
    expect(firstSaved).not.toBeNull();
    expect(secondSaved).not.toBeNull();
    expect(fieldOf(firstSaved!.fields)).toMatchObject({
      originRef: canonical,
      folio: `${a.link.deviceCode}-0001`,
      state: 'cancelado',
    });
    expect(fieldOf(secondSaved!.fields)).toMatchObject({
      originRef: canonical,
      folio: `${a.link.deviceCode}-0002`,
      state: 'confirmado',
    });
    const rows = await env.DB.prepare(
      "SELECT id, json_extract(fields, '$.state') AS state FROM records WHERE entity = 'order' AND json_extract(fields, '$.originRef') = ? ORDER BY created_seq",
    ).bind(canonical).all<{ id: string; state: string }>();
    expect(rows.results).toEqual([{ id: firstId, state: 'cancelado' }, { id: secondId, state: 'confirmado' }]);
  });

  it('pide motivo si la entrega cae en excepción y conserva la regla auditada', async () => {
    const a = await newClient();
    const orderId = id('ord');
    const envio = platformFields(a, {
      modality: 'envio',
      deliveryTime: null,
      shiftId: 'manual117',
      zoneId: null,
      shippingCents: 0,
      totalCents: 50050,
      address: 'Calle ficticia 1',
      recipientName: 'Destinataria Ficticia',
      originRef: uniqueReference(),
    });
    const rejected = await send(a, createOrderOp(a, orderId, envio));
    expect(rejected).toMatchObject({ status: 'invalid', reason: 'delivery_reason_required' });
    expect(await serverRecord('order', orderId)).toBeNull();

    const reasonAt = NOW_ISO;
    const acceptedFields = platformFields(a, {
      modality: 'envio',
      deliveryTime: null,
      shiftId: 'manual117',
      zoneId: null,
      shippingCents: 0,
      totalCents: 50050,
      address: 'Calle ficticia 1',
      recipientName: 'Destinataria Ficticia',
      originRef: uniqueReference(),
      folio: `${a.link.deviceCode}-0002`,
      ruleOverrides: JSON.stringify([{ rule: 'entrega', reason: 'Acuerdo con la plataforma', at: reasonAt, by: a.link.uid }]),
    });
    expect(await send(a, createOrderOp(a, orderId, acceptedFields))).toMatchObject({ status: 'applied' });
    const saved = fieldOf((await serverRecord('order', orderId))!.fields);
    expect(saved.ruleOverrides).toBe(acceptedFields.ruleOverrides);
    expect(saved).toMatchObject({ modality: 'envio', shiftId: 'manual117', address: 'Calle ficticia 1', recipientName: 'Destinataria Ficticia' });
  });

  it('valida permiso de pedidos, importe positivo, folio obligatorio y rechaza pago en captura', async () => {
    const a = await newClient();
    const orderId = id('ord');
    expect(await send(a, createOrderOp(a, orderId, platformFields(a, { itemsCents: 0, totalCents: 0 })))).toMatchObject({
      status: 'invalid', reason: 'bad_fields:itemsCents:importe',
    });
    const noRef = platformFields(a, { folio: `${a.link.deviceCode}-0002` });
    delete (noRef as Record<string, unknown>).originRef;
    expect(await send(a, createOrderOp(a, orderId, noRef))).toMatchObject({
      status: 'invalid', reason: 'bad_fields:originRef:obligatorio',
    });

    const withPaymentFields = platformFields(a, { folio: `${a.link.deviceCode}-0003`, originRef: uniqueReference() });
    const paymentId = id('pay');
    const withPayment = createOrderOp(a, orderId, withPaymentFields, {
      initialPayment: { id: paymentId, fields: paymentFields(a, orderId, 50050) },
    });
    expect(await send(a, withPayment)).toMatchObject({ status: 'invalid', reason: 'bad_initial_payment' });
    expect(await serverRecord('order', orderId)).toBeNull();
    expect(await serverRecord('payment', paymentId)).toBeNull();

    const uid = `uid-${crypto.randomUUID()}`;
    const denied = await newClient(uid);
    const collaborator = { id: denied.link.deviceId, code: denied.link.deviceCode, uid, role: 'colaboradora' as const, permissions: [] };
    const deniedResult = (await push(enabledEnv, collaborator, [
      createOrderOp(denied, orderId, platformFields(denied, { folio: `${denied.link.deviceCode}-0001`, originRef: uniqueReference() })),
    ], new QueryBudget(), PUSH_NOW)).results[0];
    expect(deniedResult).toMatchObject({ status: 'invalid', reason: 'sin_permiso' });
    expect(await serverRecord('order', orderId)).toBeNull();
  });

  it('mantiene congeladas la receta/presentación, el folio externo y el comprador al actualizar', async () => {
    const a = await newClient();
    const orderId = id('ord');
    const fields = platformFields(a, { originRef: uniqueReference() });
    expect(await send(a, createOrderOp(a, orderId, fields))).toMatchObject({ status: 'applied' });
    const update = (patch: Fields): Operation => ({
      opId: crypto.randomUUID(),
      deviceId: a.link.deviceId,
      entity: 'order',
      entityId: orderId,
      kind: 'update',
      baseRevision: 1,
      prevOpId: null,
      protocolVersion: PROTOCOL_VERSION,
      fields: patch,
    });
    expect(await send(a, update({ lines: JSON.stringify([{ ...platformLines[0], presentationLabel: 'Otra presentación' }]) }))).toMatchObject({
      status: 'invalid', reason: 'immutable_field:lines',
    });
    expect(await send(a, update({ originRef: uniqueReference() }))).toMatchObject({
      status: 'invalid', reason: 'immutable_field:originRef',
    });
    expect(await send(a, update({ buyer: 'Otra Compradora' }))).toMatchObject({
      status: 'invalid', reason: 'immutable_field:buyer',
    });
    expect(await send(a, update({ state: 'en_produccion', stateHistory: JSON.stringify([{ from: 'confirmado', to: 'en_produccion', at: '2026-11-13T18:10:00Z', by: a.link.uid }]) }))).toMatchObject({ status: 'applied' });
    const saved = fieldOf((await serverRecord('order', orderId))!.fields);
    expect(JSON.parse(String(saved.lines))).toEqual(platformLines);
    expect(saved.originRef).toBe(normalizePlatformReference117(String(fields.originRef)));
    expect(saved.buyer).toBe('Compradora Ficticia');
  });

  it('compara equivalencias con el folio crudo de filas legacy y permite leerlas y editarlas sin comprador', async () => {
    const a = await newClient();
    const legacyId = id('ord');
    const rawReference = `  Pedido   Añejo ${crypto.randomUUID().slice(0, 6)}  `;
    const legacyFields = platformFields(a, {
      originRef: rawReference,
      folio: `${a.link.deviceCode}-7001`,
    });
    delete (legacyFields as Record<string, unknown>).buyer;
    await insertLegacyOrder(legacyId, legacyFields, a.link.deviceCode);

    const collisionId = id('ord');
    const collision = await send(a, createOrderOp(a, collisionId, platformFields(a, {
      originRef: normalizePlatformReference117(rawReference),
      folio: `${a.link.deviceCode}-7002`,
    })));
    expect(collision).toMatchObject({ status: 'conflict', record: { id: legacyId } });
    expect(await serverRecord('order', collisionId)).toBeNull();

    const edited = await send(a, updateOrderOp(a, legacyId, 1, { notes: 'Legado editable' }));
    expect(edited).toMatchObject({ status: 'applied' });
    const saved = fieldOf((await serverRecord('order', legacyId))!.fields);
    expect(saved).toMatchObject({ notes: 'Legado editable', originRef: rawReference });
    expect(saved.buyer).toBeUndefined();
  });

  it('no reactiva un pedido cancelado cuando otra ficha activa conserva el folio normalizado', async () => {
    const a = await newClient();
    const suffix = crypto.randomUUID().slice(0, 6);
    const reference = `  año-${suffix}  `;
    const firstId = id('ord');
    expect(await send(a, createOrderOp(a, firstId, platformFields(a, {
      originRef: reference,
      folio: `${a.link.deviceCode}-7101`,
    })))).toMatchObject({ status: 'applied' });

    const cancelAt = '2026-11-13T18:10:00Z';
    expect(await send(a, updateOrderOp(a, firstId, 1, {
      state: 'cancelado',
      stateHistory: JSON.stringify([{ from: 'confirmado', to: 'cancelado', at: cancelAt, by: a.link.uid }]),
      cancelledAt: cancelAt,
      cancelOutcome: 'ninguno',
    }))).toMatchObject({ status: 'applied' });

    const activeId = id('ord');
    const legacyRaw = `  ${reference.trim().toUpperCase().replace(/\s+/g, '   ')}  `;
    expect(normalizePlatformReference117(legacyRaw)).toBe(normalizePlatformReference117(reference));
    await insertLegacyOrder(activeId, platformFields(a, {
      originRef: legacyRaw,
      buyer: 'Otra Compradora',
      folio: `${a.link.deviceCode}-7102`,
    }), a.link.deviceCode);

    const reactivateAt = '2026-11-13T18:20:00Z';
    const reactivation = await send(a, updateOrderOp(a, firstId, 2, {
      state: 'confirmado',
      stateHistory: JSON.stringify([
        { from: 'confirmado', to: 'cancelado', at: cancelAt, by: a.link.uid },
        { from: 'cancelado', to: 'confirmado', at: reactivateAt, by: a.link.uid },
      ]),
    }));
    expect(reactivation).toMatchObject({ status: 'invalid', reason: 'duplicate_active' });
    expect(fieldOf((await serverRecord('order', firstId))!.fields).state).toBe('cancelado');
    expect(fieldOf((await serverRecord('order', activeId))!.fields).state).toBe('confirmado');
  });

  it('aborta el alta si el setting canónico cambia entre la lectura y el lote', async () => {
    const a = await newClient();
    const row = await env.DB.prepare(
      "SELECT revision, fields FROM records WHERE entity = 'setting' AND id = 'global'",
    ).first<{ revision: number; fields: string }>();
    expect(row).not.toBeNull();
    const settingFields = JSON.parse(String(row?.fields ?? '{}')) as Fields;
    const changed = { ...settingFields, leadTimeHours: 24 * 60 };
    const hooked = envWithBatchHook(async () => {
      await env.DB.prepare(
        "UPDATE records SET fields = ?, revision = revision + 1 WHERE entity = 'setting' AND id = 'global'",
      ).bind(JSON.stringify(changed)).run();
    });
    const orderId = id('ord');
    try {
      const result = await send(a, createOrderOp(a, orderId, platformFields(a, {
        originRef: uniqueReference(),
        folio: `${a.link.deviceCode}-7201`,
      })), hooked);
      expect(result).toMatchObject({ status: 'invalid', reason: 'delivery_reason_required' });
      expect(await serverRecord('order', orderId)).toBeNull();
    } finally {
      await env.DB.prepare(
        "UPDATE records SET fields = ?, revision = ? WHERE entity = 'setting' AND id = 'global'",
      ).bind(String(row?.fields ?? '{}'), Number(row?.revision ?? 1)).run();
    }
  });

  it('responde epoch_changed si una restauración simulada cambia la época entre el guard HTTP y la lectura de prepare', async () => {
    const a = await newClient();
    const storedEpoch = (await env.DB.prepare("SELECT value FROM meta WHERE key = 'epoch'").first<{ value: string }>())?.value;
    expect(storedEpoch).toBeTruthy();
    const originalEpoch = String(storedEpoch ?? '');
    const simulatedEpoch = `epoca-simulada-${crypto.randomUUID()}`;
    const orderId = id('ord');
    const op = createOrderOp(a, orderId, platformFields(a, {
      originRef: uniqueReference(),
      folio: `${a.link.deviceCode}-7501`,
      deliveryDate: '2099-12-31',
    }));
    const hooked = envWithEpochRestoreBeforeMetaRead(async () => {
      await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind(simulatedEpoch).run();
    });
    try {
      const response = await worker.fetch(new Request(`${BASE_URL}/api/v1/push`, {
        method: 'POST',
        headers: {
          authorization: `Device ${a.link.credential}`,
          'content-type': 'application/json',
          'x-protocol-version': String(PROTOCOL_VERSION),
        },
        body: JSON.stringify({ protocolVersion: PROTOCOL_VERSION, epoch: originalEpoch, ops: [op] }),
      }), hooked);
      expect(response.status).toBe(409);
      expect(await response.json()).toMatchObject({ error: 'epoch_changed', epoch: simulatedEpoch });
      expect(await serverRecord('order', orderId)).toBeNull();
    } finally {
      await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind(originalEpoch).run();
    }
  });

  it('responde epoch_changed y no escribe cargos si una restauración cambia la época antes del lote de reactivación', async () => {
    const a = await newClient();
    const orderId = id('ord');
    expect(await send(a, createOrderOp(a, orderId, platformFields(a, {
      originRef: uniqueReference(),
      folio: `${a.link.deviceCode}-7601`,
    })))).toMatchObject({ status: 'applied' });

    const paymentId = id('pay');
    const paymentOp: Operation = {
      opId: crypto.randomUUID(),
      deviceId: a.link.deviceId,
      entity: 'payment',
      entityId: paymentId,
      kind: 'append',
      fields: paymentFields(a, orderId, 50050),
      baseRevision: 0,
      prevOpId: null,
      protocolVersion: PROTOCOL_VERSION,
    };
    expect(await send(a, paymentOp)).toMatchObject({ status: 'applied' });

    const cancelAt = '2026-11-13T18:10:00Z';
    expect(await send(a, updateOrderOp(a, orderId, 1, {
      state: 'cancelado',
      stateHistory: JSON.stringify([{ from: 'confirmado', to: 'cancelado', at: cancelAt, by: a.link.uid }]),
      cancelledAt: cancelAt,
      cancelOutcome: 'reembolso',
    }))).toMatchObject({ status: 'applied' });

    const storedEpoch = (await env.DB.prepare("SELECT value FROM meta WHERE key = 'epoch'").first<{ value: string }>())?.value;
    expect(storedEpoch).toBeTruthy();
    const originalEpoch = String(storedEpoch ?? '');
    const simulatedEpoch = `epoca-simulada-${crypto.randomUUID()}`;
    const reactivateAt = '2026-11-13T18:20:00Z';
    const reversalId = id('rev');
    const reactivation = {
      ...updateOrderOp(a, orderId, 2, {
        state: 'pendiente_anticipo',
        stateHistory: JSON.stringify([
          { from: 'confirmado', to: 'cancelado', at: cancelAt, by: a.link.uid },
          { from: 'cancelado', to: 'pendiente_anticipo', at: reactivateAt, by: a.link.uid },
        ]),
      }),
      reactivateRefund117: {
        confirmedCents: 50050,
        effectiveDate: '2026-11-13',
        reversals: [{ paymentId, reversalId }],
      },
    } as Operation;
    const hooked = envWithBatchHook(async () => {
      await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind(simulatedEpoch).run();
    });
    try {
      const response = await worker.fetch(new Request(`${BASE_URL}/api/v1/push`, {
        method: 'POST',
        headers: {
          authorization: `Device ${a.link.credential}`,
          'content-type': 'application/json',
          'x-protocol-version': String(PROTOCOL_VERSION),
        },
        body: JSON.stringify({ protocolVersion: PROTOCOL_VERSION, epoch: originalEpoch, ops: [reactivation] }),
      }), hooked);
      expect(response.status).toBe(409);
      expect(await response.json()).toMatchObject({ error: 'epoch_changed', epoch: simulatedEpoch });
    } finally {
      await env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind(originalEpoch).run();
    }

    const saved = await serverRecord('order', orderId);
    expect(saved?.revision).toBe(2);
    expect(fieldOf(String(saved?.fields ?? '{}')).state).toBe('cancelado');
    const payments = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM records WHERE entity = 'payment' AND json_extract(fields, '$.orderId') = ?",
    ).bind(orderId).first<{ n: number }>();
    expect(payments?.n).toBe(1);
    const reversals = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM records WHERE entity = 'payment' AND json_extract(fields, '$.reverses') = ?",
    ).bind(paymentId).first<{ n: number }>();
    expect(reversals?.n).toBe(0);
    const links = await env.DB.prepare(
      'SELECT COUNT(*) AS n FROM payment_reversal WHERE reverses = ? OR payment_id = ?',
    ).bind(paymentId, reversalId).first<{ n: number }>();
    expect(links?.n).toBe(0);
  });

  it('aborta el alta si la cuenta pierde el permiso actual entre la lectura y el lote', async () => {
    const uid = `uid-${crypto.randomUUID()}`;
    await allow(uid);
    await env.DB.prepare(
      "INSERT INTO accounts (uid, role, status, permissions) VALUES (?, 'colaboradora', 'activa', ?)",
    ).bind(uid, JSON.stringify(['pedidos'])).run();
    const helper = await newClient(uid);
    const helperDevice = {
      id: helper.link.deviceId,
      code: helper.link.deviceCode,
      uid,
      role: 'colaboradora' as const,
      permissions: ['pedidos' as const],
    };
    const hooked = envWithBatchHook(async () => {
      await env.DB.prepare('UPDATE accounts SET permissions = ? WHERE uid = ?').bind('[]', uid).run();
    });
    const orderId = id('ord');
    const result = (await push(hooked, helperDevice, [
      createOrderOp(helper, orderId, platformFields(helper, {
        originRef: uniqueReference(),
        folio: `${helper.link.deviceCode}-7301`,
      })),
    ], new QueryBudget(), PUSH_NOW)).results[0];
    expect(result).toMatchObject({ status: 'invalid', reason: 'forbidden' });
    expect(await serverRecord('order', orderId)).toBeNull();
  });

  it('mantiene el alta desactivada sin ORDER_EXTENSIONS117_ENABLED === true y permite leer filas antiguas', async () => {
    const a = await newClient();
    const legacyId = id('ord');
    await insertLegacyOrder(legacyId, platformFields(a, {
      originRef: `  legado-${crypto.randomUUID().slice(0, 6)}  `,
      folio: `${a.link.deviceCode}-7401`,
    }), a.link.deviceCode);
    const orderId = id('ord');
    const result = (await push(disabledEnv, deviceOf(a), [
      createOrderOp(a, orderId, platformFields(a, {
        originRef: uniqueReference(),
        folio: `${a.link.deviceCode}-7402`,
      })),
    ], new QueryBudget(), PUSH_NOW)).results[0];
    expect(result).toMatchObject({ status: 'invalid', reason: 'origin_not_enabled' });
    expect(await serverRecord('order', orderId)).toBeNull();
    const page = await pull(disabledEnv, deviceOf(a), 0, a.link.epoch);
    expect(page.records.some((record) => record.entity === 'order' && record.id === legacyId)).toBe(true);
  });
});
