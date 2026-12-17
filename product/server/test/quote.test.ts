import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { ACCEPTED_VERSION, storedNumbers } from '../../shared/src/domain/quote';
import { PROTOCOL_VERSION, type EntityName, type Fields, type OperationKind } from '../../shared/src/protocol/types';
import { clientFields, newClient, orderFields, paymentFields, quoteFields, quotePriceFields, serverRecord, type TestClient } from './helpers';

const sentAt = '2026-11-26T23:00:00Z';
const validUntil = '2026-11-29';
const answeredAt = '2026-11-27T18:00:00Z';

async function pushOne(client: TestClient, entity: EntityName, entityId: string, kind: OperationKind, fields: Fields, baseRevision = 0, prevOpId: string | null = null) {
  const response = await client.transport.push({
    protocolVersion: PROTOCOL_VERSION,
    epoch: client.link.epoch,
    ops: [{ opId: crypto.randomUUID(), deviceId: client.link.deviceId, protocolVersion: PROTOCOL_VERSION, entity, entityId, kind, fields, baseRevision, prevOpId }],
  });
  expect(response.status).toBe(200);
  if (!('results' in response.body)) throw new Error('El Worker no devolvió resultados de push.');
  return response.body.results[0];
}

async function quoteDraft(client: TestClient, patch: Fields = {}) {
  const id = crypto.randomUUID();
  const fields = quoteFields(client, 1000, patch);
  expect(await pushOne(client, 'quote', id, 'create', fields)).toMatchObject({ status: 'applied' });
  return { id, fields };
}

describe('cotizaciones y clientes en el Worker', () => {
  it('conserva la presentación y el color de la primera línea material al enviar la cotización', async () => {
    const client = await newClient();
    const base = quoteFields(client, 1000, { clientId: 'cliente-ficticio' });
    const [first, ...rest] = JSON.parse(String(base.lines)) as Fields[];
    const lines = [{ ...first, presentationId: 'p1', presentationLabel: 'Caja', presentationSize: 'M', colorId: 'c1', colorLabel: 'Rojo', colorHex: '#ff0000' }, ...rest];
    const draft = await quoteDraft(client, { clientId: 'cliente-ficticio', lines: JSON.stringify(lines) });
    expect(await pushOne(client, 'quote', draft.id, 'update', { status: 'enviada', sentAt, validUntil }, 1)).toMatchObject({ status: 'applied' });
    expect(await pushOne(client, 'quote', draft.id, 'update', { lines: base.lines! }, 2)).not.toMatchObject({ status: 'applied' });
    const stored = JSON.parse((await serverRecord('quote', draft.id))?.fields ?? '{}') as Fields;
    expect(JSON.parse(String(stored.lines))).toEqual(lines);
    expect(stored.costCents).toBe(base.costCents);
    expect(stored.finalPriceCents).toBe(base.finalPriceCents);
  });
  it('sincroniza notas solo para sus fotos y conserva las restantes si se editan únicamente las claves', async () => {
    const client = await newClient();
    const first = 'a'.repeat(32);
    const second = 'b'.repeat(32);
    const imageKeys = JSON.stringify([first, second]);
    const note = 'á'.repeat(79) + '🌹';
    const imageNotes = JSON.stringify({ [first]: note, [second]: 'Tamaño pequeño' });
    const draft = await quoteDraft(client, { imageKeys });

    for (const [patch, reason] of [
      [{ imageNotes: JSON.stringify({ [first]: note + 'é' }) }, 'bad_fields:imageNotes:texto'],
      [{ imageNotes: JSON.stringify({ ['c'.repeat(32)]: 'Otra foto' }) }, 'bad_fields:imageNotes:referencia'],
      [{ imageKeys: JSON.stringify([first, second, 'c'.repeat(32), 'd'.repeat(32)]) }, 'bad_fields:imageKeys:lista'],
    ] as const) {
      expect(await pushOne(client, 'quote', draft.id, 'update', patch, 1))
        .toMatchObject({ status: 'invalid', reason, record: { revision: 1 } });
    }
    expect(await pushOne(client, 'quote', draft.id, 'update', { imageNotes }, 1))
      .toMatchObject({ status: 'applied', record: { revision: 2 } });
    const keptNotes = JSON.stringify({ [first]: note });
    expect(await pushOne(client, 'quote', draft.id, 'update', { imageKeys: JSON.stringify([first]) }, 2))
      .toMatchObject({ status: 'applied', record: { revision: 3, fields: { imageNotes: keptNotes } } });
    expect(await client.transport.pull(0, client.link.epoch)).toMatchObject({
      status: 200, body: { records: expect.arrayContaining([expect.objectContaining({
        id: draft.id, fields: expect.objectContaining({ imageNotes: keptNotes }),
      })]) },
    });
    const cleared = await pushOne(client, 'quote', draft.id, 'update', { imageKeys: null }, 3);
    expect(cleared).toMatchObject({ status: 'applied' });
    expect(cleared?.record?.fields).not.toHaveProperty('imageNotes');
  });

  it('traspasa al pedido las notas de la cotización aceptada, incluso cuando la conversión omite el campo', async () => {
    const client = await newClient();
    const key = 'a'.repeat(32);
    const imageNotes = JSON.stringify({ [key]: 'Pétalos pequeños' });
    const quote = await quoteDraft(client, { clientId: 'cliente-ficticio', imageKeys: JSON.stringify([key]), imageNotes });
    const sent = { status: 'enviada', sentAt, validUntil };
    const accepted = { status: 'aceptada', acceptedAt: answeredAt };
    expect(await pushOne(client, 'quote', quote.id, 'update', sent, 1)).toMatchObject({ status: 'applied' });
    expect(await pushOne(client, 'quote', quote.id, 'update', accepted, 2)).toMatchObject({ status: 'applied' });
    const fields = orderFields(client, quote.id, { ...quote.fields, ...sent, ...accepted }, {
      folio: `${client.link.deviceCode}-0001`,
    });
    const orderId = crypto.randomUUID();
    expect(await pushOne(client, 'order', orderId, 'create', {
      ...fields, imageNotes: JSON.stringify({ [key]: 'Nota distinta' }),
    })).toMatchObject({ status: 'invalid', reason: 'quote_snapshot:imageNotes' });
    delete fields.imageNotes;
    expect(await pushOne(client, 'order', orderId, 'create', fields))
      .toMatchObject({ status: 'applied', record: { fields: { imageNotes } } });
    expect(await pushOne(client, 'order', orderId, 'update', { imageNotes: null }, 1))
      .toMatchObject({ status: 'invalid', reason: 'immutable_field:imageNotes' });
  });

  it('accepts the v0.2.1 quote envelope and sends its frozen quote on a v1 pull', async () => {
    const client = await newClient();
    const id = crypto.randomUUID();
    const fields = quoteFields(client, 1000, { clientId: 'cliente-ficticio' });
    const created = await client.transport.push({ protocolVersion: PROTOCOL_VERSION, epoch: client.link.epoch, ops: [{
      protocolVersion: 1, opId: crypto.randomUUID(), deviceId: client.link.deviceId,
      entity: 'quote', entityId: id, kind: 'create', fields, baseRevision: 0, prevOpId: null,
    }] });
    expect(created).toMatchObject({ status: 200, body: { results: [{ status: 'applied' }] } });
    expect(await pushOne(client, 'quote', id, 'update', { status: 'enviada', sentAt, validUntil }, 1))
      .toMatchObject({ status: 'applied' });
    expect(await client.transport.pull(0, client.link.epoch)).toMatchObject({ status: 200, body: {
      capabilities: ['orders-v1'], records: expect.arrayContaining([expect.objectContaining({ id, fields: expect.objectContaining({ status: 'enviada', finalPriceCents: 1000 }) })]),
    } });
  });

  it('sincroniza una cotización por debajo de las referencias sin motivo', async () => {
    const client = await newClient();
    const clientId = crypto.randomUUID();
    expect(await pushOne(client, 'client', clientId, 'create', clientFields(client))).toMatchObject({ status: 'applied' });
    const finalPriceCents = 100;
    const id = crypto.randomUUID();
    const fields = quoteFields(client, finalPriceCents, { clientId });
    const lowestReference = Math.min(...JSON.parse(String(fields.references)).map((reference: { priceCents: number }) => reference.priceCents));
    expect(finalPriceCents).toBeLessThan(lowestReference);
    expect(await pushOne(client, 'quote', id, 'create', fields)).toMatchObject({ status: 'applied' });

    const sent = { status: 'enviada', sentAt, validUntil };
    expect(await pushOne(client, 'quote', id, 'update', sent, 1)).toMatchObject({ status: 'applied' });
    const pulled = await client.transport.pull(0, client.link.epoch);
    expect(pulled).toMatchObject({
      status: 200,
      body: { records: expect.arrayContaining([expect.objectContaining({ id, fields: { ...fields, ...sent } })]) },
    });
  });

  it('exige comenzar como borrador y rechaza saltar a aceptada salvo en mostrador', async () => {
    const client = await newClient();
    expect(await pushOne(client, 'quote', crypto.randomUUID(), 'create', quoteFields(client, 1000, {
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
    expect(await pushOne(client, 'client', clientId, 'create', clientFields(client))).toMatchObject({ status: 'applied' });
    const draft = await quoteDraft(client, { clientId });

    expect(await pushOne(client, 'quote', draft.id, 'update', { status: 'enviada', sentAt }, 1))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:validUntil:obligatorio' });
    const sent = { status: 'enviada', sentAt, validUntil, shareDescription: 'Descripción pública ficticia', shareDepositPercent: 35 };
    expect(await pushOne(client, 'quote', draft.id, 'update', sent, 1))
      .toMatchObject({ status: 'applied', record: { revision: 2, fields: sent } });

    const references = JSON.parse(String(draft.fields.references));
    references[0].pricingMode = 'percentage';
    for (const [key, patch] of [
      ['references', { references: JSON.stringify(references) }],
      ['finalPriceCents', quotePriceFields(1200)],
      ['validUntil', { validUntil: '2026-11-30' }],
      ['clientId', { clientId: 'otro-cliente-ficticio' }],
      ['title', { title: 'Otro ramo ficticio' }],
      ['finalReason', { finalReason: 'Otro motivo ficticio' }],
      ['modelId', { modelId: 'otro-ramo' }],
      ['variantId', { variantId: 'otro-tamano' }],
      ['budgetCents', { budgetCents: 1250 }],
      ['shareDescription', { shareDescription: 'Otra descripción ficticia' }],
      ['shareDepositPercent', { shareDepositPercent: 40 }],
      ['sharePhotoKey', { sharePhotoKey: 'c'.repeat(32) }],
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
    expect(await pushOne(client, 'quote', draft.id, 'update', { acceptedAt: null }, 3))
      .toMatchObject({ status: 'invalid', reason: 'immutable_field:acceptedAt' });
    expect(await pushOne(client, 'quote', draft.id, 'update', quotePriceFields(1200), 3))
      .toMatchObject({ status: 'invalid', reason: 'frozen_quote:finalPriceCents' });
    expect(JSON.parse((await serverRecord('quote', draft.id))?.fields ?? '{}')).toEqual({
      ...draft.fields, ...sent, status: 'aceptada', acceptedAt: answeredAt,
    });
  });

  it('«No la mandé» regresa una enviada a borrador, limpia lo que escribió el envío y no deja pasar otro cambio (P-06)', async () => {
    const client = await newClient();
    const clientId = crypto.randomUUID();
    expect(await pushOne(client, 'client', clientId, 'create', clientFields(client))).toMatchObject({ status: 'applied' });
    const draft = await quoteDraft(client, { clientId });
    const photo = 'd'.repeat(32);
    const sent = { status: 'enviada', sentAt, validUntil, shareDescription: 'Descripción pública ficticia', shareDepositPercent: 35, sharePhotoKey: photo };
    const unsent = { status: 'borrador', sentAt: null, validUntil: null, shareDescription: null, shareDepositPercent: null, sharePhotoKey: null };
    expect(await pushOne(client, 'quote', draft.id, 'update', sent, 1)).toMatchObject({ status: 'applied', record: { revision: 2 } });

    for (const [patch, reason] of [
      [{ status: 'borrador' }, 'bad_fields:sharePhotoKey:estado'],
      [{ ...unsent, sentAt }, 'bad_fields:sentAt:estado'],
      [{ ...unsent, validUntil }, 'bad_fields:sentAt:estado'],
      [{ ...unsent, validUntil: '2026-12-31' }, 'frozen_quote:validUntil'],
      [{ ...unsent, shareDepositPercent: 35 }, 'bad_fields:shareDepositPercent:estado'],
      [{ ...unsent, ...quotePriceFields(1200) }, 'frozen_quote:finalPriceCents'],
      [{ ...unsent, title: 'Otro ramo ficticio' }, 'frozen_quote:title'],
      [{ ...unsent, clientId: 'otro-cliente-ficticio' }, 'frozen_quote:clientId'],
    ] as const) {
      expect(await pushOne(client, 'quote', draft.id, 'update', patch, 2)).toMatchObject({ status: 'invalid', reason, record: { revision: 2 } });
    }

    expect(await pushOne(client, 'quote', draft.id, 'update', unsent, 2))
      .toMatchObject({ status: 'applied', record: { revision: 3, fields: { ...draft.fields, ...unsent } } });
    // The partner's phone receives the draft, and the log says who took it back.
    const partner = await newClient();
    const pulled = await partner.transport.pull(0, partner.link.epoch);
    expect(pulled).toMatchObject({ status: 200, body: { records: expect.arrayContaining([expect.objectContaining({ id: draft.id, revision: 3, fields: expect.objectContaining(unsent) })]) } });
    const log = await env.DB.prepare("SELECT kind, actor FROM change_log WHERE entity = 'quote' AND entity_id = ? ORDER BY seq").bind(draft.id).all<{ kind: string; actor: string }>();
    expect(log.results.map(({ kind }) => kind)).toEqual(['create', 'update', 'update']);
    expect(log.results[2]?.actor).toBe(log.results[0]?.actor);
    expect(log.results[2]?.actor).toBeTruthy();
    // It is an ordinary draft again: it can be edited and sent with a new validity.
    expect(await pushOne(client, 'quote', draft.id, 'update', { title: 'Ramo corregido' }, 3)).toMatchObject({ status: 'applied', record: { revision: 4 } });
    expect(await pushOne(client, 'quote', draft.id, 'update', sent, 4)).toMatchObject({ status: 'applied', record: { revision: 5, fields: { title: 'Ramo corregido', ...sent } } });
    // An answer written from the version that was still sent does not land on a later one without notice.
    expect(await pushOne(client, 'quote', draft.id, 'update', unsent, 5)).toMatchObject({ status: 'applied' });
    expect(await pushOne(client, 'quote', draft.id, 'update', { status: 'aceptada', acceptedAt: answeredAt }, 5)).toMatchObject({ status: 'conflict' });
  });

  it('«No la mandé» también vale cuando ya venció, y el envío siguiente trae su propia vigencia (P-06)', async () => {
    const client = await newClient();
    const clientId = crypto.randomUUID();
    expect(await pushOne(client, 'client', clientId, 'create', clientFields(client))).toMatchObject({ status: 'applied' });
    const draft = await quoteDraft(client, { clientId });
    const unsent = { status: 'borrador', sentAt: null, validUntil: null };
    expect(await pushOne(client, 'quote', draft.id, 'update', { status: 'enviada', sentAt: '2026-01-05T18:00:00.000Z', validUntil: '2026-01-08' }, 1))
      .toMatchObject({ status: 'applied' });
    expect(await pushOne(client, 'quote', draft.id, 'update', unsent, 2)).toMatchObject({ status: 'applied', record: { fields: unsent } });
    expect(await pushOne(client, 'quote', draft.id, 'update', { status: 'enviada', sentAt, validUntil }, 3))
      .toMatchObject({ status: 'applied', record: { fields: { sentAt, validUntil } } });
  });

  describe('la otra cuenta la regresa a borrador mientras este teléfono, sin internet, la acepta y aparta con anticipo (P-06)', () => {
    const sent = { sentAt, validUntil, shareDescription: 'Descripción pública ficticia', shareDepositPercent: 35, sharePhotoKey: null };
    const unsent = { status: 'borrador', sentAt: null, validUntil: null, shareDescription: null, shareDepositPercent: null, sharePhotoKey: null };
    const quotePatch = { status: 'aceptada', acceptedAt: answeredAt };

    /** Phone A holds the sent quote; phone B changes it in the account; then A writes offline and synchronizes. */
    async function twoPhones(accept: Fields, partnerChanges: Fields[], { olderApp = false } = {}) {
      const [a, b] = [await newClient(), await newClient()];
      const quoteId = crypto.randomUUID();
      const orderId = crypto.randomUUID();
      const paymentId = crypto.randomUUID();
      const fields = quoteFields(a, 1000, { clientId: 'cliente-ficticio' });
      await a.engine.create('quote', quoteId, fields);
      await a.engine.update('quote', quoteId, { status: 'enviada', ...sent });
      expect(await a.engine.sync()).toMatchObject({ state: 'synced', failed: 0 });
      await b.engine.sync();
      for (const patch of partnerChanges) await b.engine.update('quote', quoteId, patch);
      expect(await b.engine.sync()).toMatchObject({ state: 'synced', failed: 0, conflicts: 0 });
      // The acceptance repeats the version the client answered, as the app does since #262 (n1); an older app does not.
      const version = Object.fromEntries(ACCEPTED_VERSION.filter((key) => fields[key] !== undefined).map((key) => [key, fields[key]!]));
      await a.engine.update('quote', quoteId, olderApp || accept.status !== 'aceptada' ? accept : { ...accept, ...version });
      const order = orderFields(a, quoteId, { ...fields, ...sent, ...quotePatch }, { state: 'confirmado' });
      await a.engine.createOrder(orderId, order, undefined, { id: paymentId, fields: paymentFields(a, orderId, 400) });
      const report = await a.engine.sync();
      await b.engine.sync();
      return { a, b, quoteId, orderId, paymentId, report };
    }

    it('vale la respuesta de la clienta: la aceptación, el pedido y el pago quedan en la cuenta', async () => {
      const { a, b, quoteId, orderId, paymentId, report } = await twoPhones({ ...quotePatch, ...sent }, [unsent]);
      expect(report).toMatchObject({ state: 'synced', conflicts: 0, failed: 0, pending: 0 });
      for (const phone of [a, b]) {
        expect(await phone.store.getRecord('quote', quoteId)).toMatchObject({ deleted: false, fields: { ...quotePatch, ...sent } });
        expect(await phone.store.getRecord('order', orderId)).toMatchObject({ deleted: false, fields: { quoteId, state: 'confirmado' } });
        expect(await phone.store.getRecord('payment', paymentId)).toMatchObject({ deleted: false, fields: { orderId, amountCents: 400 } });
      }
    });

    it('#262 (n1): «No la mandé» y enseguida «Ya la mandé» la dejan idéntica, y la respuesta de la clienta vale', async () => {
      const { a, b, quoteId, orderId, paymentId, report } = await twoPhones({ ...quotePatch, ...sent }, [unsent, { status: 'enviada', ...sent }]);
      expect(report).toMatchObject({ state: 'synced', conflicts: 0, failed: 0, pending: 0 });
      for (const phone of [a, b]) {
        expect(await phone.store.getRecord('quote', quoteId)).toMatchObject({ deleted: false, fields: { ...quotePatch, ...sent } });
        expect(await phone.store.getRecord('order', orderId)).toMatchObject({ deleted: false, fields: { quoteId, state: 'confirmado' } });
        expect(await phone.store.getRecord('payment', paymentId)).toMatchObject({ deleted: false, fields: { orderId, amountCents: 400 } });
      }
    });

    it('#262 (n1): si la app de este teléfono no repite la versión aceptada, la misma fecha no basta y queda por revisar', async () => {
      const { a, orderId, report } = await twoPhones({ ...quotePatch, ...sent }, [unsent, { status: 'enviada', ...sent }], { olderApp: true });
      expect(report).toMatchObject({ conflicts: 1, failed: 1, pending: 0 });
      expect(await a.store.listFailed()).toMatchObject([{ reason: 'quote_not_accepted', op: { entityId: orderId } }]);
    });

    it.each([
      ['la corrigió después', { ...quotePatch, ...sent }, [unsent, quotePriceFields(1200)]],
      ['la regresó y la volvió a mandar con la misma fecha y otro precio', { ...quotePatch, ...sent }, [unsent, { status: 'enviada', ...sent, ...quotePriceFields(1200) }]],
      ['la regresó y la volvió a mandar con la misma fecha y otra receta', { ...quotePatch, ...sent }, [unsent, { status: 'enviada', ...sent, title: 'Otro ramo ficticio' }]],
      ['la envió otra vez con su propia fecha', { ...quotePatch, ...sent }, [unsent, { status: 'enviada', ...sent, sentAt: answeredAt }]],
      ['la regresó, la volvió a mandar y la corrigió', { ...quotePatch, ...sent }, [unsent, quotePriceFields(1200), { status: 'enviada', ...sent }]],
      ['anotó que no le interesó', { ...quotePatch, ...sent }, [{ status: 'rechazada', closedAt: answeredAt }]],
      ['la canceló', { ...quotePatch, ...sent }, [{ status: 'cancelada', closedAt: answeredAt }]],
      ['la regresó, y la app de este teléfono es anterior', quotePatch, [unsent]],
    ] as const)('si la otra cuenta %s, el servidor no adivina: el pedido y su pago quedan por revisar en el teléfono', async (_case, accept, changes) => {
      const { a, b, orderId, paymentId, report } = await twoPhones(accept, [...changes]);
      expect(report).toMatchObject({ conflicts: 1, failed: 1, pending: 0 });
      expect(await b.store.getRecord('order', orderId)).toBeNull();
      expect(await a.store.listFailed()).toMatchObject([{
        reason: 'quote_not_accepted', op: { entityId: orderId, fields: { deliveryDate: '2026-11-29' }, initialPayment: { id: paymentId, fields: { amountCents: 400 } } },
      }]);
    });

    it('una aceptación encadenada o con otra vigencia no pasa por encima de un borrador', async () => {
      const client = await newClient();
      const draft = await quoteDraft(client, { clientId: 'cliente-ficticio' });
      expect(await pushOne(client, 'quote', draft.id, 'update', { status: 'enviada', ...sent }, 1)).toMatchObject({ status: 'applied' });
      expect(await pushOne(client, 'quote', draft.id, 'update', unsent, 2)).toMatchObject({ status: 'applied' });
      const accept = { ...quotePatch, ...sent };
      expect(await pushOne(client, 'quote', draft.id, 'update', accept, 2, crypto.randomUUID())).toMatchObject({ status: 'conflict', record: { revision: 3 } });
      expect(await pushOne(client, 'quote', draft.id, 'update', { ...accept, validUntil: '2027-12-31' }, 2)).toMatchObject({ status: 'conflict' });
      expect(await pushOne(client, 'quote', draft.id, 'update', { ...accept, title: 'Otro ramo ficticio' }, 2)).toMatchObject({ status: 'conflict' });
      expect(await pushOne(client, 'quote', draft.id, 'update', accept, 3)).toMatchObject({ status: 'invalid', reason: 'bad_state_transition' });
      expect(await pushOne(client, 'quote', draft.id, 'update', accept, 2)).toMatchObject({ status: 'applied', record: { revision: 4, fields: accept } });
    });
  });

  it('solo fija la foto pública al enviar y excluye las imágenes de referencia del cliente', async () => {
    const client = await newClient();
    const referenceKey = 'a'.repeat(32);
    const catalogKey = 'b'.repeat(32);
    const imageKeys = JSON.stringify([referenceKey]);
    expect(await pushOne(client, 'quote', crypto.randomUUID(), 'create', quoteFields(client, 1000, { imageKeys, sharePhotoKey: referenceKey })))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:sharePhotoKey:estado', record: null });
    const draft = await quoteDraft(client, { clientId: 'cliente-ficticio', imageKeys });
    expect(await pushOne(client, 'quote', draft.id, 'update', { sharePhotoKey: catalogKey }, 1))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:sharePhotoKey:estado', record: { revision: 1 } });
    const sent = { status: 'enviada', sentAt, validUntil };
    expect(await pushOne(client, 'quote', draft.id, 'update', { ...sent, sharePhotoKey: referenceKey }, 1))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:sharePhotoKey:referencia', record: { revision: 1 } });
    expect(await pushOne(client, 'quote', draft.id, 'update', { ...sent, sharePhotoKey: catalogKey }, 1))
      .toMatchObject({ status: 'applied', record: { revision: 2, fields: { sharePhotoKey: catalogKey } } });
    expect(await pushOne(client, 'quote', draft.id, 'update', { imageKeys: JSON.stringify([catalogKey]) }, 2))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:sharePhotoKey:referencia', record: { revision: 2 } });
  });

  it('identifica una receta que excede los 16 KB aun antes de leer el registro', async () => {
    const client = await newClient();
    const fields = quoteFields(client);
    const [line] = JSON.parse(fields.lines as string);
    const lines = JSON.stringify(Array.from({ length: 60 }, () =>
      ({ ...line, name: 'Flor sintética con nombre largo', note: 'Nota ficticia '.repeat(6), otherPriceCents: 150 })));
    expect(lines.length).toBeGreaterThan(16 * 1024);
    expect(await pushOne(client, 'quote', crypto.randomUUID(), 'create', { ...fields, lines }))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:lines:tamaño', record: null });
  });

  it('congela una venta de mostrador aceptada y un borrador cancelado', async () => {
    const client = await newClient();
    const counter = await quoteDraft(client, { entry: 'mostrador' });
    expect(await pushOne(client, 'quote', counter.id, 'update', { status: 'aceptada', acceptedAt: answeredAt }, 1))
      .toMatchObject({ status: 'applied' });
    expect(await pushOne(client, 'quote', counter.id, 'update', { title: 'Otro ramo ficticio' }, 2))
      .toMatchObject({ status: 'invalid', reason: 'frozen_quote:title' });
    expect(await pushOne(client, 'quote', counter.id, 'update', quotePriceFields(1200), 2))
      .toMatchObject({ status: 'invalid', reason: 'frozen_quote:finalPriceCents' });

    const cancelled = await quoteDraft(client);
    expect(await pushOne(client, 'quote', cancelled.id, 'update', { status: 'cancelada', closedAt: answeredAt }, 1))
      .toMatchObject({ status: 'applied' });
    expect(await pushOne(client, 'quote', cancelled.id, 'update', { title: 'Otro ramo ficticio' }, 2))
      .toMatchObject({ status: 'invalid', reason: 'frozen_quote:title' });
  });

  it('requiere fechas reales de envío y de respuesta en su transición', async () => {
    const device = await newClient();
    expect(await pushOne(device, 'quote', crypto.randomUUID(), 'create', quoteFields(device, 1000, { sentAt })))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:sentAt:estado' });
    const draft = await quoteDraft(device, { clientId: 'cliente-ficticio' });
    for (const [patch, reason] of [
      [{ sentAt: '2026-11-31T23:00:00Z', validUntil: '2026-12-03' }, 'bad_fields:sentAt:instante'],
      [{ sentAt, validUntil: '2026-12-99' }, 'bad_fields:validUntil:fecha'],
      [{ sentAt, validUntil: '2026-11-26' }, 'bad_fields:validUntil:fecha'],
      [{ sentAt, validUntil: '2027-01-26' }, 'bad_fields:validUntil:fecha'],
    ] as const) {
      expect(await pushOne(device, 'quote', draft.id, 'update', { status: 'enviada', ...patch }, 1))
        .toMatchObject({ status: 'invalid', reason, record: { revision: 1 } });
    }
    expect(await pushOne(device, 'quote', draft.id, 'update', { status: 'cancelada', closedAt: answeredAt, sentAt, validUntil }, 1))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:sentAt:estado' });
    expect(await pushOne(device, 'quote', draft.id, 'update', { status: 'enviada', sentAt, validUntil }, 1))
      .toMatchObject({ status: 'applied', record: { revision: 2 } });
    expect(await pushOne(device, 'quote', draft.id, 'update', { status: 'rechazada' }, 2))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:closedAt:instante' });
    expect(await pushOne(device, 'quote', draft.id, 'update', { status: 'aceptada' }, 2))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:acceptedAt:instante' });
    expect(await pushOne(device, 'quote', draft.id, 'update', { status: 'rechazada', closedAt: answeredAt }, 2))
      .toMatchObject({ status: 'applied', record: { revision: 3, fields: { status: 'rechazada', closedAt: answeredAt } } });
  });

  it('rechaza fechas de envío o de respuesta en el futuro, con margen para un reloj un poco adelantado', async () => {
    const device = await newClient();
    const draft = await quoteDraft(device, { clientId: 'cliente-ficticio' });
    const later = (hours: number) => new Date(Date.now() + hours * 3600_000).toISOString().replace(/\.\d{3}Z$/, 'Z');
    const dayAfter = (iso: string, days: number) => new Date(Date.parse(iso) + days * 86_400_000).toISOString().slice(0, 10);
    const farSent = later(48);
    expect(await pushOne(device, 'quote', draft.id, 'update', { status: 'enviada', sentAt: farSent, validUntil: dayAfter(farSent, 3) }, 1))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:sentAt:futuro', record: { revision: 1 } });
    const nearSent = later(1);
    expect(await pushOne(device, 'quote', draft.id, 'update', { status: 'enviada', sentAt: nearSent, validUntil: dayAfter(nearSent, 3) }, 1))
      .toMatchObject({ status: 'applied', record: { revision: 2 } });
    expect(await pushOne(device, 'quote', draft.id, 'update', { status: 'aceptada', acceptedAt: later(30) }, 2))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:acceptedAt:futuro', record: { revision: 2 } });
  });

  it('protege la revisión de otra instalación de la misma cuenta aunque conozca el último identificador', async () => {
    const first = await newClient();
    const second = await newClient(first.link.uid);
    const draft = await quoteDraft(first);
    const saved = await pushOne(first, 'quote', draft.id, 'update', quotePriceFields(1100), 1);
    expect(saved).toMatchObject({ status: 'applied', record: { revision: 2 } });
    expect(await pushOne(second, 'quote', draft.id, 'update', quotePriceFields(1200), 1, saved?.opId))
      .toMatchObject({ status: 'conflict', reason: 'stale_revision', record: { revision: 2, fields: { finalPriceCents: 1100 } } });
    expect(await pushOne(first, 'quote', draft.id, 'update', quotePriceFields(1300), 1, saved?.opId))
      .toMatchObject({ status: 'applied', record: { revision: 3, fields: { finalPriceCents: 1300 } } });
  });

  it('dos cuentas convergen después de que una envía el borrador que la otra editaba sin red', async () => {
    const first = await newClient();
    const second = await newClient();
    const clientId = crypto.randomUUID();
    await first.engine.create('client', clientId, clientFields(first));
    const draft = await quoteDraft(first, { clientId });
    await first.engine.sync();
    await second.engine.sync();
    await second.engine.update('quote', draft.id, quotePriceFields(1200));
    second.transport.faults = { beforeSend: 1, afterResponse: 0 };
    expect(await second.engine.sync()).toMatchObject({ state: 'offline', pending: 1 });

    const shared = { status: 'enviada', sentAt, validUntil, shareDescription: 'Ramo de prueba', shareDepositPercent: 40 };
    await first.engine.update('quote', draft.id, shared);
    expect(await first.engine.sync()).toMatchObject({ state: 'synced', pushed: 1, failed: 0 });
    second.transport.faults = { beforeSend: 0, afterResponse: 0 };
    expect(await second.engine.sync()).toMatchObject({ state: 'synced', conflicts: 1, pending: 0 });
    expect(await second.store.getRecord('quote', draft.id)).toMatchObject({ revision: 2, fields: { ...draft.fields, ...shared } });
    expect(await second.store.listConflicts()).toHaveLength(1);

    await second.engine.update('quote', draft.id, { status: 'rechazada', closedAt: answeredAt });
    expect(await second.engine.sync()).toMatchObject({ state: 'synced', pushed: 1, failed: 0 });
    expect(await first.engine.sync()).toMatchObject({ state: 'synced', failed: 0 });
    expect(await first.store.getRecord('quote', draft.id)).toEqual(await second.store.getRecord('quote', draft.id));
    expect(await first.store.getRecord('quote', draft.id)).toMatchObject({ revision: 3, fields: { ...draft.fields, ...shared, status: 'rechazada', closedAt: answeredAt } });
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

  it('una ficha o cotización nueva pertenece a su creadora autenticada', async () => {
    const first = await newClient();
    const second = await newClient();
    for (const [entity, anotherAuthor, correctAuthor] of [
      ['quote', quoteFields(second), quoteFields(first)],
      ['client', clientFields(second), clientFields(first)],
    ] as const) {
      const id = crypto.randomUUID();
      expect(await pushOne(first, entity, id, 'create', anotherAuthor))
        .toMatchObject({ status: 'invalid', reason: 'bad_fields:createdBy:autor', record: null });
      expect(await pushOne(first, entity, id, 'create', correctAuthor))
        .toMatchObject({ status: 'applied', record: { fields: { createdBy: first.link.uid } } });
    }
  });

  it('rechaza teléfonos sin formato E.164 y campos reservados al servidor al crear o editar una ficha', async () => {
    const client = await newClient();
    const id = crypto.randomUUID();
    const valid = clientFields(client, { phone: '+525550000001' });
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

  it('conserva isPromo y selected entre dispositivos en borrador y congela references al enviar (#135)', async () => {
    const first = await newClient();
    const second = await newClient();
    const clientId = crypto.randomUUID();
    const base = quoteFields(first, 1000, { clientId });
    const parsedLines = JSON.parse(String(base.lines));
    const promoFactors = [
      { id: 'base', label: 'Al 100 %', multiplier: '2.6000', isBase: true },
      { id: 'fpromo', label: 'Promoción Día de Muertos', multiplier: '2.0000', isBase: false, isPromo: true },
    ];
    const preview = storedNumbers(parsedLines, promoFactors, null);
    const promoPrice = preview.references[1]!.priceCents;
    const finalNumbers = storedNumbers(parsedLines, promoFactors, promoPrice);
    const promoRefs = finalNumbers.references.map((r) => r.factorId === 'fpromo' ? { ...r, selected: true } : r);
    const promoQuote = {
      ...base,
      costCents: finalNumbers.costCents,
      finalPriceCents: promoPrice,
      effectiveFactor: finalNumbers.effectiveFactor,
      references: JSON.stringify(promoRefs),
    };
    const id = crypto.randomUUID();
    expect(await pushOne(first, 'quote', id, 'create', promoQuote)).toMatchObject({ status: 'applied' });

    const pulled = await second.transport.pull(0, second.link.epoch);
    expect(pulled).toMatchObject({
      status: 200,
      body: { records: expect.arrayContaining([expect.objectContaining({ id, fields: expect.objectContaining({ references: JSON.stringify(promoRefs) }) })]) },
    });

    expect(await pushOne(second, 'quote', id, 'update', { title: 'Ramo promoción editado' }, 1))
      .toMatchObject({ status: 'applied', record: { revision: 2, fields: { title: 'Ramo promoción editado', references: JSON.stringify(promoRefs) } } });

    expect(await pushOne(second, 'quote', id, 'update', { status: 'enviada', sentAt, validUntil }, 2))
      .toMatchObject({ status: 'applied', record: { revision: 3 } });

    const mutatedRefs = promoRefs.map((r) => r.factorId === 'fpromo' ? { ...r, isPromo: false } : r);
    expect(await pushOne(first, 'quote', id, 'update', { references: JSON.stringify(mutatedRefs) }, 3))
      .toMatchObject({ status: 'invalid', reason: 'frozen_quote:references' });
  });
});
