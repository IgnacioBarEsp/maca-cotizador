// Pérdidas al sincronizar, lado del Worker (revisión 2026-12-11, rama nube/sync-perdidas).
// Describe el comportamiento deseado y FALLA en main hasta corregirlo. Datos ficticios.
import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION, type EntityName, type Fields, type OperationKind } from '../../shared/src/protocol/types';
import { clientFields, newClient, quoteFields, type TestClient } from './helpers';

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

describe('pérdidas al sincronizar en el Worker (deben fallar hasta corregir)', () => {
  it('m5: no acepta una cotización cuya clienta ya fue borrada', async () => {
    // sync.ts no valida quote.clientId: el servidor guarda una cotización que apunta a una ficha borrada y el teléfono la
    // muestra sin clienta. Hallazgo m5 de la revisión de P-07.
    const client = await newClient();
    const clientId = crypto.randomUUID();
    expect(await pushOne(client, 'client', clientId, 'create', clientFields(client))).toMatchObject({ status: 'applied' });
    expect(await pushOne(client, 'client', clientId, 'delete', {}, 1)).toMatchObject({ status: 'applied' });

    const result = await pushOne(client, 'quote', crypto.randomUUID(), 'create', quoteFields(client, 1000, { clientId }));
    expect(result?.status).not.toBe('applied');
  });
});
