import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION, type EntityName, type Fields, type OperationKind } from '../../shared/src/protocol/types';
import { clientFields, newClient, quoteFields, quotePriceFields, serverRecord, type TestClient } from './helpers';

const sentAt = '2026-11-26T23:00:00Z';
const validUntil = '2026-11-29';
const answeredAt = '2026-11-27T18:00:00Z';

async function pushOne(client: TestClient, entity: EntityName, entityId: string, kind: OperationKind, fields: Fields, baseRevision = 0) {
  const response = await client.transport.push({
    protocolVersion: PROTOCOL_VERSION,
    epoch: client.link.epoch,
    ops: [{ opId: crypto.randomUUID(), deviceId: client.link.deviceId, protocolVersion: PROTOCOL_VERSION, entity, entityId, kind, fields, baseRevision }],
  });
  expect(response.status).toBe(200);
  if (!('results' in response.body)) throw new Error('El Worker no devolvió resultados de push.');
  return response.body.results[0];
}

async function quoteDraft(client: TestClient, patch: Fields = {}) {
  const id = crypto.randomUUID();
  const fields = quoteFields(1000, patch);
  expect(await pushOne(client, 'quote', id, 'create', fields)).toMatchObject({ status: 'applied' });
  return { id, fields };
}

describe('cotizaciones y clientes en el Worker', () => {
  it('exige comenzar como borrador y rechaza saltar a aceptada salvo en mostrador', async () => {
    const client = await newClient();
    expect(await pushOne(client, 'quote', crypto.randomUUID(), 'create', quoteFields(1000, {
      status: 'enviada', clientId: 'cliente-ficticio', sentAt, validUntil,
    }))).toMatchObject({ status: 'invalid', reason: 'bad_state_transition', record: null });

    const draft = await quoteDraft(client, { clientId: 'cliente-ficticio' });
    expect(await pushOne(client, 'quote', draft.id, 'update', { status: 'aceptada', acceptedAt: answeredAt }, 1))
      .toMatchObject({ status: 'invalid', reason: 'bad_state_transition', record: { revision: 1, fields: draft.fields } });

    const counter = await quoteDraft(client, { entry: 'mostrador' });
    expect(await pushOne(client, 'quote', counter.id, 'update', { status: 'aceptada', acceptedAt: answeredAt }, 1))
      .toMatchObject({ status: 'applied', record: { revision: 2, fields: { status: 'aceptada' } } });
  });

  it('congela el precio y la vigencia de una cotización incluso después de su aceptación', async () => {
    const client = await newClient();
    const clientId = crypto.randomUUID();
    expect(await pushOne(client, 'client', clientId, 'create', clientFields())).toMatchObject({ status: 'applied' });
    const draft = await quoteDraft(client, { clientId });

    expect(await pushOne(client, 'quote', draft.id, 'update', { status: 'enviada', sentAt }, 1))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:validUntil:obligatorio' });
    const sent = { status: 'enviada', sentAt, validUntil, shareDescription: 'Descripción pública ficticia', shareDepositPercent: 35 };
    expect(await pushOne(client, 'quote', draft.id, 'update', sent, 1))
      .toMatchObject({ status: 'applied', record: { revision: 2, fields: sent } });

    for (const [key, patch] of [
      ['finalPriceCents', quotePriceFields(1200)],
      ['validUntil', { validUntil: '2026-11-30' }],
      ['title', { title: 'Otro ramo ficticio' }],
      ['shareDescription', { shareDescription: 'Otra descripción ficticia' }],
      ['shareDepositPercent', { shareDepositPercent: 40 }],
    ] as const) {
      expect(await pushOne(client, 'quote', draft.id, 'update', patch, 2))
        .toMatchObject({ status: 'invalid', reason: `frozen_quote:${key}`, record: { revision: 2, fields: { ...draft.fields, ...sent } } });
    }

    expect(await pushOne(client, 'quote', draft.id, 'update', { status: 'aceptada', acceptedAt: answeredAt }, 2))
      .toMatchObject({ status: 'applied', record: { revision: 3, fields: { status: 'aceptada', acceptedAt: answeredAt } } });
    expect(await pushOne(client, 'quote', draft.id, 'update', { status: 'borrador' }, 3))
      .toMatchObject({ status: 'invalid', reason: 'bad_state_transition' });
    expect(await pushOne(client, 'quote', draft.id, 'update', { sentAt: null }, 3))
      .toMatchObject({ status: 'invalid', reason: 'frozen_quote:sentAt' });
    expect(await pushOne(client, 'quote', draft.id, 'update', quotePriceFields(1200), 3))
      .toMatchObject({ status: 'invalid', reason: 'frozen_quote:finalPriceCents' });
    expect(JSON.parse((await serverRecord('quote', draft.id))?.fields ?? '{}')).toEqual({
      ...draft.fields, ...sent, status: 'aceptada', acceptedAt: answeredAt,
    });
  });

  it('valida los importes de la cotización con sus propias líneas y devuelve el registro al teléfono', async () => {
    const client = await newClient();
    const draft = await quoteDraft(client);
    await client.engine.sync();
    await client.engine.update('quote', draft.id, { costCents: 9999 });
    expect(await client.engine.sync()).toMatchObject({ failed: 1 });
    expect(await client.store.listFailed()).toMatchObject([{
      reason: 'bad_fields:costCents:calculo', record: { revision: 1, fields: draft.fields },
    }]);
    expect(JSON.parse((await serverRecord('quote', draft.id))?.fields ?? '{}')).toEqual(draft.fields);
  });

  it('conserva la forma de cotizar y los metadatos de creación', async () => {
    const client = await newClient();
    const draft = await quoteDraft(client);
    for (const [key, value] of Object.entries({ entry: 'cero', createdBy: 'otra-cuenta', createdAt: sentAt })) {
      expect(await pushOne(client, 'quote', draft.id, 'update', { [key]: value }, 1))
        .toMatchObject({ status: 'invalid', reason: `immutable_field:${key}`, record: { revision: 1 } });
    }
  });

  it('rechaza teléfonos sin formato E.164 y campos reservados al servidor al crear o editar una ficha', async () => {
    const client = await newClient();
    const id = crypto.randomUUID();
    const valid = clientFields({ phone: '+525550000001' });
    for (const [patch, reason] of [
      [{ phone: '555-000-0001' }, 'bad_fields:phone:telefono'],
      [{ mergedInto: 'cliente-ficticio' }, 'server_only_field:mergedInto'],
      [{ anonymizedAt: sentAt }, 'server_only_field:anonymizedAt'],
    ] as const) {
      expect(await pushOne(client, 'client', id, 'create', { ...valid, ...patch }))
        .toMatchObject({ status: 'invalid', reason, record: null });
    }
    expect(await pushOne(client, 'client', id, 'create', valid)).toMatchObject({ status: 'applied' });
    expect(await pushOne(client, 'client', id, 'update', { anonymizedAt: null }))
      .toMatchObject({ status: 'invalid', reason: 'server_only_field:anonymizedAt', record: { revision: 1, fields: valid } });
  });
});
