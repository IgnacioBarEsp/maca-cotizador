import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../shared/src/domain/seed';
import { initializePrices } from '../../shared/src/domain/workshop-pricing';
import { NetworkError, SyncEngine, type Transport } from '../../shared/src/protocol/index';
import {
  PROTOCOL_VERSION,
  type Fields,
  type Operation,
  type PushRequest,
  type PushResponse,
} from '../../shared/src/protocol/types';
import { QueryBudget } from '../src/db-budget';
import type { Env } from '../src/env';
import { presentationWriterHeld, push } from '../src/sync';
import { acceptedQuote, deviceOf, materialFields, newClient, orderFields, quoteFields, serverRecord, type TestClient } from './helpers';

const seed = initializePrices(JSON.parse(String(SEED_SETTINGS.factors)));
const pair = (mode: 'percentage' | 'independent' = 'percentage', multiplier = '1.6'): Fields => ({
  pricingMode: mode,
  factors: JSON.stringify(seed.map((price) => price.id === 'f80' ? { ...price, multiplier, isPromo: true } : price)),
});
const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

async function syncedClient(): Promise<TestClient> {
  const client = await newClient();
  expect((await client.engine.sync()).state).toBe('synced');
  return client;
}

function send(targetEnv: Env, client: TestClient, ops: Operation[]) {
  return push(targetEnv, deviceOf(client), ops, new QueryBudget());
}

describe('#628 contrato de transporte p6', () => {
  it('rechaza push y pull p5 con 426 y minProtocolVersion 7 antes de escribir o transferir', async () => {
    expect(PROTOCOL_VERSION).toBe(7);
    const client = await syncedClient();
    const before = await serverRecord('setting', SETTING_ID);
    expect(before).not.toBeNull();
    const material = id('mat');
    const priceP5: Operation = {
      opId: id('op-p5-precio'),
      deviceId: client.link.deviceId,
      entity: 'setting',
      entityId: SETTING_ID,
      kind: 'update',
      fields: pair('independent', '1.6'),
      baseRevision: before!.revision,
      protocolVersion: 5,
    };
    const legacyP5: Operation = {
      opId: id('op-p5-legado'),
      deviceId: client.link.deviceId,
      entity: 'material',
      entityId: material,
      kind: 'create',
      fields: materialFields({ name: 'Material legado p5 rechazado' }),
      protocolVersion: 5,
    };
    const expected = {
      status: 426,
      body: { error: 'protocol_unsupported', minProtocolVersion: PROTOCOL_VERSION },
    };

    expect(await client.transport.push({
      protocolVersion: 5,
      epoch: client.link.epoch,
      ops: [priceP5, legacyP5],
    })).toEqual(expected);
    expect(await serverRecord('setting', SETTING_ID)).toEqual(before);
    expect(await serverRecord('material', material)).toBeNull();
    expect(await env.DB.prepare('SELECT COUNT(*) AS total FROM applied_ops WHERE op_id IN (?, ?)')
      .bind(priceP5.opId, legacyP5.opId).first<{ total: number }>()).toEqual({ total: 0 });

    client.transport.pullVersion = 5;
    const pull = await client.transport.pull(0, client.link.epoch);
    expect(pull).toEqual(expected);
    expect(pull.body).not.toHaveProperty('records');
    expect(await serverRecord('setting', SETTING_ID)).toEqual(before);
  });

  it('rechaza push y pull p6 con 426 y minProtocolVersion 7 antes de escribir o transferir', async () => {
    const client = await syncedClient();
    const quoteId = id('cotizacion-p6-rechazada');
    const quoteP6: Operation = {
      opId: id('op-p6-cotizacion-rechazada'),
      deviceId: client.link.deviceId,
      entity: 'quote',
      entityId: quoteId,
      kind: 'create',
      fields: quoteFields(client, 1000, { clientId: 'cliente-ficticio' }),
      baseRevision: 0,
      prevOpId: null,
      protocolVersion: 6,
    };
    const expected = {
      status: 426,
      body: { error: 'protocol_unsupported', minProtocolVersion: PROTOCOL_VERSION },
    };

    expect(await client.transport.push({
      protocolVersion: 6,
      epoch: client.link.epoch,
      ops: [quoteP6],
    })).toEqual(expected);
    expect(await serverRecord('quote', quoteId)).toBeNull();
    expect(await env.DB.prepare('SELECT COUNT(*) AS total FROM applied_ops WHERE op_id = ?')
      .bind(quoteP6.opId).first<{ total: number }>()).toEqual({ total: 0 });

    client.transport.pullVersion = 6;
    const pull = await client.transport.pull(0, client.link.epoch);
    expect(pull).toEqual(expected);
    expect(pull.body).not.toHaveProperty('records');
  });

  it('transmite en sobre p7 una cola p5 de precio y legado sin alterarla, la aplica una vez y la reconoce en replay', async () => {
    const client = await syncedClient();
    const setting = (await client.store.getRecord('setting', SETTING_ID))!;
    const priceP5: Operation = {
      opId: id('op-p5-precio'),
      deviceId: client.link.deviceId,
      entity: 'setting',
      entityId: SETTING_ID,
      kind: 'update',
      fields: pair('independent', '1.6'),
      baseRevision: setting.revision,
      protocolVersion: 5,
    };
    await client.store.saveLocalMutation({ ...setting, fields: { ...setting.fields, ...priceP5.fields } }, priceP5);
    const material = id('mat');
    const legacyP5: Operation = {
      opId: id('op-p5-legado'),
      deviceId: client.link.deviceId,
      entity: 'material',
      entityId: material,
      kind: 'create',
      fields: materialFields({ name: 'Material legado p5 en sobre p7' }),
      protocolVersion: 5,
    };
    await client.store.saveLocalMutation({
      entity: 'material',
      id: material,
      revision: 0,
      lastOpId: null,
      updatedBy: client.link.deviceCode,
      seq: 0,
      deleted: false,
      fields: { ...legacyP5.fields },
    }, legacyP5);

    const requests: PushRequest[] = [];
    const responses: PushResponse[] = [];
    let dropFirstResponse = true;
    const transport: Transport = {
      async push(request) {
        requests.push(request);
        const response = await client.transport.push(request);
        if (response.status === 200) responses.push(response.body as PushResponse);
        if (dropFirstResponse) {
          dropFirstResponse = false;
          throw new NetworkError();
        }
        return response;
      },
      pull: (cursor, epoch, receipts) => client.transport.pull(cursor, epoch, receipts),
    };
    const engine = new SyncEngine(
      client.store,
      transport,
      { deviceId: client.link.deviceId, deviceCode: client.link.deviceCode },
      () => crypto.randomUUID(),
    );

    expect(await engine.sync()).toMatchObject({ state: 'offline', pending: 2 });
    expect(await engine.sync()).toMatchObject({ state: 'synced', pending: 0, conflicts: 0, failed: 0 });

    expect(requests).toHaveLength(2);
    for (const request of requests) {
      expect(request.protocolVersion).toBe(7);
      expect(request.epoch).toBe(client.link.epoch);
      expect(request.ops).toEqual([priceP5, legacyP5]);
      expect(request.ops[0]).toMatchObject({
        opId: priceP5.opId,
        protocolVersion: 5,
        baseRevision: setting.revision,
        fields: priceP5.fields,
      });
      expect(request.ops[1]).toMatchObject({
        opId: legacyP5.opId,
        protocolVersion: 5,
        fields: legacyP5.fields,
      });
    }
    expect(responses).toHaveLength(2);
    expect(responses[0]!.results).toEqual([
      expect.objectContaining({ opId: priceP5.opId, status: 'applied' }),
      expect.objectContaining({ opId: legacyP5.opId, status: 'applied' }),
    ]);
    expect(responses[1]!.results).toEqual([
      expect.objectContaining({ opId: priceP5.opId, status: 'duplicate' }),
      expect.objectContaining({ opId: legacyP5.opId, status: 'duplicate' }),
    ]);
    expect(await client.store.listPending()).toEqual([]);
    expect(JSON.parse(String((await serverRecord('setting', SETTING_ID))?.fields))).toMatchObject(priceP5.fields);
    expect(JSON.parse(String((await serverRecord('material', material))?.fields))).toMatchObject(legacyP5.fields);
    expect(await env.DB.prepare('SELECT COUNT(*) AS total FROM applied_ops WHERE op_id IN (?, ?)')
      .bind(priceP5.opId, legacyP5.opId).first<{ total: number }>()).toEqual({ total: 2 });
  });

  it('transmite en sobre p7 una cola p6 de cotización sin alterar su identidad, época y revisión, y la reconoce en replay', async () => {
    const client = await syncedClient();
    const quoteId = id('cotizacion-p6');
    const fields = quoteFields(client, 1000, { clientId: 'cliente-ficticio' });
    const queuedP6: Operation = {
      opId: id('op-p6-cotizacion'),
      deviceId: client.link.deviceId,
      entity: 'quote',
      entityId: quoteId,
      kind: 'create',
      fields,
      baseRevision: 0,
      prevOpId: null,
      protocolVersion: 6,
    };
    await client.store.saveLocalMutation({
      entity: 'quote',
      id: quoteId,
      revision: 0,
      lastOpId: null,
      updatedBy: client.link.deviceCode,
      seq: 0,
      deleted: false,
      fields: { ...fields },
    }, queuedP6);

    const requests: PushRequest[] = [];
    client.transport.tamper = (request) => {
      requests.push(request);
      return request;
    };
    expect(await client.engine.sync()).toMatchObject({ state: 'synced', pushed: 1, pending: 0 });
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      protocolVersion: 7,
      epoch: client.link.epoch,
      ops: [queuedP6],
    });
    expect(requests[0]!.ops[0]).toMatchObject({
      opId: queuedP6.opId,
      protocolVersion: 6,
      baseRevision: 0,
      prevOpId: null,
      fields,
    });
    expect(await client.store.listPending()).toEqual([]);
    const applied = await serverRecord('quote', quoteId);
    expect(JSON.parse(String(applied?.fields))).toMatchObject(fields);
    expect(await env.DB.prepare('SELECT COUNT(*) AS total FROM applied_ops WHERE op_id = ?')
      .bind(queuedP6.opId).first<{ total: number }>()).toEqual({ total: 1 });

    const replay = await client.transport.push({
      protocolVersion: PROTOCOL_VERSION,
      epoch: client.link.epoch,
      ops: [queuedP6],
    });
    expect(replay).toMatchObject({
      status: 200,
      body: { results: [{ opId: queuedP6.opId, status: 'duplicate' }] },
    });
    expect(await serverRecord('quote', quoteId)).toEqual(applied);
  });

  it('acepta bajo sobre p7 una operación p6 de pedido y la reconoce en replay', async () => {
    const client = await syncedClient();
    const quoteId = id('cotizacion-p6-pedido');
    const accepted = await acceptedQuote(client, quoteId);
    expect(await client.engine.sync()).toMatchObject({ state: 'synced', failed: 0, conflicts: 0 });
    const orderId = id('pedido-p6');
    const createP6: Operation = {
      opId: id('op-p6-pedido'),
      deviceId: client.link.deviceId,
      entity: 'order',
      entityId: orderId,
      kind: 'create',
      fields: orderFields(client, quoteId, accepted, { folio: `${client.link.deviceCode}-0001` }),
      baseRevision: 0,
      prevOpId: null,
      protocolVersion: 6,
    };
    const sent = await client.transport.push({
      protocolVersion: PROTOCOL_VERSION,
      epoch: client.link.epoch,
      ops: [createP6],
    });
    expect(sent).toMatchObject({
      status: 200,
      body: { results: [{ opId: createP6.opId, status: 'applied' }] },
    });
    const applied = await serverRecord('order', orderId);
    expect(applied).not.toBeNull();
    const replay = await client.transport.push({
      protocolVersion: PROTOCOL_VERSION,
      epoch: client.link.epoch,
      ops: [createP6],
    });
    expect(replay).toMatchObject({
      status: 200,
      body: { results: [{ opId: createP6.opId, status: 'duplicate' }] },
    });
    expect(await serverRecord('order', orderId)).toEqual(applied);
    expect(await env.DB.prepare('SELECT COUNT(*) AS total FROM applied_ops WHERE op_id = ?')
      .bind(createP6.opId).first<{ total: number }>()).toEqual({ total: 1 });
  });

  it('con pedidos pausados en p6 mantiene Presentaciones activa', async () => {
    const pausedEnv: Env = {
      ...env,
      ORDER_EXTENSIONS117_ENABLED: 'false',
      HOLD_MATERIAL_PRESENTATIONS117: 'false',
    };
    expect(presentationWriterHeld(pausedEnv)).toBe(false);
    const client = await syncedClient();
    const material = id('mat');
    const presentations = JSON.stringify([{
      id: 'previa-p6',
      label: 'Lista previa p6',
      active: true,
      unitsPerPackage: 1,
      packagePriceCents: 1200,
    }]);
    const create: Operation = {
      opId: id('op-p6-presentaciones'),
      deviceId: client.link.deviceId,
      entity: 'material',
      entityId: material,
      kind: 'create',
      fields: materialFields({ name: 'Material p6 pausado', presentations }),
      protocolVersion: 6,
    };
    expect((await send(pausedEnv, client, [create])).results[0]).toMatchObject({ opId: create.opId, status: 'applied' });

    const changed = JSON.stringify([{
      id: 'previa-p6',
      label: 'Lista actualizada p6',
      active: true,
      unitsPerPackage: 1,
      packagePriceCents: 1400,
    }]);
    const update: Operation = {
      opId: id('op-p6-presentaciones-edicion'),
      deviceId: client.link.deviceId,
      entity: 'material',
      entityId: material,
      kind: 'update',
      fields: { presentations: changed },
      baseRevision: 1,
      protocolVersion: 6,
    };
    expect((await send(pausedEnv, client, [update])).results[0]).toMatchObject({ opId: update.opId, status: 'applied' });
    const stored = JSON.parse(String((await serverRecord('material', material))?.fields)) as Fields;
    expect(JSON.parse(String(stored.presentations))).toEqual(JSON.parse(changed));
  });
});
