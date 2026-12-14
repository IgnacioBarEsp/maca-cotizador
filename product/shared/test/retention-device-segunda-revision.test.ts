// Segunda revisión adversarial de #222 (nube, 11 dic 2026). Datos ficticios. Cada prueba describe lo que la regla
// D-019 pide; las que fallan en c2d3b86 son hallazgos del informe informe-222-segunda-revision.md.
import { describe, expect, it } from 'vitest';
import { META, NetworkError, SyncEngine, type Transport } from '../src/protocol/engine';
import { MemoryRecordStore } from '../src/protocol/memory-store';
import { ORDERS_CAPABILITY, PROTOCOL_VERSION, type EntityName, type Fields, type OpResult, type Operation, type RemoteRecord } from '../src/protocol/types';

const AT = '2026-12-10T00:00:00.000Z';
const image = (letter: string) => letter.repeat(32);
const listed = (...letters: string[]) => JSON.stringify(letters.map(image));
const person = { recipientName: 'Alma Ficticia', recipientPhone: '+523510000009', address: 'Calle Ficticia 9', cardMessage: 'Feliz día, Alma Ficticia' };

function remote(entity: EntityName, id: string, seq: number, fields: Fields, deleted = false): RemoteRecord {
  return { entity, id, revision: seq, lastOpId: null, updatedBy: 'retencion', seq, deleted, fields };
}

/** El mismo arnés que retention-device.test.ts: un teléfono sincronizado y un servidor que cada prueba contesta. */
async function phone(records: RemoteRecord[], images: string[] = []) {
  const store = new MemoryRecordStore();
  let answers: (ops: Operation[]) => OpResult[] = () => { throw new NetworkError(); };
  let pages: RemoteRecord[][] = [];
  const pushed: Operation[] = [];
  const transport: Transport = {
    push: async ({ ops }) => {
      const results = answers(ops);
      pushed.push(...ops);
      return { status: 200, body: { results } as never };
    },
    pull: async (cursor) => {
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
    has: async (letter: string) => (await store.getMeta(`img:${image(letter)}`)) !== null,
    kept: async () => JSON.stringify([await store.listRecords(), await store.listFailed(), await store.listConflicts(), await store.getMeta(META.recovered)]),
  };
}

const createOp = (opId: string, entityId: string, fields: Fields): Operation =>
  ({ opId, deviceId: 'equipo', entity: 'order', entityId, kind: 'create', protocolVersion: PROTOCOL_VERSION, fields });

describe('segunda revisión de #222: datos personales que quedan', () => {
  it('H1: el conflicto order_exists conserva destinataria y dirección de la venta perdedora cuando el pedido ganador se anonimiza', async () => {
    // Las dos socias convirtieron la misma cotización; la del otro teléfono ganó (p1). Este teléfono guarda el aviso
    // con su propia captura (p2), que trae los mismos datos de la misma destinataria.
    const device = await phone([remote('order', 'p1', 1, { folio: 'D2-0001', quoteId: 'q1', ...person })]);
    const op = createOp('perdedora', 'p2', { quoteId: 'q1', description: 'Ramo', ...person });
    const localSeq = await device.store.saveLocalMutation({ ...remote('order', 'p2', 0, op.fields) }, op);
    device.answer((ops) => ops.map(({ opId }) => ({ opId, status: 'conflict', reason: 'order_exists', record: remote('order', 'p1', 1, { folio: 'D2-0001', quoteId: 'q1', ...person }) }) as OpResult));
    await device.receive([]);
    expect(localSeq).toBeGreaterThan(0);
    expect(await device.store.listConflicts()).toHaveLength(1);

    // Pasa el plazo: el ganador llega anonimizado.
    await device.receive([remote('order', 'p1', 9, { folio: 'D2-0001', quoteId: 'q1', anonymizedAt: AT })]);
    expect(await device.store.listConflicts()).toHaveLength(1);
    expect(await device.kept()).not.toMatch(/Alma|Calle Ficticia|\+523510000009/);
  });

  it('H1 (tercera revisión): la foto que solo lista la venta perdedora se borra cuando el ganador se anonimiza', async () => {
    const device = await phone([remote('order', 'p1', 1, { folio: 'D2-0001', quoteId: 'q1', ...person, imageKeys: listed('b') })], ['b']);
    const op = createOp('perdedora', 'p2', { quoteId: 'q1', description: 'Ramo', imageKeys: listed('b'), ...person });
    await device.store.saveLocalMutation({ ...remote('order', 'p2', 0, op.fields) }, op);
    device.answer((ops) => ops.map(({ opId }) => ({ opId, status: 'conflict', reason: 'order_exists', record: remote('order', 'p1', 1, { folio: 'D2-0001', quoteId: 'q1', ...person, imageKeys: listed('b') }) }) as OpResult));
    await device.receive([]);
    expect(await device.has('b')).toBe(true);
    await device.receive([remote('order', 'p1', 9, { folio: 'D2-0001', quoteId: 'q1', anonymizedAt: AT })]);
    expect(await device.store.listConflicts()).toHaveLength(1);
    expect(await device.has('b')).toBe(false);
  });

  it('H1 (tercera revisión): si el ganador se borra, sin plazo vencido, la venta perdedora conserva sus datos', async () => {
    const device = await phone([remote('order', 'p1', 1, { folio: 'D2-0001', quoteId: 'q1', ...person })]);
    const op = createOp('perdedora', 'p2', { quoteId: 'q1', description: 'Ramo', ...person });
    await device.store.saveLocalMutation({ ...remote('order', 'p2', 0, op.fields) }, op);
    device.answer((ops) => ops.map(({ opId }) => ({ opId, status: 'conflict', reason: 'order_exists', record: remote('order', 'p1', 1, { folio: 'D2-0001', quoteId: 'q1', ...person }) }) as OpResult));
    await device.receive([]);
    await device.receive([remote('order', 'p1', 9, {}, true)]);
    const [conflict] = await device.store.listConflicts();
    expect(conflict?.op.fields.recipientName).toBe('Alma Ficticia');
    expect(conflict?.op.fields.address).toBe('Calle Ficticia 9');
  });

  it('H2: un pedido rechazado que el servidor nunca guardó conserva sus datos personales aunque su cotización ya se anonimizó', async () => {
    const device = await phone([remote('quote', 'q1', 1, { title: 'Ramo', status: 'aceptada', imageKeys: listed('a') })], ['a']);
    const op = createOp('nunca-guardado', 'p1', { quoteId: 'q1', description: 'Ramo', imageKeys: listed('a'), ...person });
    await device.store.saveLocalMutation({ ...remote('order', 'p1', 0, op.fields) }, op);
    // El servidor la rechaza sin guardarla: el teléfono deja una lápida local y el aviso con la captura completa.
    device.answer((ops) => ops.map(({ opId }) => ({ opId, status: 'invalid', reason: 'bad_fields:deliveryDate', record: null }) as OpResult));
    expect(await device.receive([])).toMatchObject({ failed: 1, pending: 0 });
    // La cotización aceptada sin pedido vivo vence y llega limpia: es la única señal que el teléfono recibe de esa venta.
    await device.receive([remote('quote', 'q1', 9, { title: 'Ramo', status: 'aceptada', anonymizedAt: AT })]);
    expect(await device.store.listFailed()).toHaveLength(1);
    expect(await device.kept()).not.toMatch(/Alma|Calle Ficticia/);
    expect(await device.has('a')).toBe(false);
  });
});

describe('segunda revisión de #222: trabajo sin enviar (deben seguir pasando)', () => {
  it('R1: una respuesta parcial del servidor no borra la edición que quedó sin contestar y termina limpia', async () => {
    const device = await phone([remote('client', 'c1', 1, { name: 'Clara Ficticia', phone: '+523510000001', channel: 'whatsapp' })]);
    await device.engine.update('client', 'c1', { phone: '+523510000002' });
    await device.engine.update('client', 'c1', { channel: 'llamada' });
    const clean = remote('client', 'c1', 7, { channel: 'whatsapp', anonymizedAt: AT });
    let call = 0;
    device.answer((ops) => {
      call += 1;
      // Primer push: el presupuesto del servidor solo alcanza para la primera.
      if (call === 1) return [{ opId: ops[0]!.opId, status: 'invalid', reason: 'anonymized', record: clean } as OpResult];
      return ops.map(({ opId }) => ({ opId, status: 'applied', record: { ...clean, seq: 8, fields: { ...clean.fields, channel: 'llamada' } } }) as OpResult);
    });
    expect(await device.receive([])).toMatchObject({ pending: 0 });
    expect(device.pushed.map(({ fields }) => fields)).toEqual([{ phone: '+523510000002' }, { channel: 'llamada' }, { channel: 'llamada' }]);
    expect((await device.store.getRecord('client', 'c1'))?.fields).toEqual({ channel: 'llamada', anonymizedAt: AT });
    expect(await device.kept()).not.toMatch(/Clara|\+52351000000[12]/);
  });

  it('R2: la imagen de una cotización nueva sin enviar sobrevive aunque un pedido anonimizado la nombre también', async () => {
    const device = await phone([remote('order', 'p1', 1, { ...person, imageKeys: listed('a') })], ['a']);
    await device.engine.create('quote', 'q9', { title: 'Nueva', imageKeys: listed('a') });
    await device.store.setMeta({ [META.ordersCapability]: ORDERS_CAPABILITY });
    // Sin conexión para el push: la cotización sigue en la bandeja mientras llega la página que anonimiza p1.
    device.answer(() => { throw new NetworkError(); });
    await device.receive([remote('order', 'p1', 5, { anonymizedAt: AT })]);
    expect((await device.store.listPending()).map(({ op }) => op.entityId)).toContain('q9');
    expect(await device.has('a')).toBe(true);
  });

  it('R3: una respuesta duplicate a una edición de un registro retenido termina la limpieza', async () => {
    const device = await phone([remote('order', 'p1', 1, { ...person, imageKeys: listed('a') })], ['a']);
    await device.engine.update('order', 'p1', { notes: 'Sin espinas' });
    await device.store.setMeta({ [META.ordersCapability]: null });
    await device.receive([remote('order', 'p1', 5, { anonymizedAt: AT })]);
    expect((await device.store.getRecord('order', 'p1'))?.fields.recipientName).toBe('Alma Ficticia');
    device.answer((ops) => ops.map(({ opId }) => ({ opId, status: 'duplicate', record: remote('order', 'p1', 6, { notes: 'Sin espinas', anonymizedAt: AT }) }) as OpResult));
    await device.receive([]);
    expect(await device.kept()).not.toMatch(/Alma|Calle Ficticia/);
    expect(await device.has('a')).toBe(false);
  });
});
