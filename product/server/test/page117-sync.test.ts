import { SELF, env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { SETTING_ID } from '../../shared/src/domain/seed';
import { PROTOCOL_VERSION, type EntityName, type Fields, type OperationKind, type PushResponse } from '../../shared/src/protocol/types';
import { BASE_URL, newClient, quoteFields, serverRecord, signToken, type TestClient } from './helpers';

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

describe('revisión obsoleta entre dos sesiones en Mi página (#565, tarea 4.1)', () => {
  const modelFields = (patch: Fields = {}): Fields => ({
    createdBy: 'uid-ficticio',
    createdAt: '2026-11-13T18:00:00Z',
    name: 'Ramo ficticio',
    description: 'Descripción ficticia',
    technique: 'Técnica ficticia',
    recipe: JSON.stringify([{ materialId: 'm-rosa', measure: 'unidad', qty: '1', alternatives: [] }]),
    active: true,
    ...patch,
  });

  async function pushOp(client: TestClient, op: {
    entity: EntityName;
    entityId: string;
    fields: Fields;
    baseRevision?: number;
  }) {
    const response = await client.transport.push({
      protocolVersion: PROTOCOL_VERSION,
      epoch: client.link.epoch,
      ops: [{
        opId: crypto.randomUUID(),
        deviceId: client.link.deviceId,
        protocolVersion: PROTOCOL_VERSION,
        kind: 'update',
        prevOpId: null,
        ...op,
      }],
    });
    expect(response.status).toBe(200);
    return (response.body as PushResponse).results[0];
  }

  it('el segundo teléfono recibe stale_revision y no pisa lo guardado del primero', async () => {
    const first = await newClient();
    const second = await newClient(first.link.uid);
    const initial = (await serverRecord('setting', SETTING_ID))!;
    const firstPage = JSON.stringify({ prices: 'all', featuredModelId: 'modelo-uno' });
    expect(await pushOp(first, { entity: 'setting', entityId: SETTING_ID, fields: { page117: firstPage }, baseRevision: initial.revision }))
      .toMatchObject({ status: 'applied', record: { revision: initial.revision + 1 } });

    const stalePage = JSON.stringify({ prices: 'off', featuredModelId: 'modelo-dos' });
    expect(await pushOp(second, { entity: 'setting', entityId: SETTING_ID, fields: { page117: stalePage }, baseRevision: initial.revision }))
      .toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    expect(await pushOp(second, { entity: 'setting', entityId: SETTING_ID, fields: { page117: stalePage } }))
      .toMatchObject({ status: 'invalid', reason: 'missing_revision' });

    const after = (await serverRecord('setting', SETTING_ID))!;
    expect(after.revision).toBe(initial.revision + 1);
    expect(JSON.parse(after.fields) as Fields).toMatchObject({ page117: firstPage });

    const modelId = 'modelo-ficticio-565';
    expect(await pushOne(first, 'model', modelId, 'create', modelFields({ page117: JSON.stringify({ visible: true }) }), 0))
      .toMatchObject({ status: 'applied' });
    const model = (await serverRecord('model', modelId))!;
    expect(await pushOp(first, { entity: 'model', entityId: modelId, fields: { page117: JSON.stringify({ visible: true, slug: 'ramo-uno' }) }, baseRevision: model.revision }))
      .toMatchObject({ status: 'applied', record: { revision: model.revision + 1 } });
    expect(await pushOp(second, { entity: 'model', entityId: modelId, fields: { page117: JSON.stringify({ visible: false }) }, baseRevision: model.revision }))
      .toMatchObject({ status: 'conflict', reason: 'stale_revision' });
    expect(JSON.parse((await serverRecord('model', modelId))!.fields) as Fields)
      .toMatchObject({ page117: JSON.stringify({ visible: true, slug: 'ramo-uno' }) });
  });

  it('una sesión revocada no guarda Mi página y el registro queda intacto', async () => {
    const admin = await newClient();
    const revoked = await newClient(admin.link.uid);
    const before = (await serverRecord('setting', SETTING_ID))!;
    const revoke = await SELF.fetch(`${BASE_URL}/api/v1/devices/${revoked.link.deviceId}/revoke`, {
      method: 'POST',
      headers: { authorization: `Device ${admin.link.credential}`, 'content-type': 'application/json' },
      body: JSON.stringify({ idToken: await signToken({ sub: admin.link.uid }) }),
    });
    expect(revoke.status).toBe(200);
    const response = await revoked.transport.push({
      protocolVersion: PROTOCOL_VERSION,
      epoch: revoked.link.epoch,
      ops: [{
        opId: crypto.randomUUID(), deviceId: revoked.link.deviceId, protocolVersion: PROTOCOL_VERSION,
        entity: 'setting', entityId: SETTING_ID, kind: 'update', baseRevision: before.revision, prevOpId: null,
        fields: { page117: JSON.stringify({ prices: 'all' }) },
      }],
    });
    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({ error: 'device_revoked' });
    const after = (await serverRecord('setting', SETTING_ID))!;
    expect(after.revision).toBe(before.revision);
    expect(after.fields).toBe(before.fields);
  });
});
