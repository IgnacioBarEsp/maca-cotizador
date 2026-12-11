// #268: the retention period runs from the later of the phone's date and the moment the server received it, so a
// phone with a slow clock cannot make the retention clear data that arrived today. Fictitious data only.
import { env } from 'cloudflare:test';
import type { WorkflowStep } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION, type Fields, type Operation } from '../../shared/src/protocol/types';
import { runBackup, runRetention } from '../src/backup';
import { decodePayload, decryptChunk, importPrivateKey, manifestKey, parseManifest, type ChunkPayload } from '../src/backup-format';
import { PENDING_IMAGES_KEY, RETENTION_STATUS_KEY, readPeriods, retentionCutoffs, retentionPage } from '../src/retention';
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
async function legacy(entity: string, entityId: string, fields: Fields, loggedAt = new Date().toISOString()): Promise<void> {
  await env.DB.batch([
    env.DB.prepare("INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES (?, ?, 'create', 'prueba', ?)").bind(entity, entityId, loggedAt),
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
    expect((JSON.parse((await pending()) ?? '[]') as string[]).map((entry) => entry.slice(0, 32))).toEqual([expired]);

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

  it('una fecha ilegible guardada antes de la validación cuenta desde la hora del servidor y se vence una vez', async () => {
    const device = await newClient();
    const now = Date.now();
    // An entry with the server's instant: the phone's date cannot be read, so the period runs from that instant.
    await legacy('client', 'cl-268-ilegible', client(device, '2026-12-11T25:00:00Z'));
    await env.DB.prepare("UPDATE records SET received = ? WHERE entity = 'client' AND id = 'cl-268-ilegible'")
      .bind(JSON.stringify({ createdAt: { v: '2026-12-11T25:00:00Z', at: ago(800, now) } })).run();
    // Without an entry, from before 0004: it counts from its last write, 800 days ago or today.
    await legacy('client', 'cl-268-ilegible-vieja', client(device, '2026-13-01T10:00:00Z'), ago(800, now));
    await legacy('client', 'cl-268-ilegible-nueva', client(device, '2026-13-01T10:00:00Z'), new Date(now).toISOString());

    await runRetention(env, step);

    expect(await fieldsOf('client', 'cl-268-ilegible')).toMatchObject({ anonymizedAt: expect.any(String), createdAt: '2026-12-11T25:00:00Z' });
    expect(await fieldsOf('client', 'cl-268-ilegible-vieja')).toMatchObject({ anonymizedAt: expect.any(String) });
    expect(await fieldsOf('client', 'cl-268-ilegible-nueva')).toMatchObject({ name: 'Clienta Ficticia Reloj' });
  });

  it('una fecha ilegible de antes no traba la sincronización: editar otro campo se aplica y fija la hora una sola vez', async () => {
    const device = await newClient();
    const now = Date.now();
    await legacy('client', 'cl-268-ilegible-edita', client(device, '2026-12-11T25:00:00Z'), ago(10, now));
    expect((await send(device, 'client', 'cl-268-ilegible-edita', 'update', { channel: 'instagram' }, now, 1))?.status).toBe('applied');
    // The date had no time: it keeps the one of its last write, not the time of this edit.
    expect(await receivedOf('client', 'cl-268-ilegible-edita')).toEqual({ createdAt: ago(10, now) });
    expect((await send(device, 'client', 'cl-268-ilegible-edita', 'update', { channel: 'whatsapp' }, now + HOUR, 2))?.status).toBe('applied');
    expect(await receivedOf('client', 'cl-268-ilegible-edita')).toEqual({ createdAt: ago(10, now) });
  });

  it('una fecha que no existe ya no entra: el alta, la edición y el pago la rechazan', async () => {
    const device = await newClient();
    const now = Date.now();
    expect(await send(device, 'client', 'cl-268-31feb', 'create', client(device, '2026-02-31T10:00:00Z'), now))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:createdAt:instante' });
    expect(await send(device, 'client', 'cl-268-hora25', 'create', client(device, '2026-12-10T25:00:00Z'), now))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:createdAt:instante' });
    const draft = quoteFields(device, 1000, { createdAt: new Date(now - DAY).toISOString() });
    expect((await send(device, 'quote', 'q-268-minuto61', 'create', draft, now))?.status).toBe('applied');
    expect(await send(device, 'quote', 'q-268-minuto61', 'update', { status: 'cancelada', closedAt: '2026-12-10T10:61:00Z' }, now, 1))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:closedAt:instante' });
    expect(await send(device, 'payment', 'pg-268-mes13', 'append', paymentFields(device, 'p-268-no-existe', 100, { createdAt: '2026-13-01T10:00:00Z' }), now))
      .toMatchObject({ status: 'invalid', reason: 'bad_fields:createdAt:instante' });
  });

  it('anonimizar no es actividad: un pedido de antes de 0004 no deja ocupada a su clienta vencida, y otra corrida no mueve nada', async () => {
    const device = await newClient();
    const now = Date.now();
    await legacy('client', 'cl-268-vieja-pedido', client(device, ago(800, now)));
    await legacy('order', 'p-268-viejo', { ...onTheWay(device.link.uid, ago(800, now)), clientId: 'cl-268-vieja-pedido', ...delivery(device, ago(800, now), ago(800, now)) });
    await legacy('client', 'cl-268-vieja-borrador', client(device, ago(800, now)));
    await legacy('quote', 'q-268-viejo', quoteFields(device, 1000, { createdAt: ago(800, now), clientId: 'cl-268-vieja-borrador', imageKeys: JSON.stringify([imageKey()]) }));

    await runRetention(env, step);

    // The order and the draft go, and so do their clients, on the same run, as before #268.
    expect(await fieldsOf('order', 'p-268-viejo')).toMatchObject({ anonymizedAt: expect.any(String) });
    expect(await fieldsOf('quote', 'q-268-viejo')).toMatchObject({ anonymizedAt: expect.any(String) });
    expect(await fieldsOf('client', 'cl-268-vieja-pedido')).toMatchObject({ anonymizedAt: expect.any(String) });
    expect(await fieldsOf('client', 'cl-268-vieja-borrador')).toMatchObject({ anonymizedAt: expect.any(String) });
    // Their dates keep today's rule, without an instant, so the cleanup time never counts.
    expect(await receivedOf('order', 'p-268-viejo')).toEqual({ createdAt: null, deliveredAt: null });
    const rows = async () => (await env.DB.prepare("SELECT id, received, revision, seq FROM records WHERE id IN ('p-268-viejo', 'q-268-viejo', 'cl-268-vieja-pedido') ORDER BY id").all()).results;
    const first = await rows();

    await runRetention(env, step);

    expect(await rows()).toEqual(first);
  });

  it('anonimizar no es actividad: lo de un Worker revertido conserva la hora de su escritura y la clienta vencida se borra a tiempo', async () => {
    const device = await newClient();
    const now = Date.now();
    await legacy('client', 'cl-268-revertida-vencida', client(device, ago(800, now)));
    await legacy('client', 'cl-268-revertida-viva', client(device, ago(800, now)));
    // Written by the old code after 0004: no received entry, logged when it was written.
    const oldCode = async (orderId: string, clientId: string, days: number) => env.DB.batch([
      env.DB.prepare("INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES ('order', ?, 'create', 'D0', ?)").bind(orderId, ago(days, now)),
      env.DB.prepare(
        "INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields) VALUES ('order', ?, 1, NULL, 'D0', last_insert_rowid(), last_insert_rowid(), NULL, ?)",
      ).bind(orderId, JSON.stringify({ ...onTheWay(device.link.uid, ago(days, now)), clientId, ...delivery(device, ago(days, now), ago(days, now)) })),
    ]);
    await oldCode('p-268-revertido-vencido', 'cl-268-revertida-vencida', 760);
    await oldCode('p-268-revertido-vivo', 'cl-268-revertida-viva', 60);

    await runRetention(env, step);

    expect(await fieldsOf('order', 'p-268-revertido-vencido')).toMatchObject({ anonymizedAt: expect.any(String) });
    expect(await fieldsOf('order', 'p-268-revertido-vivo')).toMatchObject({ anonymizedAt: expect.any(String) });
    expect(await fieldsOf('client', 'cl-268-revertida-vencida')).toMatchObject({ anonymizedAt: expect.any(String) });
    // The order delivered 60 days ago still keeps its client, from that write and not from the cleanup.
    expect(await fieldsOf('client', 'cl-268-revertida-viva')).toMatchObject({ name: 'Clienta Ficticia Reloj' });
    expect(await receivedOf('order', 'p-268-revertido-vivo')).toEqual({ createdAt: ago(60, now), deliveredAt: ago(60, now) });
    const first = await receivedOf('order', 'p-268-revertido-vivo');

    await runRetention(env, step);

    expect(await receivedOf('order', 'p-268-revertido-vivo')).toEqual(first);
    expect(await fieldsOf('client', 'cl-268-revertida-viva')).toMatchObject({ name: 'Clienta Ficticia Reloj' });
  });

  it('sin una hora confiable de un Worker revertido, el plazo cuenta una sola vez desde la primera escritura del código nuevo', async () => {
    const device = await newClient();
    const now = Date.now();
    await env.DB.batch([
      env.DB.prepare("INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES ('client', 'cl-268-sin-hora', 'create', 'D0', 'hora-rota')"),
      env.DB.prepare(
        "INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields) VALUES ('client', 'cl-268-sin-hora', 1, NULL, 'D0', last_insert_rowid(), last_insert_rowid(), NULL, ?)",
      ).bind(JSON.stringify(client(device, ago(800, now)))),
    ]);

    await runRetention(env, step);
    expect(await fieldsOf('client', 'cl-268-sin-hora')).toMatchObject({ name: 'Clienta Ficticia Reloj' });

    expect((await send(device, 'client', 'cl-268-sin-hora', 'update', { channel: 'instagram' }, now, 1))?.status).toBe('applied');
    expect(await receivedOf('client', 'cl-268-sin-hora')).toEqual({ createdAt: new Date(now).toISOString() });
    expect((await send(device, 'client', 'cl-268-sin-hora', 'update', { channel: 'whatsapp' }, now + DAY, 2))?.status).toBe('applied');
    expect(await receivedOf('client', 'cl-268-sin-hora')).toEqual({ createdAt: new Date(now).toISOString() });
  });
});

/** Lets every call through, except the methods named in `overrides`. */
function intercept<T extends object>(target: T, overrides: Record<string, (...args: never[]) => unknown>): T {
  return new Proxy(target, {
    get(object, prop) {
      if (typeof prop === 'string' && prop in overrides) return overrides[prop];
      const value = Reflect.get(object, prop) as unknown;
      return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(object) : value;
    },
  });
}

const failingKv = () => intercept(env.KV, { delete: async () => { throw new Error('kv_caido'); } });
const pendingKeys = async (): Promise<string[]> => {
  const row = await env.DB.prepare('SELECT value FROM meta WHERE key = ?').bind(PENDING_IMAGES_KEY).first<{ value: string }>();
  return (JSON.parse(row?.value ?? '[]') as string[]).map((entry) => entry.slice(0, 32));
};
const retentionStatus = async () => JSON.parse((await env.KV.get(RETENTION_STATUS_KEY)) ?? '{}') as Record<string, unknown>;

// Second adversarial review by Codex (CX-268R2) on 5c65a41. Each case failed on that commit.
describe('retención: segunda revisión de Codex (#268)', () => {
  it('una foto que un borrador nuevo reutiliza no se borra aunque se anonimice la cotización vencida que la tenía', async () => {
    const device = await newClient();
    const now = Date.now();
    const shared = imageKey();
    await env.KV.put(`img:${shared}`, 'foto ficticia');
    await legacy('quote', 'q-268-foto-vencida', quoteFields(device, 1000, { createdAt: ago(120, now), imageKeys: JSON.stringify([shared]) }));
    const cut = retentionCutoffs((await readPeriods(env))!, new Date(now));
    let synced = false;
    const db = intercept(env.DB, {
      batch: async (statements: D1PreparedStatement[]) => {
        const result = await env.DB.batch(statements);
        if (!synced) {
          synced = true;
          // After the expired quote is anonymized and before its images are checked, a new draft arrives with the same photo.
          const draft = quoteFields(device, 1000, { createdAt: new Date(now).toISOString(), imageKeys: JSON.stringify([shared]) });
          expect((await send(device, 'quote', 'q-268-foto-nueva', 'create', draft, now))?.status).toBe('applied');
        }
        return result;
      },
    });

    const page = await retentionPage({ ...env, DB: db } as Env, 'quote', cut, 0, new Date(now).toISOString());

    expect(synced).toBe(true);
    expect(page).toMatchObject({ anonymized: 1 });
    expect(await fieldsOf('quote', 'q-268-foto-vencida')).toMatchObject({ anonymizedAt: expect.any(String) });
    expect(await env.KV.get(`img:${shared}`)).toBe('foto ficticia');
    expect((await fieldsOf('quote', 'q-268-foto-nueva')).imageKeys).toBe(JSON.stringify([shared]));
    expect(await pendingKeys()).toEqual([]);
  });

  it('dos cotizaciones vencidas con la misma foto se anonimizan en la misma página y la foto se borra', async () => {
    const device = await newClient();
    const now = Date.now();
    const shared = imageKey();
    await env.KV.put(`img:${shared}`, 'foto ficticia');
    for (const quoteId of ['q-268-par-1', 'q-268-par-2']) {
      await legacy('quote', quoteId, quoteFields(device, 1000, { createdAt: ago(120, now), imageKeys: JSON.stringify([shared]) }));
    }

    await runRetention(env, step);

    for (const quoteId of ['q-268-par-1', 'q-268-par-2']) expect(await fieldsOf('quote', quoteId)).toMatchObject({ anonymizedAt: expect.any(String) });
    expect(await env.KV.get(`img:${shared}`)).toBeNull();
  });

  it('una corrida retira solo sus avisos de foto pendiente: lo que otra anotó mientras tanto se reintenta', async () => {
    const device = await newClient();
    const now = Date.now();
    const key = imageKey();
    await env.KV.put(`img:${key}`, 'foto ficticia');
    const draft = () => quoteFields(device, 1000, { createdAt: ago(120, now), imageKeys: JSON.stringify([key]) });
    await legacy('quote', 'q-268-corrida-a', draft());
    const cut = retentionCutoffs((await readPeriods(env))!, new Date(now));
    let paused = false;
    const kvA = intercept(env.KV, {
      delete: async (name: string) => {
        await env.KV.delete(name);
        if (paused) return;
        paused = true;
        // Run A deleted the image and pauses before taking it off the list. The phone uploads it again, run B
        // anonymizes another quote that holds it, and KV fails for B.
        await env.KV.put(`img:${key}`, 'foto ficticia');
        await legacy('quote', 'q-268-corrida-b', draft());
        expect(await retentionPage({ ...env, KV: failingKv() } as Env, 'quote', cut, 0, new Date(now).toISOString())).toMatchObject({ anonymized: 1, outOfBudget: true });
      },
    });

    await retentionPage({ ...env, KV: kvA } as Env, 'quote', cut, 0, new Date(now).toISOString());

    expect(paused).toBe(true);
    expect(await fieldsOf('quote', 'q-268-corrida-b')).toMatchObject({ anonymizedAt: expect.any(String) });
    expect(await env.KV.get(`img:${key}`)).toBe('foto ficticia');
    // Run B's annotation is still there, so the next run deletes the image.
    expect(await pendingKeys()).toEqual([key]);

    await runRetention(env, step);

    expect(await env.KV.get(`img:${key}`)).toBeNull();
    expect(await pendingKeys()).toEqual([]);
  });

  it('una anonimización entre la copia de records y la de meta deja la foto en la copia: en el registro o en la lista pendiente', async () => {
    const device = await newClient();
    const now = Date.now();
    const key = imageKey();
    await env.KV.put(`img:${key}`, 'foto ficticia');
    await legacy('quote', 'q-268-respaldo', quoteFields(device, 1000, { createdAt: ago(120, now), imageKeys: JSON.stringify([key]) }));
    const cut = retentionCutoffs((await readPeriods(env))!, new Date(now));
    let between = false;
    // The retention of this run is not the one that races: another run anonymizes between the two reads, and KV fails.
    const racing = {
      do: async (name: string, callback: () => Promise<unknown>) => {
        if (name === 'retencion-inicio') return null;
        const result = await callback();
        if (!between && (name === 'meta-0' || name === 'records-0')) {
          between = true;
          expect(await retentionPage({ ...env, KV: failingKv() } as Env, 'quote', cut, 0, new Date(now).toISOString())).toMatchObject({ anonymized: 1 });
        }
        return result;
      },
    } as unknown as WorkflowStep;

    expect(await runBackup(env, racing, '2026-12-11')).toBe('ok');

    expect(between).toBe(true);
    const manifest = parseManifest((await env.KV.get(manifestKey('2026-12-11'))) ?? '');
    const privateKey = await importPrivateKey(env.TEST_BACKUP_PRIVATE_JWK);
    const payloads: ChunkPayload[] = [];
    for (const table of manifest.tables) {
      for (const chunk of table.chunks) {
        payloads.push(decodePayload(await decryptChunk(privateKey, chunk.key, new Uint8Array((await env.KV.get(chunk.key, 'arrayBuffer')) ?? new ArrayBuffer(0)))));
      }
    }
    const rows = (table: string) => payloads.filter((payload) => payload.table === table).flatMap((payload) => payload.rows);
    const quote = rows('records').find((row) => row.entity === 'quote' && row.id === 'q-268-respaldo');
    const referenced = String(JSON.parse(String(quote?.fields ?? '{}')).imageKeys ?? '').includes(key);
    const pendingRow = rows('meta').find((row) => row.key === PENDING_IMAGES_KEY);
    const pending = (JSON.parse(String(pendingRow?.value ?? '[]')) as string[]).some((entry) => entry.startsWith(key));
    expect(await env.KV.get(`img:${key}`)).toBe('foto ficticia');
    expect(referenced || pending).toBe(true);
  });

  it('una fecha legada que SQLite mueve de día cuenta desde la hora del servidor: ni se borra antes ni se queda para siempre', async () => {
    const device = await newClient();
    const now = Date.now();
    // Written by the old Worker before 0004. SQLite reads 31 February as 3 March and hour 24 as the next day.
    await legacy('client', 'cl-268-31-feb', client(device, '2023-02-31T10:00:00Z'), ago(5, now));
    await legacy('client', 'cl-268-hora-24', client(device, '2099-12-11T24:30:00Z'), ago(800, now));

    await runRetention(env, step);

    expect(await fieldsOf('client', 'cl-268-31-feb')).toMatchObject({ name: 'Clienta Ficticia Reloj' });
    expect(await fieldsOf('client', 'cl-268-hora-24')).toMatchObject({ anonymizedAt: expect.any(String) });
    // An edit fixes the entry at the record's last write, never at today's.
    expect((await send(device, 'client', 'cl-268-31-feb', 'update', { channel: 'instagram' }, now, 1))?.status).toBe('applied');
    expect(await receivedOf('client', 'cl-268-31-feb')).toEqual({ createdAt: ago(5, now) });
  });

  it('un título que parece una fecha que no existe se acepta: solo se revisan los campos que son instantes', async () => {
    const device = await newClient();
    const now = Date.now();
    const draft = quoteFields(device, 1000, { createdAt: new Date(now).toISOString(), title: '2026-02-31T10:00:00Z' });
    expect((await send(device, 'quote', 'q-268-titulo', 'create', draft, now))?.status).toBe('applied');
    expect((await send(device, 'quote', 'q-268-titulo-fecha', 'create', { ...draft, createdAt: '2026-02-31T10:00:00Z' }, now))).toMatchObject({ status: 'invalid' });
  });

  it('si una corrida salta un registro vencido porque cambió a medio camino, el estado dice incompleto y la siguiente lo borra', async () => {
    const device = await newClient();
    const now = Date.now();
    await legacy('client', 'cl-268-saltada', client(device, ago(800, now)));
    let changed = false;
    const db = intercept(env.DB, {
      batch: async (statements: D1PreparedStatement[]) => {
        if (!changed) {
          changed = true;
          await env.DB.prepare("UPDATE records SET revision = revision + 1 WHERE entity = 'client' AND id = 'cl-268-saltada'").run();
        }
        return env.DB.batch(statements);
      },
    });

    await runRetention({ ...env, DB: db } as Env, step);

    expect(changed).toBe(true);
    expect(await fieldsOf('client', 'cl-268-saltada')).toMatchObject({ name: 'Clienta Ficticia Reloj' });
    expect(await retentionStatus()).toMatchObject({ estado: 'incompleto', clientas: 0 });

    await runRetention(env, step);

    expect(await fieldsOf('client', 'cl-268-saltada')).toMatchObject({ anonymizedAt: expect.any(String) });
    expect(await retentionStatus()).toMatchObject({ estado: 'ok', clientas: 1 });
  });

  it('sin el marcador de 0004 la retención se pausa y lo dice, en vez de borrar por la fecha del teléfono', async () => {
    const device = await newClient();
    const now = Date.now();
    await legacy('client', 'cl-268-sin-marcador', client(device, ago(800, now)));
    await env.DB.prepare("DELETE FROM meta WHERE key = 'received_since_seq'").run();

    await runRetention(env, step);

    expect(await fieldsOf('client', 'cl-268-sin-marcador')).toMatchObject({ name: 'Clienta Ficticia Reloj' });
    expect(await retentionStatus()).toEqual({ estado: 'sin_marcador', en: expect.any(String) });
  });

  it('la reparación de la guía 06 repone el marcador sin tratar como de antes lo que llegó después de 0004', async () => {
    // Same SQL as «Si dice sin_marcador» in docs/residencia/guia/06 RESPALDO Y RESTAURACION.md: the last seq written
    // before 0004 was applied, read from d1_migrations, so a record a reverted Worker wrote afterwards still counts
    // from its write in change_log and not from the phone's date.
    const repair =
      "INSERT OR REPLACE INTO meta (key, value) SELECT 'received_since_seq', CAST(COALESCE(MAX(seq), 0) AS TEXT) FROM change_log " +
      "WHERE julianday(at) < (SELECT julianday(applied_at) FROM d1_migrations WHERE name = '0004_record_received.sql')";
    const device = await newClient();
    const now = Date.now();
    await legacy('client', 'cl-268-antes', client(device, ago(800, now)), ago(799, now));
    await legacy('client', 'cl-268-reparado', client(device, ago(800, now)));
    await env.DB.prepare("DELETE FROM meta WHERE key = 'received_since_seq'").run();

    await env.DB.prepare(repair).run();
    await runRetention(env, step);

    expect(await retentionStatus()).toMatchObject({ estado: 'ok' });
    expect(await fieldsOf('client', 'cl-268-reparado')).toMatchObject({ name: 'Clienta Ficticia Reloj' });
    expect(await fieldsOf('client', 'cl-268-antes')).toMatchObject({ anonymizedAt: expect.any(String) });
  });
});
