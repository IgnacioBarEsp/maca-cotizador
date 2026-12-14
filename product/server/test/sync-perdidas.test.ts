// Pérdidas al sincronizar, lado del Worker (revisión 2026-12-11; rehecho sobre main en nube/sync-perdidas-v2).
// Datos ficticios.
import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION, type EntityName, type Fields, type OperationKind } from '../../shared/src/protocol/types';
import { clientFields, newClient, orderFields, quoteFields, type TestClient } from './helpers';

async function pushOne(client: TestClient, entity: EntityName, entityId: string, kind: OperationKind, fields: Fields, baseRevision = 0) {
  const response = await client.transport.push({
    protocolVersion: PROTOCOL_VERSION,
    epoch: client.link.epoch,
    ops: [{ opId: crypto.randomUUID(), deviceId: client.link.deviceId, protocolVersion: PROTOCOL_VERSION, entity, entityId, kind, fields, baseRevision, prevOpId: null }],
  });
  expect(response.status).toBe(200);
  if (!('results' in response.body)) throw new Error('El Worker no devolvió resultados de push.');
  return response.body.results[0];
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
    // La clienta que ya tenía no se vuelve a revisar: borrarla después no bloquea editar el título.
    expect(await pushOne(client, 'client', kept, 'delete', {}, 1)).toMatchObject({ status: 'applied' });
    expect(await pushOne(client, 'quote', quoteId, 'update', { title: 'Ramo ficticio editado' }, 1)).toMatchObject({ status: 'applied' });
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
