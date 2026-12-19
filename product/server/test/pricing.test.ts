import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../shared/src/domain/seed';
import { validateRecord } from '../../shared/src/domain/dictionary';
import { initializePrices } from '../../shared/src/domain/workshop-pricing';
import { PROTOCOL_VERSION, type Fields, type Operation, type PushResponse } from '../../shared/src/protocol/types';
import { newClient, serverRecord, type TestClient } from './helpers';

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

describe('configuración de precios en el Worker v3', () => {
  it('acepta una edición de precios en cola creada con protocolVersion 3', async () => {
    const client = await device();
    const current = (await readLocal(client))!;
    const fields = pair('percentage', '1.6');
    const queued: Operation = { ...legacyUpdate(client), protocolVersion: 3, baseRevision: current.revision, fields };
    const response = await send(client, [queued]);
    expect((response.body as PushResponse).results[0]).toMatchObject({ status: 'applied' });
    expect(JSON.parse(String((await readServer())?.fields))).toMatchObject(fields);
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
    for (const version of [1, 2]) {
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
