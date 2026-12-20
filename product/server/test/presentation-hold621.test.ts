import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../shared/src/domain/seed';
import { initializePrices } from '../../shared/src/domain/workshop-pricing';
import { PRESENTATIONS_HOLD_REASON, PROTOCOL_VERSION, type Fields, type Operation, type PushResponse } from '../../shared/src/protocol/types';
import { QueryBudget } from '../src/db-budget';
import type { Env } from '../src/env';
import {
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
const heldEnv: Env = { ...env, HOLD_MATERIAL_PRESENTATIONS117: 'true' };
const presentations = JSON.stringify([{ id: 'previa', label: 'Lista previa', active: true, unitsPerPackage: 1, packagePriceCents: 1200 }]);
const stock = (counts: Array<[number, string, number]>) => JSON.stringify({ v: 1, modes: [], counts, bought: [] });

async function device() {
  const client = await newClient();
  await client.engine.sync();
  return client;
}

function send(targetEnv: Env, client: TestClient, ops: Operation[]) {
  return push(targetEnv, deviceOf(client), ops, new QueryBudget());
}

describe('#621 fase viva tras corte: hold de presentaciones #615 sobre protocolo v5', () => {
  it('solo el valor exacto de HOLD_MATERIAL_PRESENTATIONS117 activa el hold', () => {
    expect(PROTOCOL_VERSION).toBe(5);
    expect(presentationWriterHeld(env)).toBe(false);
    expect(presentationWriterHeld({ ...env, HOLD_MATERIAL_PRESENTATIONS117: 'true' })).toBe(true);
    expect(presentationWriterHeld({ ...env, HOLD_MATERIAL_PRESENTATIONS117: 'false' })).toBe(false);
    expect(presentationWriterHeld({ ...env, HOLD_MATERIAL_PRESENTATIONS117: '1' })).toBe(false);
  });

  it('con hold bloquea listas nuevas, retirar, borrar y claves de presentación; legado y replay siguen', async () => {
    const client = await newClient();
    const deviceId = deviceOf(client).id;
    const existing = 'mat-previa';
    const createWithList: Operation = {
      opId: 'op-previa-lista', deviceId, entity: 'material', entityId: existing, kind: 'create',
      fields: materialFields({ name: 'Material previo', presentations }), protocolVersion: PROTOCOL_VERSION,
    };
    expect((await send(env, client, [createWithList])).results[0]).toMatchObject({ status: 'applied' });
    expect(JSON.parse(String((await serverRecord('material', existing))!.fields)).presentations).toBe(presentations);

    const legacy = 'mat-legado';
    const createLegacy: Operation = {
      opId: 'op-legado', deviceId, entity: 'material', entityId: legacy, kind: 'create',
      fields: materialFields({ name: 'Material legado sin lista' }), protocolVersion: PROTOCOL_VERSION,
    };
    expect((await send(heldEnv, client, [createLegacy])).results[0]).toMatchObject({ status: 'applied' });

    const unchangedUpdate: Operation = {
      opId: 'op-copia-exacta', deviceId, entity: 'material', entityId: existing, kind: 'update',
      fields: { name: 'Material previo editado', presentations }, protocolVersion: PROTOCOL_VERSION,
    };
    expect((await send(heldEnv, client, [unchangedUpdate])).results[0]).toMatchObject({ status: 'applied' });
    const beforeBlocked = await serverRecord('material', existing);
    expect(JSON.parse(String(beforeBlocked!.fields))).toMatchObject({ name: 'Material previo editado', presentations });

    const changed = JSON.stringify([{ ...JSON.parse(presentations)[0], label: 'No debe entrar' }]);
    const blocked: Operation[] = [
      {
        opId: 'op-bloqueada-edicion', deviceId, entity: 'material', entityId: existing, kind: 'update',
        fields: { presentations: changed }, protocolVersion: PROTOCOL_VERSION,
      },
      {
        opId: 'op-bloqueada-retirar', deviceId, entity: 'material', entityId: existing, kind: 'update',
        fields: { presentations: null }, protocolVersion: PROTOCOL_VERSION,
      },
      {
        opId: 'op-bloqueada-creacion', deviceId, entity: 'material', entityId: 'mat-nueva', kind: 'create',
        fields: materialFields({ name: 'Material nuevo', presentations }), protocolVersion: PROTOCOL_VERSION,
      },
      {
        opId: 'op-bloqueado-borrado', deviceId, entity: 'material', entityId: existing, kind: 'delete',
        fields: {}, protocolVersion: PROTOCOL_VERSION,
      },
    ];
    const firstBlocked = (await send(heldEnv, client, blocked)).results;
    expect(firstBlocked.map(({ status, reason }) => ({ status, reason }))).toEqual([
      { status: 'invalid', reason: PRESENTATIONS_HOLD_REASON },
      { status: 'invalid', reason: PRESENTATIONS_HOLD_REASON },
      { status: 'invalid', reason: PRESENTATIONS_HOLD_REASON },
      { status: 'invalid', reason: PRESENTATIONS_HOLD_REASON },
    ]);
    expect(await serverRecord('material', existing)).toEqual(beforeBlocked);
    expect(await serverRecord('material', 'mat-nueva')).toBeNull();

    const deleteLegacy: Operation = {
      opId: 'op-borrar-legado', deviceId, entity: 'material', entityId: legacy, kind: 'delete',
      fields: {}, protocolVersion: PROTOCOL_VERSION,
    };
    expect((await send(heldEnv, client, [deleteLegacy])).results[0]).toMatchObject({ status: 'applied' });
    expect((await serverRecord('material', legacy))?.deleted_at).not.toBeNull();

    const replay = (await send(heldEnv, client, [createWithList])).results[0];
    expect(replay).toMatchObject({ opId: createWithList.opId, status: 'duplicate' });
    expect(await serverRecord('material', existing)).toEqual(beforeBlocked);
    const applied = await env.DB.prepare('SELECT COUNT(*) AS total FROM applied_ops WHERE op_id IN (?, ?, ?)')
      .bind(createWithList.opId, unchangedUpdate.opId, blocked[0]!.opId).first<{ total: number }>();
    expect(applied?.total).toBe(2);
  });

  it('rechaza con 426 un sobre de protocolo 4 sin escribir en D1', async () => {
    const client = await device();
    const before = await serverRecord('setting', SETTING_ID);
    expect(before).not.toBeNull();
    const current = (await client.store.getRecord('setting', SETTING_ID))!;
    const legacyP4: Operation = {
      opId: crypto.randomUUID(), entity: 'setting', entityId: SETTING_ID, kind: 'update',
      deviceId: client.link.deviceId, protocolVersion: 4, baseRevision: current.revision,
      fields: pair('percentage', '1.7'),
    };
    const rejected = await client.transport.push({
      protocolVersion: 4, epoch: client.link.epoch, ops: [legacyP4],
    });
    expect(rejected).toMatchObject({
      status: 426, body: { error: 'protocol_unsupported', minProtocolVersion: PROTOCOL_VERSION },
    });
    expect(await serverRecord('setting', SETTING_ID)).toEqual(before);
    const applied = await env.DB.prepare('SELECT COUNT(*) AS total FROM applied_ops WHERE op_id = ?')
      .bind(legacyP4.opId).first<{ total: number }>();
    expect(applied?.total).toBe(0);
  });

  it('conserva en sobre 5 una operación creada con protocolVersion 4, sus campos y su replay', async () => {
    const client = await device();
    const current = (await client.store.getRecord('setting', SETTING_ID))!;
    const fields = pair('independent', '1.6');
    const legacyP4: Operation = {
      opId: crypto.randomUUID(), entity: 'setting', entityId: SETTING_ID, kind: 'update',
      deviceId: client.link.deviceId, protocolVersion: 4, baseRevision: current.revision, fields,
    };
    const accepted = await client.transport.push({
      protocolVersion: PROTOCOL_VERSION, epoch: client.link.epoch, ops: [legacyP4],
    });
    expect((accepted.body as PushResponse).results[0]).toMatchObject({ opId: legacyP4.opId, status: 'applied' });
    const appliedRecord = await serverRecord('setting', SETTING_ID);
    expect(JSON.parse(String(appliedRecord?.fields))).toMatchObject(fields);
    const replay = await client.transport.push({
      protocolVersion: PROTOCOL_VERSION, epoch: client.link.epoch, ops: [legacyP4],
    });
    expect((replay.body as PushResponse).results[0]).toMatchObject({ opId: legacyP4.opId, status: 'duplicate' });
    expect(await serverRecord('setting', SETTING_ID)).toEqual(appliedRecord);
    const applied = await env.DB.prepare('SELECT COUNT(*) AS total FROM applied_ops WHERE op_id = ?')
      .bind(legacyP4.opId).first<{ total: number }>();
    expect(applied?.total).toBe(1);
  });

  it('conserva en D1 una cola de precios protocolVersion 4 con el hold activo y su replay', async () => {
    const client = await device();
    const current = (await client.store.getRecord('setting', SETTING_ID))!;
    const base = {
      opId: crypto.randomUUID(), entity: 'setting' as const, entityId: SETTING_ID, kind: 'update' as const,
      deviceId: client.link.deviceId, protocolVersion: 4,
    };
    const fields = pair('independent', '1.6');
    const queued: Operation = { ...base, baseRevision: current.revision, fields };
    expect((await send(heldEnv, client, [queued])).results[0]).toMatchObject({ opId: queued.opId, status: 'applied' });
    const appliedRecord = await serverRecord('setting', SETTING_ID);
    expect(JSON.parse(String(appliedRecord?.fields))).toMatchObject(fields);
    expect((await send(heldEnv, client, [queued])).results[0]).toMatchObject({ opId: queued.opId, status: 'duplicate' });
    expect(await serverRecord('setting', SETTING_ID)).toEqual(appliedRecord);
  });

  it('trata el shelf ausente como vacío: bloquea la primera fila de presentación y permite la legada', async () => {
    const client = await device();
    const before = await serverRecord('setting', SETTING_ID);
    expect(before).not.toBeNull();
    const fields = JSON.parse(String(before!.fields)) as Fields;
    expect(fields.shelf117).toBeUndefined();
    const updateShelf = (targetEnv: Env, shelf117: string, baseRevision: number) => send(targetEnv, client, [{
      opId: crypto.randomUUID(), deviceId: client.link.deviceId, entity: 'setting', entityId: SETTING_ID, kind: 'update',
      fields: { shelf117 }, baseRevision, protocolVersion: PROTOCOL_VERSION,
    }]);
    const firstPresentation = stock([[200, 'mat-shelf|tallo|pres-1', 7]]);
    const firstLegacy = stock([[100, 'mat-shelf|tallo', 5]]);
    expect((await updateShelf(heldEnv, firstPresentation, before!.revision)).results[0])
      .toMatchObject({ status: 'invalid', reason: PRESENTATIONS_HOLD_REASON });
    expect(await serverRecord('setting', SETTING_ID)).toEqual(before);
    expect(samePresentationStockRows117(undefined, firstPresentation)).toBe(false);
    expect((await updateShelf(heldEnv, firstLegacy, before!.revision)).results[0]).toMatchObject({ status: 'applied' });
    const saved = await serverRecord('setting', SETTING_ID);
    expect(JSON.parse(String(saved!.fields)).shelf117).toBe(firstLegacy);
    const op = (fields: Fields): Operation => ({
      opId: crypto.randomUUID(), deviceId: client.link.deviceId, entity: 'material', entityId: 'mat-ficticio',
      kind: 'update', fields, protocolVersion: PROTOCOL_VERSION,
    });
    expect(heldPresentationWrite(heldEnv, op({ name: 'Legado' }), { presentations })).toBe(false);
    expect(heldPresentationWrite(heldEnv, op({ presentations: null }), { presentations })).toBe(true);
  });
});
