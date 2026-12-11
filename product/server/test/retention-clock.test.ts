// #268: the retention period runs from the later of the phone's date and the moment the server received it, so a
// phone with a slow clock cannot make the retention clear data that arrived today. Fictitious data only.
import { env } from 'cloudflare:test';
import type { WorkflowStep } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION, type Fields, type Operation } from '../../shared/src/protocol/types';
import { runRetention } from '../src/backup';
import { countingDb, QueryBudget } from '../src/db-budget';
import type { Env } from '../src/env';
import { pullBody, push } from '../src/sync';
import { deviceOf, newClient, orderFields, paymentFields, quoteFields, serverRecord, type TestClient } from './helpers';

const step = { do: async (_name: string, callback: () => Promise<unknown>) => callback() } as unknown as WorkflowStep;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const ago = (days: number, now = Date.now()) => new Date(now - days * DAY).toISOString();
const imageKey = () => crypto.randomUUID().replaceAll('-', '');
const id = () => crypto.randomUUID();

async function fieldsOf(entity: string, entityId: string): Promise<Fields> {
  return JSON.parse((await serverRecord(entity, entityId))?.fields ?? '{}') as Fields;
}

async function receivedOf(entity: string, entityId: string): Promise<Record<string, string> | null> {
  const row = await env.DB.prepare('SELECT received FROM records WHERE entity = ? AND id = ?').bind(entity, entityId).first<{ received: string | null }>();
  return row?.received ? (JSON.parse(row.received) as Record<string, string>) : null;
}

/** Sends one op as the server would receive it at `at` (server time), not at the phone's date. */
async function send(
  device: TestClient, entity: Operation['entity'], entityId: string, kind: Operation['kind'], fields: Fields, at: number, baseRevision?: number,
  extras: Partial<Operation> = {},
) {
  const budget = new QueryBudget();
  const op: Operation = {
    opId: id(), deviceId: device.link.deviceId, entity, entityId, kind, fields, protocolVersion: PROTOCOL_VERSION,
    ...(baseRevision !== undefined && { baseRevision }), ...extras,
  };
  const { results } = await push({ ...env, DB: countingDb(env.DB, budget) } as Env, deviceOf(device), [op], budget, at);
  return results[0];
}

/** A row written before this change: no server receipt instants, exactly as D1 holds today's data. */
async function legacy(entity: string, entityId: string, fields: Fields): Promise<void> {
  await env.DB.batch([
    env.DB.prepare("INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES (?, ?, 'create', 'prueba', ?)").bind(entity, entityId, new Date().toISOString()),
    env.DB.prepare(
      "INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields) VALUES (?, ?, 1, NULL, 'D0', last_insert_rowid(), last_insert_rowid(), NULL, ?)",
    ).bind(entity, entityId, JSON.stringify(fields)),
  ]);
}

const client = (device: TestClient, createdAt: string, patch: Fields = {}): Fields =>
  ({ createdBy: device.link.uid, createdAt, name: 'Clienta Ficticia Reloj', phone: '+523510000077', channel: 'whatsapp', ...patch });

/** An order on its way, so the phone can deliver it; the snapshot fields are fictitious. */
function onTheWay(createdBy: string, createdAt: string): Fields {
  return {
    createdBy, createdAt, quoteId: `q-${id()}`, folio: 'D3-0268', origin: 'propio', description: 'Ramo de prueba',
    lines: '[{"type":"ajuste","label":"Envolver","applyFactor":false,"amountCents":100}]',
    state: 'en_camino', stateHistory: '[]', modality: 'envio', deliveryDate: createdAt.slice(0, 10), shiftId: 't1',
    itemsCents: 100, shippingCents: 25, totalCents: 125,
    address: 'Calle Ficticia 268', recipientName: 'Destinataria Ficticia Reloj', recipientPhone: '+523510000268',
    imageKeys: JSON.stringify([imageKey()]),
  };
}

function delivery(device: TestClient, deliveredAt: string, capturedAt: string): Fields {
  const by = device.link.uid;
  const event = { deliveredAt, deliveryCapturedAt: capturedAt, deliveryCapturedBy: by, receiverName: 'Receptora Ficticia Reloj', receiverRelation: 'Hermana' };
  return {
    state: 'entregado', ...event, deliveryHistory: JSON.stringify([event]),
    stateHistory: JSON.stringify([{ from: 'en_camino', to: 'entregado', at: capturedAt, by }]),
  };
}

describe('retención con la hora del servidor (#268)', () => {
  it('reloj atrasado: una clienta registrada hoy con fecha de hace 800 días no se borra y conserva su fecha', async () => {
    const device = await newClient();
    const now = Date.now();
    expect((await send(device, 'client', 'cl-268-atrasado', 'create', client(device, ago(800, now)), now))?.status).toBe('applied');

    await runRetention(env, step);

    const fields = await fieldsOf('client', 'cl-268-atrasado');
    expect(fields).toMatchObject({ name: 'Clienta Ficticia Reloj', phone: '+523510000077', createdAt: ago(800, now) });
    expect(fields).not.toHaveProperty('anonymizedAt');
    expect(await receivedOf('client', 'cl-268-atrasado')).toEqual({ createdAt: new Date(now).toISOString() });
  });

  it('reloj atrasado: un pedido entregado hoy con fecha de hace 40 días conserva a la destinataria', async () => {
    const device = await newClient();
    const now = Date.now();
    await legacy('order', 'p-268-atrasado', onTheWay(device.link.uid, ago(45, now)));
    const result = await send(device, 'order', 'p-268-atrasado', 'update', delivery(device, ago(40, now), ago(40, now)), now, 1);
    expect(result?.status).toBe('applied');

    await runRetention(env, step);

    const fields = await fieldsOf('order', 'p-268-atrasado');
    expect(fields).toMatchObject({ recipientName: 'Destinataria Ficticia Reloj', deliveredAt: ago(40, now) });
    expect(fields).not.toHaveProperty('anonymizedAt');
    expect(await receivedOf('order', 'p-268-atrasado')).toMatchObject({ deliveredAt: new Date(now).toISOString() });
  });

  it('reloj atrasado: una cotización de hoy con fecha vieja mantiene ocupada a su clienta y la clienta no se borra', async () => {
    const device = await newClient();
    const now = Date.now();
    // The client really is old; only her new quote carries a wrong date from the phone.
    await legacy('client', 'cl-268-ocupada', client(device, ago(800, now)));
    const quote = quoteFields(device, 1000, { createdAt: ago(800, now), clientId: 'cl-268-ocupada' });
    expect((await send(device, 'quote', 'q-268-ocupada', 'create', quote, now))?.status).toBe('applied');

    await runRetention(env, step);

    expect(await fieldsOf('client', 'cl-268-ocupada')).toMatchObject({ name: 'Clienta Ficticia Reloj' });
  });

  it('sin internet semanas: el borrador conserva su fecha real y su plazo cuenta desde que llegó', async () => {
    const device = await newClient();
    const now = Date.now();
    const draft = quoteFields(device, 1000, { createdAt: ago(120, now), imageKeys: JSON.stringify([imageKey()]) });
    expect((await send(device, 'quote', 'q-268-sin-red', 'create', draft, now - 30 * DAY))?.status).toBe('applied');

    await runRetention(env, step);

    const fields = await fieldsOf('quote', 'q-268-sin-red');
    expect(fields).toMatchObject({ createdAt: ago(120, now), imageKeys: draft.imageKeys });
    expect(fields).not.toHaveProperty('anonymizedAt');
  });

  it('plazo vencido de verdad: se borra igual que hoy, aunque se haya editado algo que no es personal', async () => {
    const device = await newClient();
    const now = Date.now();
    // Created and received 25 months ago; today the florist only changes the channel, which is not personal.
    expect((await send(device, 'client', 'cl-268-vencida', 'create', client(device, ago(760, now)), now - 760 * DAY))?.status).toBe('applied');
    expect((await send(device, 'client', 'cl-268-vencida', 'update', { channel: 'instagram' }, now, 1))?.status).toBe('applied');
    expect(await receivedOf('client', 'cl-268-vencida')).toEqual({ createdAt: ago(760, now) });
    // A draft that arrived late but whose period still ran out also goes.
    const draft = quoteFields(device, 1000, { createdAt: ago(120, now), imageKeys: JSON.stringify([imageKey()]) });
    expect((await send(device, 'quote', 'q-268-vencida', 'create', draft, now - 100 * DAY))?.status).toBe('applied');

    await runRetention(env, step);

    expect(await fieldsOf('client', 'cl-268-vencida')).toMatchObject({ anonymizedAt: expect.any(String), channel: 'instagram' });
    expect(await fieldsOf('client', 'cl-268-vencida')).not.toHaveProperty('name');
    expect(await fieldsOf('quote', 'q-268-vencida')).toMatchObject({ anonymizedAt: expect.any(String) });
  });

  it('reloj adelantado: el plazo cuenta desde la fecha del teléfono cuando es la más reciente', async () => {
    const device = await newClient();
    const now = Date.now();
    const sendQuote = async (quoteId: string, receivedAt: number) => {
      const fields = quoteFields(device, 1000, { createdAt: new Date(receivedAt).toISOString(), clientId: 'cl-268-adelantada', imageKeys: JSON.stringify([imageKey()]) });
      expect((await send(device, 'quote', quoteId, 'create', fields, receivedAt))?.status).toBe('applied');
      // The phone runs five hours ahead: its send date is later than the server's.
      const sentAt = new Date(receivedAt + 5 * HOUR);
      const validUntil = new Date(sentAt.getTime() + 3 * DAY).toISOString().slice(0, 10);
      const sent = await send(device, 'quote', quoteId, 'update', { status: 'enviada', sentAt: sentAt.toISOString().slice(0, 19) + 'Z', validUntil }, receivedAt, 1);
      expect(sent?.status).toBe('applied');
    };
    // Received 90 days and 3 hours ago, sent «90 days minus 2 hours ago» by the phone: still inside the 90 days.
    await sendQuote('q-268-adelantada-viva', now - 90 * DAY - 3 * HOUR);
    // Received 90 days and 7 hours ago: even the phone's later date is past the period.
    await sendQuote('q-268-adelantada-vencida', now - 90 * DAY - 7 * HOUR);

    await runRetention(env, step);

    expect(await fieldsOf('quote', 'q-268-adelantada-viva')).not.toHaveProperty('anonymizedAt');
    expect(await fieldsOf('quote', 'q-268-adelantada-vencida')).toMatchObject({ anonymizedAt: expect.any(String) });
  });

  it('datos de antes del cambio: sin hora de llegada se vencen por su fecha, como hoy, y editar no les agrega una', async () => {
    const device = await newClient();
    const now = Date.now();
    await legacy('client', 'cl-268-antigua-vencida', client(device, ago(760, now)));
    await legacy('client', 'cl-268-antigua-viva', client(device, ago(700, now)));
    expect((await send(device, 'client', 'cl-268-antigua-vencida', 'update', { channel: 'instagram' }, now, 1))?.status).toBe('applied');
    expect(await receivedOf('client', 'cl-268-antigua-vencida')).toBeNull();

    await runRetention(env, step);

    expect(await fieldsOf('client', 'cl-268-antigua-vencida')).toMatchObject({ anonymizedAt: expect.any(String) });
    expect(await fieldsOf('client', 'cl-268-antigua-viva')).toMatchObject({ name: 'Clienta Ficticia Reloj' });
  });

  it('venta en tienda: la cotización nueva o el borrador y el pedido guardan la hora de llegada; el pago no', async () => {
    const device = await newClient();
    const now = Date.now();
    const at = new Date(now).toISOString();
    const sale = async (quoteId: string, baseRevision: number) => {
      const oid = id();
      const accepted = quoteFields(device, 1000, { entry: 'mostrador', status: 'aceptada', acceptedAt: ago(400, now), createdAt: ago(400, now) });
      const fields = orderFields(device, quoteId, accepted, { folio: `${device.link.deviceCode}-0${baseRevision + 1}68`, state: 'confirmado', createdAt: ago(400, now) });
      const payment = { id: id(), fields: paymentFields(device, oid, 400) };
      const result = await send(device, 'order', oid, 'create', fields, now, undefined, { counterQuote: { fields: accepted, baseRevision }, initialPayment: payment });
      expect(result?.status).toBe('applied');
      return { oid, payment: payment.id };
    };
    const fresh = await sale('q-268-tienda', 0);
    expect(await receivedOf('quote', 'q-268-tienda')).toEqual({ createdAt: at, acceptedAt: at });
    expect(await receivedOf('order', fresh.oid)).toEqual({ createdAt: at });
    expect(await receivedOf('payment', fresh.payment)).toBeNull();

    // A draft that was already on the server: its creation keeps the earlier instant, the acceptance gets this one.
    const earlier = now - 10 * DAY;
    const draft = quoteFields(device, 1000, { entry: 'mostrador', createdAt: ago(400, now) });
    expect((await send(device, 'quote', 'q-268-borrador-tienda', 'create', draft, earlier))?.status).toBe('applied');
    await sale('q-268-borrador-tienda', 1);
    expect(await receivedOf('quote', 'q-268-borrador-tienda')).toEqual({ createdAt: new Date(earlier).toISOString(), acceptedAt: at });
  });

  it('reloj atrasado: un pedido cancelado hoy con fecha de hace 40 días conserva a la destinataria', async () => {
    const device = await newClient();
    const now = Date.now();
    await legacy('order', 'p-268-cancelado', onTheWay(device.link.uid, ago(45, now)));
    const by = device.link.uid;
    const cancel = {
      state: 'cancelado', cancelledAt: ago(40, now), cancelOutcome: 'ninguno',
      stateHistory: JSON.stringify([{ from: 'en_camino', to: 'cancelado', at: ago(40, now), by }]),
    };
    const result = await send(device, 'order', 'p-268-cancelado', 'update', cancel, now, 1);
    expect(result?.status).toBe('applied');

    await runRetention(env, step);

    expect(await fieldsOf('order', 'p-268-cancelado')).toMatchObject({ recipientName: 'Destinataria Ficticia Reloj', cancelledAt: ago(40, now) });
    expect(await receivedOf('order', 'p-268-cancelado')).toMatchObject({ cancelledAt: new Date(now).toISOString() });
  });

  it('«No la mandé» quita la hora del envío, borrar limpia todas, y la hora de llegada nunca viaja al teléfono', async () => {
    const device = await newClient();
    const now = Date.now();
    const created = now - 2 * DAY;
    const fields = quoteFields(device, 1000, { createdAt: new Date(created).toISOString(), clientId: 'cl-268-p06' });
    expect((await send(device, 'quote', 'q-268-p06', 'create', fields, created))?.status).toBe('applied');
    const sentAt = new Date(now - DAY).toISOString().slice(0, 19) + 'Z';
    const validUntil = new Date(now + 3 * DAY).toISOString().slice(0, 10);
    expect((await send(device, 'quote', 'q-268-p06', 'update', { status: 'enviada', sentAt, validUntil }, now - DAY, 1))?.status).toBe('applied');
    expect(await receivedOf('quote', 'q-268-p06')).toEqual({ createdAt: new Date(created).toISOString(), sentAt: new Date(now - DAY).toISOString() });
    const unsent = { status: 'borrador', sentAt: null, validUntil: null };
    expect((await send(device, 'quote', 'q-268-p06', 'update', unsent, now, 2))?.status).toBe('applied');
    expect(await receivedOf('quote', 'q-268-p06')).toEqual({ createdAt: new Date(created).toISOString() });

    const body = await pullBody(env, deviceOf(device), 0, 'epoca-ficticia');
    expect(body).toContain('q-268-p06');
    expect(body).not.toContain('"received"');

    expect((await send(device, 'client', 'cl-268-borrada', 'create', client(device, ago(1, now)), now))?.status).toBe('applied');
    expect((await send(device, 'client', 'cl-268-borrada', 'delete', {}, now, 1))?.status).toBe('applied');
    expect(await receivedOf('client', 'cl-268-borrada')).toBeNull();
  });
});
