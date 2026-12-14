// Pérdidas al sincronizar, lado del Worker (revisión 2026-12-11; rehecho sobre main en nube/sync-perdidas-v2).
// Datos ficticios.
import { describe, expect, it } from 'vitest';
import { env } from 'cloudflare:test';
import { PROTOCOL_VERSION, type EntityName, type Fields, type OperationKind } from '../../shared/src/protocol/types';
import { clientFields, newClient, orderFields, quoteFields, serverRecord, type TestClient } from './helpers';

async function pushOne(client: TestClient, entity: EntityName, entityId: string, kind: OperationKind, fields: Fields, baseRevision = 0) {
  const response = await client.transport.push({
    protocolVersion: PROTOCOL_VERSION,
    epoch: client.link.epoch,
    ops: [{ opId: crypto.randomUUID(), deviceId: client.link.deviceId, protocolVersion: PROTOCOL_VERSION, entity, entityId, kind, fields, baseRevision, prevOpId: null }],
  });
  expect(response.status).toBe(200);
  if (!('results' in response.body)) throw new Error('El Worker no devolvió resultados de push.');
  const [result] = response.body.results;
  if (!result) throw new Error('El Worker omitió el resultado de la operación.');
  return result;
}

describe('pérdidas al sincronizar en el Worker', () => {
  it('m5: no acepta una cotización cuya clienta ya fue borrada', async () => {
    // sync.ts no valida quote.clientId: el servidor guarda una cotización que apunta a una ficha borrada y el teléfono la
    // muestra sin clienta. Hallazgo m5 de la revisión de P-07.
    const client = await newClient();
    const clientId = crypto.randomUUID();
    expect(await pushOne(client, 'client', clientId, 'create', clientFields(client))).toMatchObject({ status: 'applied' });
    expect(await pushOne(client, 'client', clientId, 'delete', {}, 1)).toMatchObject({ status: 'applied' });

    const result = await pushOne(client, 'quote', crypto.randomUUID(), 'create', quoteFields(client, 1000, { clientId }));
    expect(result).toMatchObject({ status: 'invalid', reason: 'bad_fields:clientId:borrada' });
  });

  it('m5: un cambio de cotización a una clienta borrada se rechaza; uno que conserva su clienta, no', async () => {
    const client = await newClient();
    const kept = crypto.randomUUID();
    const erased = crypto.randomUUID();
    for (const id of [kept, erased]) expect(await pushOne(client, 'client', id, 'create', clientFields(client))).toMatchObject({ status: 'applied' });
    const quoteId = crypto.randomUUID();
    expect(await pushOne(client, 'quote', quoteId, 'create', quoteFields(client, 1000, { clientId: kept }))).toMatchObject({ status: 'applied' });
    expect(await pushOne(client, 'client', erased, 'delete', {}, 1)).toMatchObject({ status: 'applied' });

    expect(await pushOne(client, 'quote', quoteId, 'update', { clientId: erased }, 1)).toMatchObject({ status: 'invalid', reason: 'bad_fields:clientId:borrada' });
    expect(await pushOne(client, 'client', kept, 'delete', {}, 1)).toMatchObject({ status: 'invalid', reason: 'bad_fields:clientId:en_uso', record: { deleted: false } });
    expect(await pushOne(client, 'quote', quoteId, 'update', { title: 'Ramo ficticio editado' }, 1)).toMatchObject({ status: 'applied' });
  });

  it('m5: dos teléfonos no pueden borrar una ficha y dejar una cotización viva que la nombra', async () => {
    const offline = await newClient();
    const writer = await newClient();
    const clientId = crypto.randomUUID();
    const quoteId = crypto.randomUUID();
    expect(await pushOne(offline, 'client', clientId, 'create', clientFields(offline))).toMatchObject({ status: 'applied' });
    const [deletion, quote] = await Promise.all([
      pushOne(offline, 'client', clientId, 'delete', {}, 1),
      pushOne(writer, 'quote', quoteId, 'create', quoteFields(writer, 1000, { clientId })),
    ]);
    if (quote.status === 'applied') {
      expect(deletion).toMatchObject({ status: 'invalid', reason: 'bad_fields:clientId:en_uso', record: { deleted: false } });
      const { keys } = await env.KV.list({ prefix: 'erasure/' });
      expect(keys.some(({ name }) => name.endsWith(`-${deletion.opId}`))).toBe(false);
    } else {
      expect(deletion).toMatchObject({ status: 'applied', record: { deleted: true } });
      expect(quote).toMatchObject({ status: 'invalid', reason: 'bad_fields:clientId:borrada' });
      expect(await serverRecord('quote', quoteId)).toBeNull();
    }
  });

  it('m5: un pedido vivo impide borrar la ficha aunque se haya borrado su cotización', async () => {
    const client = await newClient();
    const clientId = crypto.randomUUID();
    const quoteId = crypto.randomUUID();
    const orderId = crypto.randomUUID();
    expect(await pushOne(client, 'client', clientId, 'create', clientFields(client))).toMatchObject({ status: 'applied' });
    const counter = quoteFields(client, 1000, { entry: 'mostrador', status: 'aceptada', acceptedAt: '2026-11-13T18:00:00Z', clientId });
    const response = await client.transport.push({
      protocolVersion: PROTOCOL_VERSION,
      epoch: client.link.epoch,
      ops: [{
        opId: crypto.randomUUID(), deviceId: client.link.deviceId, protocolVersion: PROTOCOL_VERSION, entity: 'order', entityId: orderId,
        kind: 'create', fields: orderFields(client, quoteId, counter, { folio: `${client.link.deviceCode}-0001` }), baseRevision: 0, prevOpId: null,
        counterQuote: { fields: counter, baseRevision: 0 },
      }],
    });
    expect(response.body).toMatchObject({ results: [{ status: 'applied' }] });
    expect(await pushOne(client, 'quote', quoteId, 'delete', {}, 1)).toMatchObject({ status: 'applied' });
    expect(await pushOne(client, 'client', clientId, 'delete', {}, 1)).toMatchObject({ status: 'invalid', reason: 'bad_fields:clientId:en_uso', record: { deleted: false } });
    expect(await pushOne(client, 'order', orderId, 'delete', {}, 1)).toMatchObject({ status: 'applied' });
    expect(await pushOne(client, 'client', clientId, 'delete', {}, 1)).toMatchObject({ status: 'applied', record: { deleted: true } });
  });

  it('m5: una venta en tienda no crea una cotización de una clienta borrada', async () => {
    const client = await newClient();
    const clientId = crypto.randomUUID();
    expect(await pushOne(client, 'client', clientId, 'create', clientFields(client))).toMatchObject({ status: 'applied' });
    expect(await pushOne(client, 'client', clientId, 'delete', {}, 1)).toMatchObject({ status: 'applied' });
    const counter = quoteFields(client, 1000, { entry: 'mostrador', status: 'aceptada', acceptedAt: '2026-11-13T18:00:00Z', clientId });
    const quoteId = crypto.randomUUID();
    const orderId = crypto.randomUUID();
    const response = await client.transport.push({
      protocolVersion: PROTOCOL_VERSION,
      epoch: client.link.epoch,
      ops: [{
        opId: crypto.randomUUID(), deviceId: client.link.deviceId, protocolVersion: PROTOCOL_VERSION, entity: 'order', entityId: orderId,
        kind: 'create', fields: orderFields(client, quoteId, counter, { folio: `${client.link.deviceCode}-0001` }), baseRevision: 0, prevOpId: null,
        counterQuote: { fields: counter, baseRevision: 0 },
      }],
    });
    if (!('results' in response.body)) throw new Error('El Worker no devolvió resultados de push.');
    expect(response.body.results[0]).toMatchObject({ status: 'invalid', reason: 'bad_fields:clientId:borrada' });
  });
});
