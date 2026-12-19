import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { SETTING_ID } from '../../shared/src/domain/seed';
import { PROTOCOL_VERSION, type EntityName, type Fields, type OperationKind } from '../../shared/src/protocol/types';
import { newClient, quoteFields, serverRecord, type TestClient } from './helpers';

const imageKey = () => crypto.randomUUID().replaceAll('-', '');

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

describe('Mi página rechaza fotos de referencia (#565)', () => {
  it('rechaza una llave de imageKeys de una cotización en Nosotras, una reseña o una entrada del blog', async () => {
    const client = await newClient();
    const k = imageKey();
    const k2 = imageKey();
    const quoteId = crypto.randomUUID();
    expect(await pushOne(client, 'quote', quoteId, 'create', quoteFields(client, 1000, { imageKeys: JSON.stringify([k]) })))
      .toMatchObject({ status: 'applied' });

    const initial = (await serverRecord('setting', SETTING_ID))!;
    const initialRevision = initial.revision;
    const page = (patch: object) => ({ page117: JSON.stringify(patch) });

    expect(await pushOne(client, 'setting', SETTING_ID, 'update', page({ prices: 'off', nosotras: { 'las-dos': k } }), initialRevision))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:page117:referencia', record: { revision: initialRevision } });
    const unchanged = (await serverRecord('setting', SETTING_ID))!;
    expect(unchanged.revision).toBe(initialRevision);
    expect(JSON.parse(unchanged.fields) as Fields).not.toHaveProperty('page117');

    expect(await pushOne(client, 'setting', SETTING_ID, 'update', page({ prices: 'off', nosotras: { 'las-dos': k2 } }), initialRevision))
      .toMatchObject({ status: 'applied', record: { revision: initialRevision + 1 } });

    expect(await pushOne(client, 'setting', SETTING_ID, 'update',
      page({ prices: 'off', reviews: [{ id: 'r1', key: k, alt: 'Reseña ficticia', visible: true }] }), initialRevision + 1))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:page117:referencia', record: { revision: initialRevision + 1 } });

    expect(await pushOne(client, 'setting', SETTING_ID, 'update', {
      pagePosts117: JSON.stringify([{ id: 'b1', kind: 'blog', title: 'Nota ficticia', date: '2026-12-18', photoKey: k, visible: true }]),
    }, initialRevision + 1)).toMatchObject({ status: 'invalid', reason: 'bad_fields:page117:referencia', record: { revision: initialRevision + 1 } });

    // La cotización sigue viva y el registro del ajuste conserva la última escritura válida.
    expect(await serverRecord('quote', quoteId)).toMatchObject({ deleted_at: null });
    expect(JSON.parse((await serverRecord('setting', SETTING_ID))!.fields) as Fields)
      .toMatchObject({ page117: JSON.stringify({ prices: 'off', nosotras: { 'las-dos': k2 } }) });
  });
});
