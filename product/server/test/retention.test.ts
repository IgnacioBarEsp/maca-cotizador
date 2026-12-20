import { env } from 'cloudflare:test';
import type { WorkflowStep } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { PERSONAL_FIELDS, validateRecord } from '../../shared/src/domain/dictionary';
import type { Fields, Operation } from '../../shared/src/protocol/types';
import { decodePayload, decryptChunk, importPrivateKey, manifestKey, parseManifest, STATUS_KEY } from '../src/backup-format';
import { runBackup, runRetention } from '../src/backup';
import { countingDb, D1_QUERY_LIMIT, QueryBudget } from '../src/db-budget';
import type { Env } from '../src/env';
import { PENDING_IMAGES_KEY, RETENTION_PAGE, RETENTION_STATUS_KEY, pendingImageStatements, retentionCutoffs, retentionPage } from '../src/retention';
import { push } from '../src/sync';
import { deviceOf, newClient, serverRecord } from './helpers';

// Runs each step directly, as the Workflow would, without its persistence.
const step = { do: async (_name: string, callback: () => Promise<unknown>) => callback() } as unknown as WorkflowStep;

const DAY = 24 * 60 * 60 * 1000;
const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();
const imageKey = () => crypto.randomUUID().replaceAll('-', '');
const author = { createdBy: 'staff-test' };

async function put(entity: string, id: string, fields: Fields): Promise<void> {
  await env.DB.batch([
    env.DB.prepare("INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES (?, ?, 'create', 'prueba', ?)").bind(entity, id, new Date().toISOString()),
    env.DB.prepare(
      "INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields) VALUES (?, ?, 1, NULL, 'D0', last_insert_rowid(), last_insert_rowid(), NULL, ?)",
    ).bind(entity, id, JSON.stringify(fields)),
    // Rows put directly stand for data written before #268: they keep the rule of the phone's dates.
    env.DB.prepare("UPDATE meta SET value = (SELECT CAST(MAX(seq) AS TEXT) FROM change_log) WHERE key = 'received_since_seq'"),
  ]);
}

async function fieldsOf(entity: string, id: string): Promise<Fields> {
  return JSON.parse((await serverRecord(entity, id))?.fields ?? '{}') as Fields;
}

async function retentionChanges(): Promise<number> {
  return (await env.DB.prepare("SELECT COUNT(*) AS n FROM change_log WHERE actor = 'retencion'").first<{ n: number }>())?.n ?? 0;
}

function deliveredOrder(days: number, patch: Fields = {}): Fields {
  const event = { deliveredAt: ago(days), deliveryCapturedAt: ago(days), deliveryCapturedBy: 'staff-test', receiverName: 'Receptora Ficticia', receiverRelation: 'Hermana' };
  return {
    ...author, createdAt: ago(days + 5), quoteId: `q-${crypto.randomUUID()}`, folio: 'D3-0120', origin: 'propio', description: 'Ramo de prueba',
    lines: '[{"type":"ajuste","label":"Envolver","applyFactor":false,"amountCents":100}]',
    state: 'entregado', stateHistory: '[]', modality: 'envio', deliveryDate: ago(days).slice(0, 10), shiftId: 't1',
    itemsCents: 100, shippingCents: 25, totalCents: 125,
    address: 'Calle Ficticia 1', addressRefs: 'Portón verde', recipientName: 'Destinataria Ficticia', recipientPhone: '+523510000000',
    cardMessage: 'Feliz día ficticio', imageKeys: JSON.stringify([imageKey()]), notes: 'Sin espinas',
    ...event, deliveryHistory: JSON.stringify([event]),
    ...patch,
  };
}

const clientRecord = (days: number, name = 'Clienta Ficticia'): Fields =>
  ({ ...author, createdAt: ago(days), name, phone: '+523510000001', channel: 'whatsapp', notes: 'Le gustan los tulipanes' });

const operation = (device: Awaited<ReturnType<typeof newClient>>, entity: Operation['entity'], entityId: string, fields: Fields, baseRevision: number): Operation =>
  ({ opId: crypto.randomUUID(), deviceId: device.link.deviceId, entity, entityId, kind: 'update', fields, protocolVersion: 1, baseRevision });

describe('retención y anonimización (#97)', () => {
  it('runRetention olvida cuentas sin_acceso de más de 90 días aunque no haya plazos de registros', async () => {
    const old = new Date(Date.now() - 91 * 24 * 60 * 60 * 1000).toISOString();
    const recent = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString();
    await env.DB.batch([
      env.DB.prepare("INSERT INTO accounts (uid, email, name, role, status, permissions, removed_at, removed_by) VALUES ('uid-cuenta-vieja', 'vieja@ejemplo.test', 'Vieja Ficticia', 'colaboradora', 'activa', '[]', ?, 'uid-otra')").bind(old),
      env.DB.prepare("INSERT INTO accounts (uid, email, name, role, status, permissions, removed_at, removed_by) VALUES ('uid-cuenta-reciente', 'reciente@ejemplo.test', 'Reciente Ficticia', 'colaboradora', 'activa', '[]', ?, 'uid-otra')").bind(recent),
    ]);
    await runRetention(env, step);
    expect(await env.DB.prepare("SELECT uid FROM accounts WHERE uid = 'uid-cuenta-vieja'").first()).toBeNull();
    expect(await env.DB.prepare("SELECT uid FROM accounts WHERE uid = 'uid-cuenta-reciente'").first()).not.toBeNull();
    await env.DB.prepare("DELETE FROM accounts WHERE uid = 'uid-cuenta-reciente'").run();
  });

  it('anonimiza el pedido entregado vencido, purga sus imágenes y el dispositivo no puede devolver el dato', async () => {
    const old = deliveredOrder(31);
    const recent = deliveredOrder(29);
    const cancelled = deliveredOrder(40, { state: 'cancelado', cancelledAt: ago(40), cancelOutcome: 'ninguno' });
    const [oldId, recentId, cancelledId] = ['p-vencido', 'p-reciente', 'p-cancelado'];
    for (const [id, fields] of [[oldId, old], [recentId, recent], [cancelledId, cancelled]] as const) {
      const [key] = JSON.parse(String(fields.imageKeys)) as [string];
      fields.imageNotes = JSON.stringify({ [key]: 'Diseño de ficción' });
      await put('order', id, fields);
      for (const key of JSON.parse(String(fields.imageKeys)) as string[]) await env.KV.put(`img:${key}`, 'imagen');
    }
    const device = await newClient();
    await device.engine.sync();

    await runRetention(env, step);

    for (const id of [oldId, cancelledId]) {
      const fields = await fieldsOf('order', id);
      for (const key of PERSONAL_FIELDS.order ?? []) expect(fields).not.toHaveProperty(key);
      expect(fields).not.toHaveProperty('imageNotes');
      expect(fields).toMatchObject({ folio: 'D3-0120', totalCents: 125, notes: 'Sin espinas', anonymizedAt: expect.any(String) });
      expect(validateRecord('order', fields)).toBeNull();
      expect(JSON.stringify(fields)).not.toMatch(/Ficticia|Portón|Feliz|Hermana|\+5235/);
    }
    expect((await fieldsOf('order', recentId)).recipientName).toBe('Destinataria Ficticia');
    expect((await fieldsOf('order', recentId)).imageNotes).toBe(recent.imageNotes);
    expect(await env.KV.get(`img:${(JSON.parse(String(old.imageKeys)) as string[])[0]}`)).toBeNull();
    expect(await env.KV.get(`img:${(JSON.parse(String(recent.imageKeys)) as string[])[0]}`)).toBe('imagen');
    expect(JSON.parse((await env.KV.get(RETENTION_STATUS_KEY)) ?? '{}')).toMatchObject({ estado: 'ok', pedidos: 2 });

    // The device receives the change on its next pull, like any other.
    await device.engine.sync();
    const local = await device.store.getRecord('order', oldId);
    expect(local?.fields.anonymizedAt).toEqual(expect.any(String));
    expect(local?.fields).not.toHaveProperty('recipientName');
    expect(local?.fields).not.toHaveProperty('imageNotes');

    const revision = (await serverRecord('order', oldId))?.revision ?? 0;
    const budget = new QueryBudget();
    const send = (fields: Fields) => push({ ...env, DB: countingDb(env.DB, budget) } as Env, deviceOf(device), [operation(device, 'order', oldId, fields, revision)], budget, Date.now());
    expect((await send({ recipientName: 'Otra Vez' })).results[0]).toMatchObject({ status: 'invalid', reason: 'anonymized' });
    expect((await send({ imageNotes: String(old.imageNotes) })).results[0]).toMatchObject({ status: 'invalid', reason: 'anonymized' });
    expect((await send({ notes: 'Nota de producción' })).results[0]).toMatchObject({ status: 'applied' });

    // A second run the same day changes nothing.
    const before = await retentionChanges();
    await runRetention(env, step);
    expect(await retentionChanges()).toBe(before);
  });

  it('anonimiza el booking legacy sin dejar PII libre, conserva lo operativo y el diccionario lo acepta al persistir', async () => {
    const history: Fields[] = [
      { from: 'confirmado', to: 'en_produccion', at: ago(35), by: 'staff-test' },
      { from: 'en_produccion', to: 'listo', at: ago(34), by: 'staff-test' },
      { from: 'listo', to: 'en_camino', at: ago(33), by: 'staff-test' },
      { from: 'en_camino', to: 'listo', at: ago(32), by: 'staff-test', reason: 'Corrección por Sofía Ficticia' },
      { from: 'listo', to: 'en_camino', at: ago(31), by: 'staff-test' },
      { from: 'en_camino', to: 'entregado', at: ago(31), by: 'staff-test' },
    ];
    const overrides: Fields[] = [
      { rule: 'anticipo', reason: 'Acuerdo privado con Sofía Ficticia', at: ago(36), by: 'staff-test' },
      { rule: 'entrega', reason: 'Excepción · Acuerdo privado con Sofía Ficticia', at: ago(32), by: 'staff-test' },
      { rule: 'entrega', reason: 'Cambió la entrega a 2026-11-19 · Turno 1', at: ago(32), by: 'staff-test' },
    ];
    const legacy = deliveredOrder(31, {
      stateHistory: JSON.stringify(history),
      ruleOverrides: JSON.stringify(overrides),
      deliveryJob117: 'Aniversario de Sofía Ficticia',
      deliveryDriver117: 'Ana Ficticia',
      deliveryReason117: 'Acuerdo privado con Sofía Ficticia',
    });
    const booking = JSON.stringify({
      version: 'v1',
      option: 'opcion-ficticia',
      answeredAt: ago(36),
      job: 'Aniversario de Sofía Ficticia',
      buyer: 'Sofía Ficticia',
      channel: 'WhatsApp',
      zone: 'Centro',
      shift: 'Turno 1',
      driver: 'Ana Ficticia',
      surprise: false,
      paidAt: ago(36),
      reason: 'Acuerdo privado con Sofía Ficticia',
      receivedBy: 'Sofía Ficticia',
    });
    const legacyWithBooking = { ...legacy, booking117: booking };
    expect(validateRecord('order', legacy)).toBeNull();
    expect(validateRecord('order', legacyWithBooking)).toBeNull();
    await put('order', 'p-legacy-sin-booking', legacy);
    await put('order', 'p-legacy-con-booking', legacyWithBooking);

    await runRetention(env, step);

    for (const id of ['p-legacy-sin-booking', 'p-legacy-con-booking']) {
      const stored = JSON.parse(String((await serverRecord('order', id))?.fields)) as Fields;
      expect(validateRecord('order', stored)).toBeNull();
      for (const key of ['deliveryJob117', 'deliveryDriver117', 'deliveryReason117', 'booking117']) {
        expect(stored).not.toHaveProperty(key);
      }
      expect(stored).toMatchObject({
        folio: 'D3-0120',
        deliveryDate: legacy.deliveryDate,
        state: 'entregado',
        itemsCents: 100,
        shippingCents: 25,
        totalCents: 125,
        deliveredAt: expect.any(String),
        anonymizedAt: expect.any(String),
      });
      expect(JSON.parse(String(stored.stateHistory))).toEqual(history.map((entry) => (
        entry.reason ? { ...entry, reason: 'Excepción' } : entry
      )));
      expect(JSON.parse(String(stored.ruleOverrides))).toEqual(overrides.map((entry) => ({ ...entry, reason: 'Excepción' })));
      expect((JSON.parse(String(stored.deliveryHistory)) as Fields[])[0]).toMatchObject({ receiverName: null, receiverRelation: null });
      expect(JSON.stringify(stored)).not.toMatch(/Sofía|Ana Ficticia|Acuerdo privado|Receptora Ficticia|Hermana|Turno 1|Centro/);
    }

    const before = await retentionChanges();
    await runRetention(env, step);
    expect(await retentionChanges()).toBe(before);
  });

  it('el teléfono se queda sin el dato: ni en el registro, ni en la edición rechazada, ni en la imagen descargada (#222)', async () => {
    const fields = deliveredOrder(31);
    const [image] = JSON.parse(String(fields.imageKeys)) as [string];
    await put('order', 'p-telefono', fields);
    await put('client', 'cl-telefono', clientRecord(800));
    const device = await newClient();
    await device.engine.sync();
    await device.store.setMeta({ [`img:${image}`]: 'image/webp;imagen' });
    // Written without a connection before the retention ran.
    await device.engine.update('client', 'cl-telefono', { name: 'Clienta Ficticia Corregida', channel: 'llamada' });

    await runRetention(env, step);
    expect(await device.engine.sync()).toMatchObject({ state: 'synced', failed: 1, pending: 0 });

    expect((await device.store.listFailed())[0]).toMatchObject({ reason: 'anonymized', op: { fields: { channel: 'llamada' } } });
    expect(await device.store.getMeta(`img:${image}`)).toBeNull();
    const records = (await device.store.listRecords()).filter(({ id }) => id.endsWith('-telefono'));
    expect(records).toHaveLength(2);
    const kept = JSON.stringify([records, await device.store.listFailed(), await device.store.listConflicts(), await device.store.listPending()]);
    expect(kept).not.toMatch(/Ficticia|Portón|Feliz|Hermana|\+5235|tulipanes/);
  });

  it('un pedido editado sin conexión y vencido llega al aviso del plazo, sin el dato (#222, revisión)', async () => {
    await put('order', 'p-sin-red', deliveredOrder(31));
    const device = await newClient();
    await device.engine.sync();
    await device.engine.update('order', 'p-sin-red', { recipientName: 'Destinataria Ficticia Corregida' });
    await runRetention(env, step);
    expect(await device.engine.sync()).toMatchObject({ state: 'synced', conflicts: 1, pending: 0 });
    const [conflict] = await device.store.listConflicts();
    // conflictNotice reads this field to say that the period ended.
    expect(conflict?.current?.fields.anonymizedAt).toBeTruthy();
    expect(JSON.stringify([conflict, await device.store.getRecord('order', 'p-sin-red')])).not.toContain('Ficticia');
  });

  it('purga las imágenes de cotizaciones vencidas sin tocar una foto del catálogo', async () => {
    const [shared, rejected, sentOld, sentRecent, draft, accepted] = Array.from({ length: 6 }, imageKey) as [string, string, string, string, string, string];
    await put('model', 'ramo-catalogo', { ...author, createdAt: ago(400), name: 'Ramo del catálogo', recipe: '[]', active: true, photoKey: shared });
    const quotes: [string, Fields][] = [
      ['c-rechazada', { status: 'rechazada', closedAt: ago(31), createdAt: ago(60), imageKeys: JSON.stringify([rejected, shared]) }],
      ['c-enviada-vieja', { status: 'enviada', sentAt: ago(91), createdAt: ago(95), imageKeys: JSON.stringify([sentOld]) }],
      ['c-enviada-reciente', { status: 'enviada', sentAt: ago(89), createdAt: ago(95), imageKeys: JSON.stringify([sentRecent]) }],
      ['c-borrador', { status: 'borrador', createdAt: ago(91), imageKeys: JSON.stringify([draft]) }],
      ['c-aceptada', { status: 'aceptada', sentAt: ago(70), createdAt: ago(70), imageKeys: JSON.stringify([accepted]) }],
    ];
    for (const [id, fields] of quotes) await put('quote', id, { ...author, title: 'Ramo ficticio', ...fields });
    for (const key of [shared, rejected, sentOld, sentRecent, draft, accepted]) await env.KV.put(`img:${key}`, 'imagen');
    await put('order', 'p-de-aceptada', deliveredOrder(45, { quoteId: 'c-aceptada' }));

    await runRetention(env, step);

    for (const id of ['c-rechazada', 'c-enviada-vieja', 'c-borrador', 'c-aceptada']) {
      expect(await fieldsOf('quote', id)).toMatchObject({ anonymizedAt: expect.any(String), title: 'Ramo ficticio' });
      expect(await fieldsOf('quote', id)).not.toHaveProperty('imageKeys');
    }
    expect((await fieldsOf('quote', 'c-enviada-reciente')).imageKeys).toBe(JSON.stringify([sentRecent]));
    for (const key of [rejected, sentOld, draft, accepted]) expect(await env.KV.get(`img:${key}`)).toBeNull();
    expect(await env.KV.get(`img:${sentRecent}`)).toBe('imagen');
    expect(await env.KV.get(`img:${shared}`)).toBe('imagen');
  });

  it('cuenta la actividad de las fichas fusionadas y respeta un pedido abierto', async () => {
    await put('client', 'cl-principal', clientRecord(800));
    await put('client', 'cl-fusionada', { ...clientRecord(800, 'Clienta Duplicada'), mergedInto: 'cl-principal' });
    await env.DB.prepare("INSERT INTO client_alias (alias_id, target_id) VALUES ('cl-fusionada', 'cl-principal')").run();
    await put('quote', 'c-de-fusionada', { ...author, status: 'borrador', createdAt: ago(20), clientId: 'cl-fusionada', title: 'Ramo ficticio' });
    await put('client', 'cl-abierta', clientRecord(800, 'Clienta Abierta'));
    await put('order', 'p-abierto', { ...deliveredOrder(700), state: 'confirmado', clientId: 'cl-abierta' });
    await put('client', 'cl-nueva', clientRecord(700, 'Clienta Nueva'));
    await put('client', 'cl-inactiva', clientRecord(760, 'Clienta Inactiva'));

    await runRetention(env, step);

    expect((await fieldsOf('client', 'cl-principal')).name).toBe('Clienta Ficticia');
    expect((await fieldsOf('client', 'cl-fusionada')).name).toBe('Clienta Duplicada');
    expect((await fieldsOf('client', 'cl-abierta')).name).toBe('Clienta Abierta');
    expect((await fieldsOf('client', 'cl-nueva')).name).toBe('Clienta Nueva');
    const idle = await fieldsOf('client', 'cl-inactiva');
    expect(idle).toEqual({ ...author, createdAt: expect.any(String), channel: 'whatsapp', anonymizedAt: expect.any(String) });
    expect(validateRecord('client', idle)).toBeNull();

    // Once the merged client's quote is older than the period, the whole group is cleared.
    await env.DB.prepare("UPDATE records SET fields = json_set(fields, '$.createdAt', ?) WHERE entity = 'quote' AND id = 'c-de-fusionada'").bind(ago(760)).run();
    await runRetention(env, step);
    for (const id of ['cl-principal', 'cl-fusionada']) {
      const fields = await fieldsOf('client', id);
      expect(fields).not.toHaveProperty('name');
      expect(fields).not.toHaveProperty('phone');
    }
    expect((await fieldsOf('client', 'cl-abierta')).name).toBe('Clienta Abierta');
  });

  it('una página de clientas trae solo las inactivas, aunque haya muchas activas antes', async () => {
    const cut = retentionCutoffs({ clientMonths: 24, recipientDays: 30, openQuoteDays: 90 }, new Date());
    for (let index = 0; index < RETENTION_PAGE + 2; index += 1) {
      await put('client', `cl-activa-${index}`, clientRecord(800, 'Clienta Activa'));
      await put('quote', `c-activa-${index}`, { ...author, status: 'borrador', createdAt: ago(5), clientId: `cl-activa-${index}`, title: 'Ramo ficticio' });
    }
    await put('client', 'cl-detras', clientRecord(800, 'Clienta Detrás'));

    const page = await retentionPage(env, 'client', cut, 0, new Date().toISOString());

    expect(page).toMatchObject({ anonymized: 1, skipped: 0, full: false });
    expect(await fieldsOf('client', 'cl-detras')).not.toHaveProperty('name');
    expect((await fieldsOf('client', 'cl-activa-0')).name).toBe('Clienta Activa');
  });

  it('purga la cotización aceptada sin pedido vivo y respeta la que tiene un pedido abierto', async () => {
    const [orphan, deletedOrder, live] = Array.from({ length: 3 }, imageKey) as [string, string, string];
    const accepted = (key: string): Fields => ({ ...author, title: 'Ramo ficticio', status: 'aceptada', createdAt: ago(60), acceptedAt: ago(40), imageKeys: JSON.stringify([key]) });
    await put('quote', 'c-sin-pedido', accepted(orphan));
    await put('quote', 'c-pedido-borrado', accepted(deletedOrder));
    await put('order', 'p-borrado', deliveredOrder(45, { quoteId: 'c-pedido-borrado' }));
    await env.DB.prepare("UPDATE records SET deleted_at = ? WHERE entity = 'order' AND id = 'p-borrado'").bind(ago(44)).run();
    await put('quote', 'c-con-pedido', accepted(live));
    await put('order', 'p-abierto-viva', { ...deliveredOrder(45, { quoteId: 'c-con-pedido' }), state: 'confirmado' });
    for (const key of [orphan, deletedOrder, live]) await env.KV.put(`img:${key}`, 'imagen');

    await runRetention(env, step);

    for (const id of ['c-sin-pedido', 'c-pedido-borrado']) expect(await fieldsOf('quote', id)).toMatchObject({ anonymizedAt: expect.any(String) });
    for (const key of [orphan, deletedOrder]) expect(await env.KV.get(`img:${key}`)).toBeNull();
    expect((await fieldsOf('quote', 'c-con-pedido')).imageKeys).toBe(JSON.stringify([live]));
    expect(await env.KV.get(`img:${live}`)).toBe('imagen');
  });

  it('un registro cambiado entre la lectura y la escritura se salta; otra falla detiene la corrida', async () => {
    const cut = retentionCutoffs({ clientMonths: 24, recipientDays: 30, openQuoteDays: 90 }, new Date());
    await put('order', 'p-carrera', deliveredOrder(50, { imageKeys: '[]' }));
    const withBatch = (batch: (statements: D1PreparedStatement[]) => Promise<D1Result[]>) => ({
      ...env,
      DB: new Proxy(env.DB, {
        get(target, property) {
          if (property === 'batch') return batch;
          const value = Reflect.get(target, property, target) as unknown;
          return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
        },
      }),
    }) as Env;
    const raced = withBatch(async (statements) => {
      await env.DB.prepare("UPDATE records SET revision = revision + 1 WHERE entity = 'order' AND id = 'p-carrera'").run();
      return env.DB.batch(statements);
    });
    expect(await retentionPage(raced, 'order', cut, 0, new Date().toISOString())).toMatchObject({ anonymized: 0, skipped: 1 });
    expect((await fieldsOf('order', 'p-carrera')).recipientName).toBe('Destinataria Ficticia');

    const broken = withBatch(async () => { throw new Error('D1_ERROR: falla transitoria simulada'); });
    await expect(retentionPage(broken, 'order', cut, 0, new Date().toISOString())).rejects.toThrow('falla transitoria');
    await runRetention(broken, step);
    expect(JSON.parse((await env.KV.get(RETENTION_STATUS_KEY)) ?? '{}')).toEqual({ estado: 'error', en: expect.any(String) });
  });

  it('el borrado de imágenes respeta el presupuesto de escrituras de KV y deja el resto para otra corrida', async () => {
    const cut = retentionCutoffs({ clientMonths: 24, recipientDays: 30, openQuoteDays: 90 }, new Date());
    const keys = Array.from({ length: 3 }, imageKey);
    for (const [index, key] of keys.entries()) {
      await put('order', `p-cupo-${index}`, deliveredOrder(50, { imageKeys: JSON.stringify([key]) }));
      await env.KV.put(`img:${key}`, 'imagen');
    }

    const page = await retentionPage(env, 'order', cut, 0, new Date().toISOString(), 2);

    expect(page).toMatchObject({ deleted: 2, outOfBudget: true, full: false });
    for (const index of [0, 1]) expect(await fieldsOf('order', `p-cupo-${index}`)).not.toHaveProperty('recipientName');
    expect(await env.KV.get(`img:${keys[2]}`)).toBe('imagen');
    expect((await fieldsOf('order', 'p-cupo-2')).recipientName).toBe('Destinataria Ficticia');
    expect(await retentionPage(env, 'order', cut, 0, new Date().toISOString(), 2)).toMatchObject({ anonymized: 1, outOfBudget: false });
    expect(await env.KV.get(`img:${keys[2]}`)).toBeNull();
  });

  it('la retención respeta las fotos de Mi página en Nosotras, reseñas ocultas y blog (#565)', async () => {
    const [k, k2, k3] = [imageKey(), imageKey(), imageKey()];
    const settingFields = (page117: unknown, pagePosts117: unknown): Fields => ({
      ...author, createdAt: ago(10), page117: JSON.stringify(page117), pagePosts117: JSON.stringify(pagePosts117),
    });
    await put('setting', 'taller', settingFields(
      { prices: 'off', nosotras: { 'las-dos': k }, reviews: [{ id: 'r1', key: k2, alt: 'Reseña ficticia', visible: false }] },
      [{ id: 'b1', kind: 'blog', title: 'Nota ficticia', date: '2026-12-18', photoKey: k3, visible: false }],
    ));
    for (const key of [k, k2, k3]) await env.KV.put(`img:${key}`, 'imagen');
    await env.DB.batch(pendingImageStatements(env, [k, k2, k3].map((key) => `${key}.${crypto.randomUUID().replaceAll('-', '')}`)));

    await runRetention(env, step);
    for (const key of [k, k2, k3]) expect(await env.KV.get(`img:${key}`)).toBe('imagen');

    await env.DB.prepare("UPDATE records SET fields = json_set(fields, '$.page117', '{\"prices\":\"off\"}', '$.pagePosts117', '[]') WHERE entity = 'setting' AND id = 'taller'").run();
    await env.DB.batch(pendingImageStatements(env, [k, k2, k3].map((key) => `${key}.${crypto.randomUUID().replaceAll('-', '')}`)));
    await runRetention(env, step);
    for (const key of [k, k2, k3]) expect(await env.KV.get(`img:${key}`)).toBeNull();
    expect(await env.DB.prepare('SELECT value FROM meta WHERE key = ?').bind(PENDING_IMAGES_KEY).first<{ value: string }>())
      .toEqual({ value: '[]' });
  });

  it('resta meses de calendario sin desbordarse al final del mes', () => {
    const periods = { clientMonths: 1, recipientDays: 30, openQuoteDays: 90 };
    expect(retentionCutoffs(periods, new Date('2027-03-31T09:00:00Z')).client).toBe('2027-02-28T09:00:00.000Z');
    expect(retentionCutoffs({ ...periods, clientMonths: 24 }, new Date('2028-02-29T09:00:00Z')).client).toBe('2026-02-28T09:00:00.000Z');
    expect(retentionCutoffs(periods, new Date('2027-03-31T09:00:00Z')).recipient).toBe('2027-03-01T09:00:00.000Z');
  });

  it('cada página cabe en las 50 consultas del plan Free', async () => {
    for (let index = 0; index < RETENTION_PAGE + 2; index += 1) await put('order', `p-lote-${index}`, deliveredOrder(50));
    const budget = new QueryBudget();
    const cut = retentionCutoffs({ clientMonths: 24, recipientDays: 30, openQuoteDays: 90 }, new Date());
    const page = await retentionPage({ ...env, DB: countingDb(env.DB, budget) } as Env, 'order', cut, 0, new Date().toISOString());
    expect(page).toMatchObject({ anonymized: RETENTION_PAGE, full: true });
    expect(budget.used).toBeLessThanOrEqual(D1_QUERY_LIMIT);
  });

  it('una falla de la retención no detiene el respaldo', async () => {
    const failing = {
      do: async (name: string, callback: () => Promise<unknown>) => {
        if (name.startsWith('retencion-order')) throw new Error('falla_simulada');
        return callback();
      },
    } as unknown as WorkflowStep;
    expect(await runBackup(env, failing, '2026-12-01')).toBe('ok');
    expect(JSON.parse((await env.KV.get(RETENTION_STATUS_KEY)) ?? '{}')).toEqual({ estado: 'error', en: expect.any(String) });
    expect(JSON.parse((await env.KV.get(STATUS_KEY)) ?? '{}')).toMatchObject({ estado: 'ok', id: '2026-12-01' });
  });

  it('la primera corrida del mes deja una copia mensual sin datos personales y se conservan 12', async () => {
    await put('client', 'cl-mensual', clientRecord(10, 'Clienta Mensual Ficticia'));
    for (let month = 1; month <= 12; month += 1) await env.KV.put(manifestKey(`mensual-2025-${String(month).padStart(2, '0')}`), '{}');

    expect(await runBackup(env, step, '2026-11-02')).toBe('ok');
    const text = await env.KV.get(manifestKey('mensual-2026-11'));
    const manifest = parseManifest(text ?? '');
    const key = await importPrivateKey(env.TEST_BACKUP_PRIVATE_JWK);
    const records = [];
    for (const table of manifest.tables) {
      for (const chunk of table.chunks) {
        const payload = decodePayload(await decryptChunk(key, chunk.key, new Uint8Array((await env.KV.get(chunk.key, 'arrayBuffer')) ?? new ArrayBuffer(0))));
        if (payload.table === 'records') records.push(...payload.rows);
      }
    }
    const personal = records.filter((row) => row.deleted_at === null && ['client', 'quote', 'order'].includes(String(row.entity)));
    expect(personal.length).toBeGreaterThan(0);
    for (const row of personal) {
      const fields = JSON.parse(String(row.fields)) as Fields;
      for (const field of PERSONAL_FIELDS[row.entity as 'client'] ?? []) expect(fields).not.toHaveProperty(field);
      expect(fields.anonymizedAt).toEqual(expect.any(String));
    }
    expect(JSON.stringify(records)).not.toContain('Clienta Mensual Ficticia');

    // A second run in the same month does not write it again; only the 12 most recent monthly backups stay.
    expect(await runBackup(env, step, '2026-11-03')).toBe('ok');
    expect(await env.KV.get(manifestKey('mensual-2026-11'))).toBe(text);
    const { keys } = await env.KV.list({ prefix: 'respaldo/mensual-' });
    const monthly = new Set(keys.filter(({ name }) => name.endsWith('/manifiesto')).map(({ name }) => name.split('/')[1]));
    expect(monthly.size).toBe(12);
    expect(monthly.has('mensual-2025-01')).toBe(false);
    expect(monthly.has('mensual-2026-11')).toBe(true);
    // The daily copy keeps the client as she is.
    expect((await fieldsOf('client', 'cl-mensual')).name).toBe('Clienta Mensual Ficticia');
  });
});
