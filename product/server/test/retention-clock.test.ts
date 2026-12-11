// #268: the retention period runs from the later of the phone's date and the moment the server received it, so a
// phone with a slow clock cannot make the retention clear data that arrived today. Fictitious data only.
import { env } from 'cloudflare:test';
import type { WorkflowStep } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION, type Fields, type Operation } from '../../shared/src/protocol/types';
import { runRetention } from '../src/backup';
import { PENDING_IMAGES_KEY, readPeriods, retentionCutoffs, retentionPage } from '../src/retention';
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

/** Field -> server instant of each retention date; null marks a date kept from before #268, without an instant. */
async function receivedOf(entity: string, entityId: string): Promise<Record<string, string | null> | null> {
  const row = await env.DB.prepare('SELECT received, fields FROM records WHERE entity = ? AND id = ?').bind(entity, entityId).first<{ received: string | null; fields: string }>();
  if (!row?.received) return null;
  const fields = JSON.parse(row.fields) as Fields;
  const entries = JSON.parse(row.received) as Record<string, { v: string; at?: string }>;
  // Every entry belongs to the date the record holds now.
  for (const [field, entry] of Object.entries(entries)) expect(entry.v).toBe(fields[field]);
  return Object.fromEntries(Object.entries(entries).map(([field, entry]) => [field, entry.at ?? null]));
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
    // Written before #268: migration 0004 ran after it.
    env.DB.prepare("UPDATE meta SET value = (SELECT CAST(MAX(seq) AS TEXT) FROM change_log) WHERE key = 'received_since_seq'"),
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
    // The edit marks the date as kept from before #268, without an instant: its period does not move.
    expect(await receivedOf('client', 'cl-268-antigua-vencida')).toEqual({ createdAt: null });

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
  it('segunda entrega el mismo día: corregir a «En camino» y volver a entregar con la misma fecha renueva la hora', async () => {
    const device = await newClient();
    const now = Date.now();
    const by = device.link.uid;
    await legacy('order', 'p-268-reentrega', onTheWay(by, ago(45, now)));
    // First delivery, received 40 days ago: past the 30 days on its own.
    expect((await send(device, 'order', 'p-268-reentrega', 'update', delivery(device, ago(40, now), ago(40, now)), now - 40 * DAY, 1))?.status).toBe('applied');
    const first = await fieldsOf('order', 'p-268-reentrega');
    const history = JSON.parse(String(first.stateHistory)) as unknown[];
    const back = { state: 'en_camino', stateHistory: JSON.stringify([...history, { from: 'entregado', to: 'en_camino', at: new Date(now - HOUR).toISOString(), by, reason: 'Se capturó en otro pedido' }]) };
    expect((await send(device, 'order', 'p-268-reentrega', 'update', back, now - HOUR, 2))?.status).toBe('applied');
    // Today the phone delivers again with the same date, to a new receiver.
    const again = JSON.parse(String((await fieldsOf('order', 'p-268-reentrega')).stateHistory)) as unknown[];
    const event = { deliveredAt: ago(40, now), deliveryCapturedAt: new Date(now).toISOString(), deliveryCapturedBy: by, receiverName: 'Receptora Nueva Ficticia', receiverRelation: 'Vecina' };
    const redelivery = {
      state: 'entregado', ...event,
      deliveryHistory: JSON.stringify([...(JSON.parse(String(first.deliveryHistory)) as unknown[]), event]),
      stateHistory: JSON.stringify([...again, { from: 'en_camino', to: 'entregado', at: new Date(now).toISOString(), by }]),
    };
    expect((await send(device, 'order', 'p-268-reentrega', 'update', redelivery, now, 3))?.status).toBe('applied');
    expect(await receivedOf('order', 'p-268-reentrega')).toMatchObject({ deliveredAt: new Date(now).toISOString() });

    await runRetention(env, step);

    const fields = await fieldsOf('order', 'p-268-reentrega');
    expect(fields).not.toHaveProperty('anonymizedAt');
    expect(fields).toMatchObject({ receiverName: 'Receptora Nueva Ficticia', recipientName: 'Destinataria Ficticia Reloj' });
  });

  it('una cotización que llega mientras corre la limpieza conserva a su clienta: se revisa en la misma escritura', async () => {
    const device = await newClient();
    const now = Date.now();
    await legacy('client', 'cl-268-carrera', client(device, ago(800, now)));
    const cut = retentionCutoffs((await readPeriods(env))!, new Date(now));
    let raced = false;
    const db = new Proxy(env.DB, {
      get(target, prop) {
        if (prop === 'batch') {
          return async (statements: D1PreparedStatement[]) => {
            if (!raced) {
              raced = true;
              // The quote arrives after the client was read as a candidate and before it is cleared.
              const quote = quoteFields(device, 1000, { createdAt: new Date(now).toISOString(), clientId: 'cl-268-carrera' });
              expect((await send(device, 'quote', 'q-268-carrera', 'create', quote, now))?.status).toBe('applied');
            }
            return target.batch(statements);
          };
        }
        const value = Reflect.get(target, prop) as unknown;
        return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
      },
    });

    const page = await retentionPage({ ...env, DB: db } as Env, 'client', cut, 0, new Date(now).toISOString());

    expect(raced).toBe(true);
    expect(page).toMatchObject({ anonymized: 0, skipped: 1 });
    expect(await fieldsOf('client', 'cl-268-carrera')).toMatchObject({ name: 'Clienta Ficticia Reloj' });
  });

  it('la foto de una cotización que cambió durante la limpieza no se borra; una falla de KV se reintenta en la siguiente', async () => {
    const device = await newClient();
    const now = Date.now();
    const [live, expired] = [imageKey(), imageKey()];
    for (const key of [live, expired]) await env.KV.put(`img:${key}`, 'foto ficticia');
    const draft = (key: string) => quoteFields(device, 1000, { createdAt: ago(120, now), imageKeys: JSON.stringify([key]) });
    await legacy('quote', 'q-268-viva', draft(live));
    const cut = retentionCutoffs((await readPeriods(env))!, new Date(now));
    let edited = false;
    const racing = new Proxy(env.DB, {
      get(target, prop) {
        if (prop === 'batch') {
          return async (statements: D1PreparedStatement[]) => {
            if (!edited) {
              edited = true;
              // A device edit lands between the read and the write: the write aborts and the quote stays alive.
              await target.prepare("UPDATE records SET revision = revision + 1 WHERE entity = 'quote' AND id = 'q-268-viva'").run();
            }
            return target.batch(statements);
          };
        }
        const value = Reflect.get(target, prop) as unknown;
        return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
      },
    });
    const first = await retentionPage({ ...env, DB: racing } as Env, 'quote', cut, 0, new Date(now).toISOString());
    expect(first).toMatchObject({ anonymized: 0, skipped: 1, deleted: 0 });
    expect(await env.KV.get(`img:${live}`)).toBe('foto ficticia');
    expect(await fieldsOf('quote', 'q-268-viva')).toMatchObject({ imageKeys: JSON.stringify([live]) });

    // The next one is cleared, but KV fails: the image stays on the pending list, never orphaned.
    await env.DB.prepare("UPDATE records SET deleted_at = '2026-12-11T00:00:00Z' WHERE entity = 'quote' AND id = 'q-268-viva'").run();
    await legacy('quote', 'q-268-vencida-kv', draft(expired));
    const failingKv = new Proxy(env.KV, {
      get(target, prop) {
        if (prop === 'delete') return async () => { throw new Error('kv_caido'); };
        const value = Reflect.get(target, prop) as unknown;
        return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
      },
    });
    const failed = await retentionPage({ ...env, KV: failingKv } as Env, 'quote', cut, 0, new Date(now).toISOString());
    expect(failed).toMatchObject({ anonymized: 1, outOfBudget: true });
    expect(await fieldsOf('quote', 'q-268-vencida-kv')).toMatchObject({ anonymizedAt: expect.any(String) });
    expect(await env.KV.get(`img:${expired}`)).toBe('foto ficticia');
    const pending = async () => (await env.DB.prepare('SELECT value FROM meta WHERE key = ?').bind(PENDING_IMAGES_KEY).first<{ value: string }>())?.value;
    expect(JSON.parse((await pending()) ?? '[]')).toEqual([expired]);

    await runRetention(env, step);

    expect(await env.KV.get(`img:${expired}`)).toBeNull();
    expect(JSON.parse((await pending()) ?? '[]')).toEqual([]);
  });

  it('reversa y vuelta a publicar: lo que entró con el código viejo cuenta desde su escritura en change_log', async () => {
    const device = await newClient();
    const now = Date.now();
    // And it redelivers today, with a slow clock, an order the new code had delivered 40 days ago: a stale entry.
    await legacy('order', 'p-268-reversa', onTheWay(device.link.uid, ago(50, now)));
    expect((await send(device, 'order', 'p-268-reversa', 'update', delivery(device, ago(40, now), ago(40, now)), now - 40 * DAY, 1))?.status).toBe('applied');
    const stale = await receivedOf('order', 'p-268-reversa');
    // During a revert the old Worker writes a client with a slow clock: no received entry, logged today.
    const oldCode = async (statements: D1PreparedStatement[]) => env.DB.batch(statements);
    await oldCode([
      env.DB.prepare("INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES ('client', 'cl-268-reversa', 'create', 'D0', ?)").bind(new Date(now).toISOString()),
      env.DB.prepare(
        "INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields) VALUES ('client', 'cl-268-reversa', 1, NULL, 'D0', last_insert_rowid(), last_insert_rowid(), NULL, ?)",
      ).bind(JSON.stringify(client(device, ago(800, now)))),
    ]);
    const written = new Date(now - HOUR).toISOString();
    const delivered = await fieldsOf('order', 'p-268-reversa');
    const by = device.link.uid;
    const event = { deliveredAt: ago(35, now), deliveryCapturedAt: written, deliveryCapturedBy: by, receiverName: 'Receptora Reversa Ficticia', receiverRelation: 'Vecina' };
    const redelivered = {
      ...delivered, ...event,
      deliveryHistory: JSON.stringify([...(JSON.parse(String(delivered.deliveryHistory)) as unknown[]), event]),
      stateHistory: JSON.stringify([...(JSON.parse(String(delivered.stateHistory)) as unknown[]),
        { from: 'entregado', to: 'en_camino', at: written, by, reason: 'Se capturó en otro pedido' }, { from: 'en_camino', to: 'entregado', at: written, by }]),
    };
    await oldCode([
      env.DB.prepare("INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES ('order', 'p-268-reversa', 'update', 'D0', ?)").bind(written),
      env.DB.prepare(
        "UPDATE records SET fields = ?, revision = revision + 1, seq = last_insert_rowid() WHERE entity = 'order' AND id = 'p-268-reversa'",
      ).bind(JSON.stringify(redelivered)),
    ]);

    await runRetention(env, step);

    expect(await fieldsOf('client', 'cl-268-reversa')).toMatchObject({ name: 'Clienta Ficticia Reloj' });
    expect(await fieldsOf('order', 'p-268-reversa')).toMatchObject({ receiverName: 'Receptora Reversa Ficticia' });
    // Once the new code is back, an edit fixes the entry at the time of that old write, so the period does not move again.
    expect((await send(device, 'order', 'p-268-reversa', 'update', { notes: 'Sin espinas' }, now, 3))?.status).toBe('applied');
    expect(await receivedOf('order', 'p-268-reversa')).toEqual({ createdAt: stale?.createdAt ?? null, deliveredAt: written });
  });

  it('una fecha ilegible del teléfono no se vence, como antes de #268', async () => {
    const device = await newClient();
    const now = Date.now();
    await legacy('client', 'cl-268-ilegible', client(device, 'fecha-ilegible'));
    await env.DB.prepare("UPDATE records SET received = ? WHERE entity = 'client' AND id = 'cl-268-ilegible'")
      .bind(JSON.stringify({ createdAt: { v: 'fecha-ilegible', at: ago(800, now) } })).run();

    await runRetention(env, step);

    expect(await fieldsOf('client', 'cl-268-ilegible')).not.toHaveProperty('anonymizedAt');
  });
});
