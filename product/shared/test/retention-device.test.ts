// What stays on the phone after the server anonymizes or deletes a record (#222). Fictitious data only.
import { describe, expect, it, vi } from 'vitest';
import { META, NetworkError, SyncEngine, type Transport } from '../src/protocol/engine';
import { MemoryRecordStore } from '../src/protocol/memory-store';
import { ORDERS_CAPABILITY, PROTOCOL_VERSION, type EntityName, type Fields, type OpResult, type Operation, type RemoteRecord } from '../src/protocol/types';

const AT = '2026-12-10T00:00:00.000Z';
const image = (letter: string) => letter.repeat(32);
const listed = (...letters: string[]) => JSON.stringify(letters.map(image));
const person = { recipientName: 'Alma Ficticia', cardMessage: 'Feliz día, Alma Ficticia' };

function remote(entity: EntityName, id: string, seq: number, fields: Fields, deleted = false): RemoteRecord {
  return { entity, id, revision: seq, lastOpId: null, updatedBy: 'retencion', seq, deleted, fields };
}

/** A phone already synced with the given records, and a server whose answers each test writes. */
async function phone(records: RemoteRecord[], images: string[] = []) {
  const store = new MemoryRecordStore();
  let answers: (ops: Operation[]) => OpResult[] = () => { throw new NetworkError(); };
  let pages: RemoteRecord[][] = [];
  let online = true;
  const pushed: Operation[] = [];
  const transport: Transport = {
    push: async ({ ops }) => {
      const results = answers(ops);
      pushed.push(...ops);
      return { status: 200, body: { results } as never };
    },
    pull: async (cursor) => {
      if (!online) throw new NetworkError();
      const page = pages.shift() ?? [];
      return { status: 200, body: { records: page, nextCursor: Math.max(cursor, ...page.map(({ seq }) => seq)), hasMore: pages.length > 0, folioHighWater: 0, epoch: 'e1', capabilities: [ORDERS_CAPABILITY], protocolVersion: PROTOCOL_VERSION } as never };
    },
  };
  let next = 0;
  const engine = new SyncEngine(store, transport, { deviceId: 'equipo', deviceCode: 'D1' }, () => `op-${++next}`);
  const receive = async (...incoming: RemoteRecord[][]) => {
    pages = incoming;
    return engine.sync();
  };
  await receive(records);
  await store.setMeta(Object.fromEntries(images.map((letter) => [`img:${image(letter)}`, `image/webp;${letter}`])));
  return {
    store, engine, receive, pushed,
    answer: (next: typeof answers) => { answers = next; },
    connect: (next: boolean) => { online = next; },
    has: async (letter: string) => (await store.getMeta(`img:${image(letter)}`)) !== null,
    /** Everything the phone keeps except the outbox, which only the florist or the server empties. */
    kept: async () => JSON.stringify([await store.listRecords(), await store.listFailed(), await store.listConflicts(), await store.getMeta(META.recovered)]),
  };
}

const invalid = (record: RemoteRecord | null, reason = 'anonymized') => (ops: Operation[]): OpResult[] =>
  ops.map(({ opId }) => ({ opId, status: 'invalid', reason, record }) as OpResult);
it('conserva solo la imagen b tras confirmar create y update (#222)', async () => {
  const device = await phone([], []);
  const fieldsA: Fields = { draft117: '{}', imageKeys: listed('a') };
  const fieldsB: Fields = { draft117: '{}', imageKeys: listed('b') };
  const photosA = new Map([[image('a'), 'image/jpeg;/9j/AA==']]);
  const photosB = new Map([[image('b'), 'image/jpeg;/9j/AA==']]);
  await device.engine.create('quote', 'q', fieldsA, undefined, undefined, photosA);
  await device.engine.update('quote', 'q', fieldsB, undefined, photosB);
  expect(await device.store.listPending()).toHaveLength(2);
  expect(await device.store.getMeta('imageQueue')).toBe(listed('a', 'b'));
  device.answer((ops) => ops.map((op, i) => ({
    opId: op.opId,
    status: 'applied',
    record: remote(op.entity, op.entityId, i + 1, op.fields),
  }) as OpResult));
  await device.receive([]);
  expect(await device.store.listPending()).toHaveLength(0);
  expect(await device.has('a')).toBe(false);
  expect(await device.has('b')).toBe(true);
  expect(await device.store.getMeta('imageQueue')).toBe(listed('b'));
});
describe('el teléfono después de la retención (#222)', () => {
  it('quita la imagen que ya nadie usa, y conserva la del catálogo y la de otro registro', async () => {
    const device = await phone([
      remote('model', 'ramo', 1, { name: 'Ramo', photoKey: image('b') }),
      remote('order', 'p1', 2, { ...person, imageKeys: listed('a', 'b', 'c') }),
      remote('quote', 'q1', 3, { title: 'Ramo', imageKeys: listed('c'), sharePhotoKey: image('b') }),
    ], ['a', 'b', 'c']);
    await device.receive([remote('order', 'p1', 4, { folio: 'D1-0001', anonymizedAt: AT })]);
    expect([await device.has('a'), await device.has('b'), await device.has('c')]).toEqual([false, true, true]);
    expect(await device.kept()).not.toContain('Alma');
    // The quote of that order arrives later, in its own page.
    await device.receive([remote('quote', 'q1', 5, { title: 'Ramo', anonymizedAt: AT, sharePhotoKey: image('b') })]);
    expect([await device.has('b'), await device.has('c')]).toEqual([true, false]);
  });

  it('un borrado, de aquí o de la otra cuenta, también se lleva sus imágenes', async () => {
    const device = await phone([
      remote('quote', 'q1', 1, { title: 'Uno', imageKeys: listed('a') }),
      remote('quote', 'q2', 2, { title: 'Dos', imageKeys: listed('b') }),
    ], ['a', 'b']);
    await device.receive([remote('quote', 'q1', 3, {}, true)]);
    expect([await device.has('a'), await device.has('b')]).toEqual([false, true]);
    await device.engine.remove('quote', 'q2');
    expect(await device.has('b')).toBe(false);
  });

  it('limpia la copia de «recuperados» sin perder lo que no es personal', async () => {
    const device = await phone([]);
    await device.store.setMeta({ [META.recovered]: JSON.stringify([
      { entity: 'order', id: 'p1', deleted: false, fields: { ...person, totalCents: 500, imageKeys: listed('a') } },
      { entity: 'client', id: 'c2', deleted: false, fields: { name: 'Otra Ficticia' } },
    ]), [`img:${image('a')}`]: 'image/webp;a' });
    await device.receive([remote('order', 'p1', 4, { anonymizedAt: AT })]);
    expect(JSON.parse((await device.store.getMeta(META.recovered)) ?? '[]')).toEqual([
      { entity: 'order', id: 'p1', deleted: false, fields: { totalCents: 500, anonymizedAt: AT } },
      { entity: 'client', id: 'c2', deleted: false, fields: { name: 'Otra Ficticia' } },
    ]);
    expect(await device.has('a')).toBe(false);
  });

  it('una edición rechazada como anonymized sale sin el dato y no frena la siguiente', async () => {
    const device = await phone([remote('order', 'p1', 1, { ...person, imageKeys: listed('a') })], ['a']);
    const clean = remote('order', 'p1', 7, { folio: 'D1-0001', anonymizedAt: AT });
    await device.engine.update('order', 'p1', { recipientName: 'Alma Ficticia Corregida', notes: 'Sin espinas' });
    device.answer(invalid(clean));
    expect(await device.receive([])).toMatchObject({ state: 'synced', failed: 1, pending: 0 });
    expect(await device.kept()).not.toContain('Alma');
    expect((await device.store.listFailed())[0]).toMatchObject({ reason: 'anonymized', op: { fields: { notes: 'Sin espinas' } } });
    expect(await device.has('a')).toBe(false);

    await device.engine.update('order', 'p1', { notes: 'Otra nota' });
    device.answer((ops) => ops.map(({ opId }) => ({ opId, status: 'applied', record: { ...clean, seq: 8 } }) as OpResult));
    expect(await device.receive([])).toMatchObject({ pushed: 1, pending: 0 });
    expect(device.pushed.at(-1)?.fields).toEqual({ notes: 'Otra nota' });
  });

  it('un conflicto con un registro anonimizado se guarda sin el dato', async () => {
    const device = await phone([remote('order', 'p1', 1, { ...person })]);
    await device.engine.update('order', 'p1', { recipientName: 'Alma Ficticia Corregida', notes: 'Sin espinas' });
    device.answer((ops) => ops.map(({ opId }) => ({ opId, status: 'conflict', reason: 'stale_revision', record: remote('order', 'p1', 7, { anonymizedAt: AT }) }) as OpResult));
    expect(await device.receive([])).toMatchObject({ conflicts: 1 });
    expect(await device.kept()).not.toContain('Alma');
    expect((await device.store.listConflicts())[0]?.op.fields).toEqual({ notes: 'Sin espinas' });
  });

  it('un pago sin guardar conserva su monto y su motivo aunque el pedido se anonimice', async () => {
    const device = await phone([]);
    const op: Operation = { opId: 'venta', deviceId: 'equipo', entity: 'order', entityId: 'p1', kind: 'create', protocolVersion: PROTOCOL_VERSION,
      fields: { ...person, quoteId: 'q1' }, initialPayment: { id: 'pago', fields: { orderId: 'p1', amountCents: 12500 } } };
    const localSeq = await device.store.saveLocalMutation({ ...remote('order', 'p1', 0, op.fields) }, op);
    await device.store.applyPushResults({ removeOpIds: [], records: [], conflicts: [], failed: [{ localSeq, op, reason: 'missing_order_payment', record: null }] });
    await device.receive([remote('order', 'p1', 4, { anonymizedAt: AT })]);
    expect((await device.store.listFailed())[0]).toMatchObject({ reason: 'missing_order_payment', op: { initialPayment: { fields: { amountCents: 12500 } } } });
    expect(await device.kept()).not.toContain('Alma');
  });

  it('nunca toca una edición que no se ha enviado ni una foto en la cola de subida', async () => {
    const device = await phone([
      remote('order', 'p1', 1, { ...person, imageKeys: listed('a') }),
      remote('order', 'p2', 2, { imageKeys: listed('b') }),
    ], ['a', 'b']);
    await device.store.setMeta({ imageQueue: listed('b') });
    // Orders are paused on the server, so this edit waits while the retention reaches both orders.
    await device.engine.update('order', 'p1', { recipientName: 'Alma Ficticia Corregida' });
    await device.store.setMeta({ [META.ordersCapability]: null });
    await device.receive([remote('order', 'p1', 5, { anonymizedAt: AT }), remote('order', 'p2', 6, { anonymizedAt: AT })]);
    expect((await device.store.listPending()).map(({ op }) => op.fields)).toEqual([{ recipientName: 'Alma Ficticia Corregida' }]);
    expect((await device.store.getRecord('order', 'p1'))?.fields.recipientName).toBe('Alma Ficticia Corregida');
    expect([await device.has('a'), await device.has('b')]).toEqual([true, true]);
    // Once it is sent, the answer of the server finishes the cleanup although the cursor already passed the record.
    device.answer(invalid(remote('order', 'p1', 5, { anonymizedAt: AT })));
    await device.receive([]);
    expect(await device.kept()).not.toContain('Alma');
    expect([await device.has('a'), await device.has('b')]).toEqual([false, true]);
  });

  it('un aviso sin quitar no detiene la limpieza aunque haya otra edición detrás (revisión M1)', async () => {
    const device = await phone([remote('order', 'p1', 1, { ...person, imageKeys: listed('a') })], ['a']);
    await device.engine.update('order', 'p1', { recipientPhone: '555 000 0001' });
    device.answer(invalid(null, 'bad_fields:recipientPhone:telefono'));
    await device.receive([]);
    await device.engine.update('order', 'p1', { recipientName: 'Alma Ficticia Corregida' });
    await device.engine.update('order', 'p1', { notes: 'Sin espinas' });
    const sent = device.pushed.length;
    // The rejection still holds both edits, so nothing unsent may go with the page that brings the clean order.
    const clean = remote('order', 'p1', 7, { folio: 'D1-0001', anonymizedAt: AT });
    expect(await device.receive([clean])).toMatchObject({ pending: 2 });
    expect(device.pushed).toHaveLength(sent);
    expect((await device.store.listPending()).map(({ op }) => op.fields)).toEqual([{ recipientName: 'Alma Ficticia Corregida' }, { notes: 'Sin espinas' }]);
    expect(JSON.stringify(await device.store.listFailed())).not.toMatch(/555|Alma/);
    expect(await device.has('a')).toBe(true);
    // Both are sent now: the server refuses the personal one and saves the other.
    device.answer((ops) => ops.map((op) => ('notes' in op.fields
      ? { opId: op.opId, status: 'applied', record: { ...clean, seq: 8, fields: { ...clean.fields, notes: 'Sin espinas' } } }
      : { opId: op.opId, status: 'invalid', reason: 'anonymized', record: clean }) as OpResult));
    expect(await device.receive([])).toMatchObject({ pushed: 1, pending: 0 });
    expect(await device.kept()).not.toMatch(/555|Alma/);
    expect((await device.store.getRecord('order', 'p1'))?.fields.notes).toBe('Sin espinas');
    expect(await device.has('a')).toBe(false);
  });

  it('un rechazo que no era por un dato personal conserva su motivo', async () => {
    const device = await phone([remote('quote', 'q1', 1, { title: 'Ramo', imageKeys: listed('a') })]);
    await device.engine.update('quote', 'q1', { title: 'Otro ramo' });
    device.answer(invalid(null, 'bad_fields:registro:tamaño'));
    await device.receive([]);
    await device.receive([remote('quote', 'q1', 7, { title: 'Ramo', anonymizedAt: AT })]);
    expect((await device.store.listFailed())[0]).toMatchObject({ reason: 'bad_fields:registro:tamaño', op: { fields: { title: 'Otro ramo' } } });
  });

  it('la imagen de la cotización de una venta rechazada también sale', async () => {
    const device = await phone([remote('quote', 'q1', 1, { title: 'Ramo', imageKeys: listed('a') })], ['a']);
    const op: Operation = { opId: 'venta', deviceId: 'equipo', entity: 'order', entityId: 'p1', kind: 'create', protocolVersion: PROTOCOL_VERSION,
      fields: { quoteId: 'q1', description: 'Ramo' }, counterQuote: { fields: { status: 'aceptada', imageKeys: listed('a') }, baseRevision: 1 } };
    const localSeq = await device.store.saveLocalMutation({ ...remote('order', 'p1', 0, op.fields) }, op);
    await device.store.applyPushResults({ removeOpIds: [], records: [], conflicts: [], failed: [{ localSeq, op, reason: 'invalid', record: null }] });
    await device.receive([remote('quote', 'q1', 4, { title: 'Ramo', anonymizedAt: AT })]);
    expect((await device.store.listFailed())[0]).toMatchObject({ reason: 'invalid', op: { fields: { description: 'Ramo' }, counterQuote: { fields: { status: 'aceptada' } } } });
    expect(await device.kept()).not.toContain(image('a'));
    expect(await device.has('a')).toBe(false);
  });

  it('al borrar el pedido que ganó un conflicto, su dato sale también del aviso', async () => {
    const device = await phone([remote('order', 'p1', 1, person)]);
    const op: Operation = { opId: 'otro', deviceId: 'equipo', entity: 'order', entityId: 'p2', kind: 'create', protocolVersion: PROTOCOL_VERSION, fields: { description: 'Ramo propio' } };
    await device.store.applyPullPage([], {}, [{ opId: 'otro', op, current: remote('order', 'p1', 1, person) }]);
    await device.receive([remote('order', 'p1', 4, {}, true)]);
    expect(await device.kept()).not.toContain('Alma');
    expect((await device.store.listConflicts())[0]?.op.fields).toEqual({ description: 'Ramo propio' });
  });

  it('si la escritura falla a la mitad nada cambia, y el siguiente intento termina la limpieza', async () => {
    const device = await phone([remote('order', 'p1', 1, { ...person, imageKeys: listed('a') })], ['a']);
    const before = await device.kept();
    const page = [remote('order', 'p1', 4, { anonymizedAt: AT })];
    vi.spyOn(device.store, 'applyPullPage').mockRejectedValueOnce(new Error('corte'));
    await expect(device.receive(page)).rejects.toThrow('corte');
    expect(await device.kept()).toBe(before);
    expect(await device.store.getMeta(META.cursor)).toBe('1');
    expect(await device.has('a')).toBe(true);
    await device.receive(page);
    expect(await device.kept()).not.toContain('Alma');
    expect(await device.has('a')).toBe(false);
  });

  it('sin conexión no se borra nada', async () => {
    const device = await phone([remote('order', 'p1', 1, { ...person, imageKeys: listed('a') })], ['a']);
    device.connect(false);
    expect(await device.receive([])).toMatchObject({ state: 'offline' });
    expect(await device.kept()).toContain('Alma');
    expect(await device.has('a')).toBe(true);
  });
});
