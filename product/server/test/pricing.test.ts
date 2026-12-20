import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../shared/src/domain/seed';
import { validateRecord } from '../../shared/src/domain/dictionary';
import { initializePrices } from '../../shared/src/domain/workshop-pricing';
import { PRESENTATIONS_HOLD_REASON, PROTOCOL_VERSION, type Fields, type Operation, type PushResponse } from '../../shared/src/protocol/types';
import { QueryBudget } from '../src/db-budget';
import type { Env } from '../src/env';
import {
  PAPELERA_HOLD_REASON,
  heldPapeleraWrite117,
  heldPresentationWrite,
  presentationWriterHeld,
  push,
  samePresentationStockRows117,
} from '../src/sync';
import { deviceOf, materialFields, newClient, serverRecord, type TestClient } from './helpers';

const seed = initializePrices(JSON.parse(String(SEED_SETTINGS.factors)));
const pair = (mode: 'percentage' | 'independent' = 'percentage', multiplier = '1.8'): Fields => ({
  pricingMode: mode,
  factors: JSON.stringify(seed.map((price) => price.id === 'f80' ? { ...price, multiplier, isPromo: true } : price)),
});
const readServer = () => serverRecord('setting', SETTING_ID);
const readLocal = (client: TestClient) => client.store.getRecord('setting', SETTING_ID);

async function device() {
  const client = await newClient();
  await client.engine.sync();
  return client;
}

function send(client: TestClient, ops: Operation[], protocolVersion = PROTOCOL_VERSION) {
  return client.transport.push({ protocolVersion, epoch: client.link.epoch, ops });
}

function legacyUpdate(client: TestClient): Operation {
  return {
    opId: crypto.randomUUID(), entity: 'setting', entityId: SETTING_ID, kind: 'update',
    deviceId: client.link.deviceId, protocolVersion: 1, fields: { factors: SEED_SETTINGS.factors! },
  };
}

describe('configuración de precios en el Worker v7', () => {
  it('acepta una edición de precios en cola creada con protocolVersion 3', async () => {
    const client = await device();
    const current = (await readLocal(client))!;
    const fields = pair('percentage', '1.6');
    const queued: Operation = { ...legacyUpdate(client), protocolVersion: 3, baseRevision: current.revision, fields };
    const response = await send(client, [queued]);
    expect((response.body as PushResponse).results[0]).toMatchObject({ status: 'applied' });
    expect(JSON.parse(String((await readServer())?.fields))).toMatchObject(fields);
  });

  it('acepta bajo el transporte actual una edición de precios en cola creada con protocolVersion 4 una vez y la replica como duplicado', async () => {
    const client = await device();
    const current = (await readLocal(client))!;
    const fields = pair('independent', '1.6');
    const queued: Operation = { ...legacyUpdate(client), protocolVersion: 4, baseRevision: current.revision, fields };
    await client.store.saveLocalMutation({ ...current, fields: { ...current.fields, ...fields } }, queued);
    expect(await client.engine.sync()).toMatchObject({ state: 'synced', pushed: 1, pending: 0 });
    const appliedRecord = (await readServer())!;
    expect(appliedRecord.revision).toBe(current.revision + 1);
    expect(JSON.parse(String(appliedRecord.fields))).toMatchObject(fields);
    const appliedOnce = await env.DB.prepare('SELECT COUNT(*) AS total FROM applied_ops WHERE op_id = ?')
      .bind(queued.opId).first<{ total: number }>();
    expect(appliedOnce?.total).toBe(1);
    const replay = await send(client, [queued]);
    expect((replay.body as PushResponse).results[0]).toMatchObject({ opId: queued.opId, status: 'duplicate' });
    expect(await readServer()).toEqual(appliedRecord);
    expect((await env.DB.prepare('SELECT COUNT(*) AS total FROM applied_ops WHERE op_id = ?')
      .bind(queued.opId).first<{ total: number }>())?.total).toBe(1);
  });

  it('acepta una edición de precios en cola creada con protocolVersion 6 una vez y la replica como duplicado', async () => {
    const client = await device();
    const current = (await readLocal(client))!;
    const fields = pair('independent', '1.6');
    const queued: Operation = { ...legacyUpdate(client), protocolVersion: 6, baseRevision: current.revision, fields };
    const response = await send(client, [queued]);
    expect((response.body as PushResponse).results[0]).toMatchObject({ status: 'applied' });
    const appliedRecord = await readServer();
    expect(JSON.parse(String(appliedRecord?.fields))).toMatchObject(fields);
    const replay = await send(client, [queued]);
    expect((replay.body as PushResponse).results[0]).toMatchObject({ opId: queued.opId, status: 'duplicate' });
    expect(await readServer()).toEqual(appliedRecord);
  });

  it('mantiene en conflicto una edición de precios v4 con base vencida y valida el par bajo el transporte actual', async () => {
    const client = await device();
    const second = await device();
    const before = (await readLocal(client))!;
    await second.engine.update('setting', SETTING_ID, pair('percentage', '1.9'));
    await second.engine.sync();
    const serverBefore = await readServer();
    const fields = pair('independent', '1.65');
    const stale: Operation = { ...legacyUpdate(client), protocolVersion: 4, baseRevision: before.revision, fields };
    await client.store.saveLocalMutation({ ...before, fields: { ...before.fields, ...fields } }, stale);
    expect(await client.engine.sync()).toMatchObject({ state: 'synced', pushed: 0, conflicts: 1, pending: 0 });
    expect(await readServer()).toEqual(serverBefore);
    expect(await client.store.listConflicts()).toEqual([
      expect.objectContaining({ opId: stale.opId, op: stale }),
    ]);
    const current = (await readLocal(client))!;
    const invalid: Operation = { ...stale, opId: crypto.randomUUID(), baseRevision: current.revision, fields: { pricingMode: 'independent' } };
    const rejected = await send(client, [invalid]);
    expect((rejected.body as PushResponse).results[0]).toMatchObject({ opId: invalid.opId, status: 'invalid', reason: 'bad_fields:factors:par' });
    expect(await readServer()).toEqual(serverBefore);
  });

  it('conserva el conflicto de precios con operaciones persistentes 1 y 2 sin habilitar un downgrade', async () => {
    const client = await device();
    const current = (await readLocal(client))!;
    const before = await readServer();
    const fields = pair('percentage', '1.6');
    const legacy = ([1, 2] as const).map((protocolVersion) => ({
      ...legacyUpdate(client), protocolVersion, baseRevision: current.revision, fields,
    }));
    const response = await send(client, legacy);
    expect((response.body as PushResponse).results).toEqual([
      expect.objectContaining({ opId: legacy[0]!.opId, status: 'conflict', reason: 'legacy_pricing' }),
      expect.objectContaining({ opId: legacy[1]!.opId, status: 'conflict', reason: 'legacy_pricing' }),
    ]);
    expect(await readServer()).toEqual(before);
  });

  it('hace converger dos cuentas y guarda una cadena propia y reglas sin perder el par después de perder el ACK', async () => {
    const first = await device();
    const second = await device();
    const before = (await readLocal(first))!.revision;
    const one = await first.engine.update('setting', SETTING_ID, pair('percentage', '1.7'));
    const two = await first.engine.update('setting', SETTING_ID, pair('independent', '1.7'));
    expect(two).toMatchObject({ baseRevision: before, prevOpId: one.opId });
    expect((await readLocal(first))?.fields).toMatchObject(pair('independent', '1.7'));
    first.transport.faults.afterResponse = 1;
    expect(await first.engine.sync()).toMatchObject({ state: 'offline', pending: 2 });
    first.transport.faults.afterResponse = 0;
    const applied = await readServer();
    expect(applied?.revision).toBe(before + 2);
    expect(await first.engine.sync()).toMatchObject({ state: 'synced', pushed: 2, pending: 0 });
    expect((await readServer())?.revision).toBe(applied?.revision);
    await second.engine.update('setting', SETTING_ID, { quoteValidDays: 8, depositPercent: 20 });
    await second.engine.sync();
    await first.engine.sync();
    expect(await readLocal(first)).toEqual(await readLocal(second));
    expect((await readLocal(second))?.fields).toMatchObject({ ...pair('independent', '1.7'), quoteValidDays: 8, depositPercent: 20 });
  });

  it('conserva la propuesta perdedora y rechaza una lista o un modo enviados por separado', async () => {
    const first = await device();
    const second = await device();
    const saved = pair('independent', '1.65');
    const proposed = pair('percentage', '1.55');
    await first.engine.update('setting', SETTING_ID, saved);
    await second.engine.update('setting', SETTING_ID, proposed);
    const simultaneous = await Promise.all([first.engine.sync(), second.engine.sync()]);
    expect(simultaneous.reduce((sum, result) => sum + result.pushed, 0)).toBe(1);
    expect(simultaneous.reduce((sum, result) => sum + result.conflicts, 0)).toBe(1);
    const winner = simultaneous[0]?.pushed ? first : second;
    const loser = winner === first ? second : first;
    const canonical = winner === first ? saved : proposed;
    const pending = winner === first ? proposed : saved;
    expect((await loser.store.listConflicts())[0]?.op.fields).toEqual(pending);
    const current = await readLocal(loser);
    expect(current?.fields).toMatchObject(canonical);
    const incompleteFields: Fields[] = [
      { factors: canonical.factors! },
      { pricingMode: 'independent' },
    ];
    const incomplete = incompleteFields.map((fields) => ({
      ...legacyUpdate(loser), fields, protocolVersion: PROTOCOL_VERSION, baseRevision: current!.revision,
    }));
    const rejected = await send(loser, incomplete);
    expect((rejected.body as PushResponse).results.map((result) => result.reason)).toEqual(['bad_fields:factors:par', 'bad_fields:factors:par']);
    expect((await readServer())?.revision).toBe(current!.revision);
  });

  it('reabre propuestas pendientes, fallidas y en conflicto contra el par restaurado', async () => {
    const client = await device();
    const second = await device();
    const before = (await readLocal(client))!;
    const conflict = await client.engine.update('setting', SETTING_ID, pair('independent', '1.65'));
    await second.engine.update('setting', SETTING_ID, pair('percentage', '1.9'));
    await second.engine.sync();
    expect(await client.engine.sync()).toMatchObject({ conflicts: 1 });
    const failed = await client.engine.update('setting', SETTING_ID, { pricingMode: 'independent' });
    expect(await client.engine.sync()).toMatchObject({ failed: 1 });
    const rejected = (await client.store.listFailed())[0];
    expect(rejected).toMatchObject({ op: failed, reason: 'bad_fields:factors:par' });
    const pending = await client.engine.update('setting', SETTING_ID, pair('percentage', '1.45'));
    await env.DB.batch([
      env.DB.prepare("UPDATE records SET revision = ?, seq = ?, last_op_id = ?, fields = ? WHERE entity = 'setting' AND id = ?")
        .bind(before.revision, before.seq, before.lastOpId, JSON.stringify(before.fields), SETTING_ID),
      env.DB.prepare("UPDATE meta SET value = 'epoch-prices-restored' WHERE key = 'epoch'"),
      env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'restored_at_seq'").bind(String(before.seq)),
    ]);
    expect(await client.engine.sync()).toMatchObject({ state: 'synced', epochChanged: true, conflicts: 2, pending: 0 });
    expect(await client.store.listFailed()).toEqual([rejected]);
    expect(await readLocal(client)).toMatchObject({ fields: before.fields, revision: before.revision });
    expect(await client.store.listConflicts()).toEqual(expect.arrayContaining([pending, conflict].map((op) =>
      expect.objectContaining({ opId: op.opId, op, current: expect.objectContaining({ fields: before.fields, revision: before.revision }) }))));
    expect(await client.store.getMeta('restoredPricingOps')).toBeNull();
    expect(await client.engine.sync()).toMatchObject({ conflicts: 0, pending: 0 });
  });

  it.each([true, false])('consulta el recibo de un ACK perdido que sobrevivió a la restauración: %s', async (survived) => {
    const first = await device();
    const second = await device();
    const op = await first.engine.update('setting', SETTING_ID, pair('independent', '1.6'));
    first.transport.faults.afterResponse = 1;
    expect(await first.engine.sync()).toMatchObject({ state: 'offline', pending: 1 });
    first.transport.faults.afterResponse = 0;
    await second.engine.sync();
    const newer = await second.engine.update('setting', SETTING_ID, pair('percentage', '1.9'));
    await second.engine.sync();
    const current = (await readLocal(second))!;
    const receipts = await first.transport.pull(Number.MAX_SAFE_INTEGER, first.link.epoch, [op.opId, newer.opId]);
    expect(receipts.body).toMatchObject({ acknowledgedPricingOps: [op.opId] });
    if (!survived) await env.DB.prepare('DELETE FROM applied_ops WHERE op_id = ?').bind(op.opId).run();
    await env.DB.batch([
      env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind(crypto.randomUUID()),
      env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'restored_at_seq'").bind(String(current.seq)),
    ]);
    expect(await first.engine.sync()).toMatchObject({ state: 'synced', epochChanged: true, conflicts: survived ? 0 : 1, pending: 0 });
    expect(await readLocal(first)).toEqual(current);
    expect((await first.store.listConflicts()).map(({ opId }) => opId)).toEqual(survived ? [] : [op.opId]);
  });

  it('da 426 a push/pull antiguos y reconcilia operaciones heredadas al actualizar', async () => {
    const old = await device();
    const updated = await device();
    const one = legacyUpdate(old);
    const two = legacyUpdate(old);
    const before = await readServer();
    // Simulates the v1 ACK lost just before cutover.
    await env.DB.prepare(
      'INSERT INTO applied_ops (op_id, device_id, entity, entity_id, applied_at) VALUES (?, ?, ?, ?, ?)',
    ).bind(one.opId, one.deviceId, one.entity, one.entityId, '2026-11-29T23:59:59Z').run();
    for (const version of [1, 2, 4, 5, 6]) {
      old.transport.pullVersion = version;
      expect(await old.transport.pull(0, old.link.epoch)).toMatchObject({ status: 426, body: { error: 'protocol_unsupported', minProtocolVersion: PROTOCOL_VERSION } });
      expect(await send(old, [two], version)).toMatchObject({ status: 426, body: { error: 'protocol_unsupported', minProtocolVersion: PROTOCOL_VERSION } });
    }
    expect(await readServer()).toEqual(before);
    const state = pair('independent', '1.9');
    await updated.engine.update('setting', SETTING_ID, state);
    await updated.engine.sync();
    expect(await send(old, [two], 1)).toMatchObject({ status: 426 });
    expect(await old.transport.pull(0, old.link.epoch)).toMatchObject({ status: 426 });
    const local = (await readLocal(old))!;
    for (const legacy of [one, two]) await old.store.saveLocalMutation({ ...local, fields: { ...local.fields, ...legacy.fields } }, legacy);
    old.transport.pullVersion = PROTOCOL_VERSION;
    expect(await old.engine.sync()).toMatchObject({ state: 'synced', pushed: 1, conflicts: 1, pending: 0 });
    expect((await old.store.listConflicts())[0]?.op.opId).toBe(two.opId);
    expect((await readLocal(old))?.fields).toMatchObject(state);
    expect(await readLocal(old)).toEqual(await readLocal(updated));
  });

  it('recupera una escritura interrumpida y ensaya la proyección de vuelta con un respaldo', async () => {
    const client = await device();
    const before = (await readServer())!;
    const op = await client.engine.update('setting', SETTING_ID, pair('independent', '1.65'));
    await env.DB.exec("CREATE TRIGGER abort_pricing BEFORE UPDATE OF fields ON records WHEN OLD.entity = 'setting' BEGIN SELECT RAISE(ABORT, 'synthetic interruption'); END");
    try {
      expect(await client.engine.sync()).toMatchObject({ state: 'backoff', pending: 1 });
      expect(await readServer()).toEqual(before);
      expect((await client.store.listPending())[0]?.op.opId).toBe(op.opId);
    } finally {
      await env.DB.exec('DROP TRIGGER abort_pricing');
    }
    expect(await client.engine.sync()).toMatchObject({ state: 'synced', pushed: 1, pending: 0 });
    const full = JSON.parse((await readServer())!.fields) as Fields;
    const legacy = { ...full };
    delete legacy.pricingMode;
    legacy.factors = JSON.stringify(JSON.parse(String(full.factors)).map(
      ({ id, label, multiplier, isBase }: ReturnType<typeof initializePrices>[number]) => ({ id, label, multiplier, isBase }),
    ));
    expect(validateRecord('setting', legacy)).toBeNull();
    const replace = (fields: Fields) => env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'setting' AND id = ?")
      .bind(JSON.stringify(fields), SETTING_ID).run();
    await replace(legacy);
    expect(JSON.parse((await readServer())!.fields)).toEqual(legacy);
    await replace(full);
    expect(JSON.parse((await readServer())!.fields)).toMatchObject(pair('independent', '1.65'));
  });
});

describe('#615 presentaciones en dos fases', () => {
  const heldEnv: Env = { ...env, HOLD_MATERIAL_PRESENTATIONS117: 'true' };
  const presentations = JSON.stringify([{ id: 'previa', label: 'Lista previa', active: true, unitsPerPackage: 1, packagePriceCents: 1200 }]);

  it('con el escritor apagado bloquea listas nuevas, conserva la lista previa y permite legado y replay', async () => {
    const client = await newClient();
    const device = deviceOf(client);
    const existing = 'mat-previa';
    const createWithList: Operation = {
      opId: 'op-previa-lista', deviceId: device.id, entity: 'material', entityId: existing, kind: 'create',
      fields: materialFields({ name: 'Material previo', presentations }), protocolVersion: PROTOCOL_VERSION,
    };
    expect((await push(env, device, [createWithList], new QueryBudget())).results[0]).toMatchObject({ status: 'applied' });
    expect(JSON.parse(String((await serverRecord('material', existing))!.fields)).presentations).toBe(presentations);

    const legacy = 'mat-legado';
    const createLegacy: Operation = {
      opId: 'op-legado', deviceId: device.id, entity: 'material', entityId: legacy, kind: 'create',
      fields: materialFields({ name: 'Material legado sin lista' }), protocolVersion: PROTOCOL_VERSION,
    };
    expect((await push(heldEnv, device, [createLegacy], new QueryBudget())).results[0]).toMatchObject({ status: 'applied' });

    const rename: Operation = {
      opId: 'op-renombrar', deviceId: device.id, entity: 'material', entityId: existing, kind: 'update',
      fields: { name: 'Material previo editado' }, protocolVersion: PROTOCOL_VERSION,
    };
    expect((await push(heldEnv, device, [rename], new QueryBudget())).results[0]).toMatchObject({ status: 'applied' });
    const beforeBlocked = await serverRecord('material', existing);
    expect(JSON.parse(String(beforeBlocked!.fields))).toMatchObject({
      name: 'Material previo editado', presentations,
    });

    const blockedUpdate: Operation = {
      opId: 'op-bloqueada-edicion', deviceId: device.id, entity: 'material', entityId: existing, kind: 'update',
      fields: { presentations: JSON.stringify([{ ...JSON.parse(presentations)[0], label: 'No debe entrar' }]) },
      protocolVersion: PROTOCOL_VERSION,
    };
    const blockedCreate: Operation = {
      opId: 'op-bloqueada-creacion', deviceId: device.id, entity: 'material', entityId: 'mat-nueva', kind: 'create',
      fields: materialFields({ name: 'Material nuevo', presentations }), protocolVersion: PROTOCOL_VERSION,
    };
    const blockedDelete: Operation = {
      opId: 'op-bloqueado-borrado', deviceId: device.id, entity: 'material', entityId: existing, kind: 'delete',
      fields: {}, protocolVersion: PROTOCOL_VERSION,
    };
    const firstBlocked = (await push(heldEnv, device, [blockedUpdate, blockedCreate, blockedDelete], new QueryBudget())).results;
    expect(firstBlocked.map(({ status, reason }) => ({ status, reason }))).toEqual([
      { status: 'invalid', reason: PRESENTATIONS_HOLD_REASON },
      { status: 'invalid', reason: PRESENTATIONS_HOLD_REASON },
      { status: 'invalid', reason: PRESENTATIONS_HOLD_REASON },
    ]);
    expect(await serverRecord('material', existing)).toEqual(beforeBlocked);
    expect(await serverRecord('material', 'mat-nueva')).toBeNull();

    const deleteLegacy: Operation = {
      opId: 'op-borrar-legado', deviceId: device.id, entity: 'material', entityId: legacy, kind: 'delete',
      fields: {}, protocolVersion: PROTOCOL_VERSION,
    };
    expect((await push(heldEnv, device, [deleteLegacy], new QueryBudget())).results[0]).toMatchObject({ status: 'applied' });
    expect((await serverRecord('material', legacy))?.deleted_at).not.toBeNull();

    const replay = (await push(heldEnv, device, [createWithList], new QueryBudget())).results[0];
    expect(replay).toMatchObject({ opId: createWithList.opId, status: 'duplicate' });
    expect(await serverRecord('material', existing)).toEqual(beforeBlocked);
    const applied = await env.DB.prepare('SELECT COUNT(*) AS total FROM applied_ops WHERE op_id IN (?, ?, ?)')
      .bind(createWithList.opId, rename.opId, blockedUpdate.opId).first<{ total: number }>();
    expect(applied?.total).toBe(2);
  });

  it('en reader permite un patch ordinario con la lista intacta y bloquea cambiarla o retirarla', async () => {
    const client = await newClient();
    const device = deviceOf(client);
    const material = 'mat-copia-exacta';
    const create: Operation = {
      opId: 'op-crear-copia-exacta', deviceId: device.id, entity: 'material', entityId: material, kind: 'create',
      fields: materialFields({ name: 'Material con lista', presentations }), protocolVersion: PROTOCOL_VERSION,
    };
    expect((await push(env, device, [create], new QueryBudget())).results[0]).toMatchObject({ status: 'applied' });

    const unchangedUpdate: Operation = {
      opId: 'op-copia-exacta', deviceId: device.id, entity: 'material', entityId: material, kind: 'update',
      fields: { name: 'Material con lista editado', presentations }, protocolVersion: PROTOCOL_VERSION,
    };
    expect((await push(heldEnv, device, [unchangedUpdate], new QueryBudget())).results[0]).toMatchObject({ status: 'applied' });
    const saved = await serverRecord('material', material);
    expect(JSON.parse(String(saved!.fields))).toMatchObject({ name: 'Material con lista editado', presentations });

    const changed = JSON.stringify([{ ...JSON.parse(presentations)[0], label: 'Lista cambiada' }]);
    const changedUpdate: Operation = {
      opId: 'op-lista-cambiada', deviceId: device.id, entity: 'material', entityId: material, kind: 'update',
      fields: { presentations: changed }, protocolVersion: PROTOCOL_VERSION,
    };
    const removeUpdate: Operation = {
      opId: 'op-lista-retirada', deviceId: device.id, entity: 'material', entityId: material, kind: 'update',
      fields: { presentations: null }, protocolVersion: PROTOCOL_VERSION,
    };
    const blocked = (await push(heldEnv, device, [changedUpdate, removeUpdate], new QueryBudget())).results;
    expect(blocked.map(({ status, reason }) => ({ status, reason }))).toEqual([
      { status: 'invalid', reason: PRESENTATIONS_HOLD_REASON },
      { status: 'invalid', reason: PRESENTATIONS_HOLD_REASON },
    ]);
    expect(await serverRecord('material', material)).toEqual(saved);

    const legacyCreate: Operation = {
      opId: 'op-legado-lista-nula', deviceId: device.id, entity: 'material', entityId: 'mat-legado-nulo', kind: 'create',
      fields: materialFields({ name: 'Material legado con lista nula', presentations: null }), protocolVersion: PROTOCOL_VERSION,
    };
    expect((await push(heldEnv, device, [legacyCreate], new QueryBudget())).results[0]).toMatchObject({ status: 'applied' });
  });

  it('conserva una cola de precios protocolVersion 4 con el escritor apagado', async () => {
    const client = await device();
    const current = (await readLocal(client))!;
    const fields = pair('independent', '1.6');
    const queued: Operation = { ...legacyUpdate(client), protocolVersion: 4, baseRevision: current.revision, fields };
    const appliedResult = (await push(heldEnv, deviceOf(client), [queued], new QueryBudget())).results[0];
    expect(appliedResult).toMatchObject({ opId: queued.opId, status: 'applied' });
    const appliedRecord = await readServer();
    expect(JSON.parse(String(appliedRecord?.fields))).toMatchObject(fields);
    const replay = (await push(heldEnv, deviceOf(client), [queued], new QueryBudget())).results[0];
    expect(replay).toMatchObject({ opId: queued.opId, status: 'duplicate' });
    expect(await readServer()).toEqual(appliedRecord);
  });

  it('solo el valor exacto de HOLD_MATERIAL_PRESENTATIONS117 activa el hold', () => {
    expect(PROTOCOL_VERSION).toBe(7);
    expect(presentationWriterHeld(env)).toBe(false);
    expect(presentationWriterHeld({ ...env, HOLD_MATERIAL_PRESENTATIONS117: 'true' })).toBe(true);
    expect(presentationWriterHeld({ ...env, HOLD_MATERIAL_PRESENTATIONS117: 'false' })).toBe(false);
    expect(presentationWriterHeld({ ...env, HOLD_MATERIAL_PRESENTATIONS117: '1' })).toBe(false);
  });

  it('en fase reader solo bloquea hallazgos de presentaciones; el legado y lo no relacionado siguen', () => {
    const op = (entity: Operation['entity'], kind: Operation['kind'], fields: Fields): Operation => ({
      opId: crypto.randomUUID(), deviceId: 'dispositivo-ficticio', entity, entityId: 'registro-ficticio',
      kind, fields, protocolVersion: PROTOCOL_VERSION,
    });
    const changed = JSON.stringify([{ ...JSON.parse(presentations)[0], label: 'Lista cambiada' }]);
    expect(heldPresentationWrite(heldEnv, op('material', 'create', { presentations: presentations }), {})).toBe(true);
    expect(heldPresentationWrite(heldEnv, op('material', 'create', { presentations: null }), null)).toBe(false);
    expect(heldPresentationWrite(heldEnv, op('material', 'update', { presentations: presentations }), { presentations })).toBe(false);
    expect(heldPresentationWrite(heldEnv, op('material', 'update', { presentations: changed }), { presentations })).toBe(true);
    expect(heldPresentationWrite(heldEnv, op('material', 'update', { presentations: null }), { presentations })).toBe(true);
    expect(heldPresentationWrite(heldEnv, op('material', 'update', { presentations: presentations }), {})).toBe(true);
    expect(heldPresentationWrite(heldEnv, op('material', 'update', { presentations: null }), {})).toBe(false);
    expect(heldPresentationWrite(heldEnv, op('material', 'delete', {}), { presentations: presentations })).toBe(true);
    expect(heldPresentationWrite(heldEnv, op('material', 'update', { name: 'Legado' }), { presentations })).toBe(false);
    expect(heldPresentationWrite(heldEnv, op('material', 'create', { name: 'Legado' }), null)).toBe(false);
    expect(heldPresentationWrite(heldEnv, op('material', 'delete', {}), { name: 'Legado' })).toBe(false);
    expect(heldPresentationWrite(heldEnv, op('order', 'update', { paymentChecks117: '{}' }), {})).toBe(false);
    expect(heldPresentationWrite(heldEnv, op('payment', 'append', { reviewIssue117: 'otro' }), {})).toBe(false);
    expect(heldPresentationWrite(heldEnv, op('payment', 'append', { reverses: 'pago-1' }), {})).toBe(false);
    expect(heldPresentationWrite(heldEnv, op('payment', 'append', { replaces: 'pago-1' }), {})).toBe(false);
    expect(heldPresentationWrite(heldEnv, op('payment', 'append', { orderId: 'pedido-1', amountCents: 100 }), {})).toBe(false);
    expect(heldPresentationWrite(heldEnv, {
      ...op('order', 'create', {}),
      initialPayment: { id: 'pago-inicial', fields: { reviewIssue117: 'otro' } },
    }, null)).toBe(false);
    expect(heldPresentationWrite(heldEnv, op('client', 'accept_merge', { otherClientId: 'otro' }), {})).toBe(false);
    for (const entity of ['client', 'model', 'material'] as const) {
      expect(heldPresentationWrite(heldEnv, op(entity, 'update', { binnedAt117: '2026-11-13T18:00:00Z' }), {})).toBe(false);
      expect(heldPresentationWrite(heldEnv, op(entity, 'update', { binBatch117: 'lote-1' }), {})).toBe(false);
      expect(heldPapeleraWrite117(heldEnv, op(entity, 'update', { binnedAt117: '2026-11-13T18:00:00Z' }), {})).toBe(true);
      expect(heldPapeleraWrite117(heldEnv, op(entity, 'create', { binBatch117: 'lote-1' }), null)).toBe(true);
    }
    expect(heldPapeleraWrite117(heldEnv, op('material', 'update', { name: 'Legado' }), {})).toBe(false);
    expect(heldPapeleraWrite117(heldEnv, op('order', 'update', { state: 'pendiente_anticipo' }), { state: 'cancelado' })).toBe(true);
    expect(heldPapeleraWrite117(heldEnv, op('order', 'update', { state: 'cancelado' }), { state: 'cancelado' })).toBe(false);
    expect(PAPELERA_HOLD_REASON).toBe('papelera_en_pausa');
  });

  it('trata el shelf ausente como vacío: bloquea la primera fila de presentación y permite la legada', async () => {
    const client = await device();
    const deviceCtx = deviceOf(client);
    const before = await readServer();
    expect(before).not.toBeNull();
    const fields = JSON.parse(String(before!.fields)) as Fields;
    expect(fields.shelf117).toBeUndefined();
    const stock = (counts: Array<[number, string, number]>) => JSON.stringify({ v: 1, modes: [], counts, bought: [] });
    const firstPresentation = stock([[200, 'mat-shelf|tallo|pres-1', 7]]);
    const firstLegacy = stock([[100, 'mat-shelf|tallo', 5]]);
    const updateShelf = (targetEnv: Env, shelf117: string) =>
      push(targetEnv, deviceCtx, [{
        opId: crypto.randomUUID(), deviceId: deviceCtx.id, entity: 'setting', entityId: SETTING_ID, kind: 'update',
        fields: { shelf117 }, baseRevision: before!.revision, protocolVersion: PROTOCOL_VERSION,
      }], new QueryBudget());
    expect((await updateShelf(heldEnv, firstPresentation)).results[0])
      .toMatchObject({ status: 'invalid', reason: PRESENTATIONS_HOLD_REASON });
    expect(await readServer()).toEqual(before);
    expect(samePresentationStockRows117(undefined, firstPresentation)).toBe(false);
    expect((await updateShelf(heldEnv, firstLegacy)).results[0]).toMatchObject({ status: 'applied' });
    expect(JSON.parse(String((await readServer())!.fields)).shelf117).toBe(firstLegacy);
  });

  it('durante el hold permite shelf legado y conserva exactas las subfilas de presentación', async () => {
    const client = await device();
    const deviceCtx = deviceOf(client);
    const stock = (counts: Array<[number, string, number]>) => JSON.stringify({ v: 1, modes: [], counts, bought: [] });
    const legacyKey = 'mat-shelf|tallo';
    const presentationKey = 'mat-shelf|tallo|pres-1';
    const updateShelf = async (targetEnv: Env, shelf117: string, baseRevision: number) =>
      (await push(targetEnv, deviceCtx, [{
        opId: crypto.randomUUID(), deviceId: deviceCtx.id, entity: 'setting', entityId: SETTING_ID, kind: 'update',
        fields: { shelf117 }, baseRevision, protocolVersion: PROTOCOL_VERSION,
      }], new QueryBudget())).results[0];

    const initial = stock([[100, legacyKey, 5], [200, presentationKey, 7]]);
    const seeded = await updateShelf(env, initial, (await readServer())!.revision);
    expect(seeded).toMatchObject({ status: 'applied' });

    const saved = await readServer();
    const legacyEdit = stock([[100, legacyKey, 9], [200, presentationKey, 7], [300, 'otro|tallo', 2]]);
    expect(await updateShelf(heldEnv, legacyEdit, saved!.revision)).toMatchObject({ status: 'applied' });
    expect(JSON.parse(String((await readServer())!.fields)).shelf117).toBe(legacyEdit);
    expect(samePresentationStockRows117(initial, legacyEdit)).toBe(true);

    const current = await readServer();
    const blocked = [
      stock([[100, legacyKey, 9], [200, presentationKey, 8], [300, 'otro|tallo', 2]]),
      stock([[100, legacyKey, 9], [200, presentationKey, 7], [300, 'otro|tallo', 2], [400, 'mat-shelf|tallo|pres-2', 1]]),
      stock([[100, legacyKey, 9], [300, 'otro|tallo', 2]]),
    ];
    for (const shelf117 of blocked) {
      expect(await updateShelf(heldEnv, shelf117, current!.revision))
        .toMatchObject({ status: 'invalid', reason: PRESENTATIONS_HOLD_REASON });
      expect(await readServer()).toEqual(current);
    }
    expect(samePresentationStockRows117(initial, blocked[0])).toBe(false);
    expect(samePresentationStockRows117(initial, blocked[2])).toBe(false);
  });
});
