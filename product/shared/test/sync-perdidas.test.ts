// Pérdidas al sincronizar (revisión 2026-12-11, rama nube/sync-perdidas).
// Describen el comportamiento deseado; en nube/sync-perdidas-arreglo pasan todas.
// Datos ficticios; ningún dato real de MACA.
import { describe, expect, it } from 'vitest';
import { META, SyncEngine, type Transport } from '../src/protocol/engine';
import { MemoryRecordStore } from '../src/protocol/memory-store';
import { ORDERS_CAPABILITY, PROTOCOL_VERSION, type OpResult, type Operation, type RemoteRecord } from '../src/protocol/types';

const DEVICE = { deviceId: 'dev-1', deviceCode: 'D1' };
const emptyPull: Transport['pull'] = async (cursor) => ({
  status: 200,
  body: { epoch: 'e1', records: [], nextCursor: cursor, hasMore: false, folioHighWater: 0, capabilities: [ORDERS_CAPABILITY] } as never,
});

function op(entity: Operation['entity'], entityId: string, kind: Operation['kind'], fields: Operation['fields'], extra: Partial<Operation> = {}): Operation {
  return { opId: `op-${entity}-${entityId}-${kind}`, deviceId: DEVICE.deviceId, entity, entityId, kind, fields, protocolVersion: PROTOCOL_VERSION, ...extra };
}

const local = (entity: RemoteRecord['entity'], id: string, fields: Record<string, unknown>, seq = 0, revision = 0) =>
  ({ entity, id, revision, lastOpId: null, updatedBy: 'D1', seq, deleted: false, fields } as never);

async function setup() {
  const store = new MemoryRecordStore();
  await store.setMeta({ [META.epoch]: 'e1', [META.ordersCapability]: ORDERS_CAPABILITY, [META.cursor]: '20' });
  return store;
}

describe('pérdidas al sincronizar', () => {
  it('B1: un pedido rechazado como invalid deja su captura entera, con el anticipo, para recuperarla', async () => {
    // El servidor aplica las operaciones en orden, así que la aceptación ya va antes del alta en el mismo lote. Si vuelve
    // en conflicto, el servidor no adivina y rechaza el pedido (server/test/quote.test.ts). Lo que importa es que el
    // teléfono conserve la captura: main la muestra en «Pedidos por revisar» con «Recuperar en una cotización».
    const store = await setup();
    const quote = { status: 'enviada', title: 'Ramo ficticio' };
    await store.applyPullPage([local('quote', 'q1', quote, 10, 3)], {});
    const accept = op('quote', 'q1', 'update', { status: 'aceptada' }, { baseRevision: 3, prevOpId: null });
    await store.saveLocalMutation(local('quote', 'q1', { ...quote, status: 'aceptada' }, 10, 3), accept);
    const order = { quoteId: 'q1', folio: 'D1-0001', address: 'Calle Ficticia 1' };
    const payment = { id: 'pay-1', fields: { orderId: 'o1', amountCents: 50000, method: 'efectivo', effectiveDate: '2026-12-11' } };
    const create = op('order', 'o1', 'create', order, { baseRevision: 0, prevOpId: null, initialPayment: payment });
    await store.saveLocalMutation(local('order', 'o1', order), create, {}, [local('payment', 'pay-1', payment.fields)]);

    const server = { entity: 'quote', id: 'q1', revision: 4, lastOpId: 'otra', updatedBy: 'D2', seq: 30, deleted: false, fields: { ...quote, status: 'borrador' } } as RemoteRecord;
    const transport: Transport = {
      push: async ({ ops }) => {
        const results: OpResult[] = ops.map((o) => o.entity === 'quote'
          ? { opId: o.opId, status: 'conflict', record: server, reason: 'stale_revision' }
          : { opId: o.opId, status: 'invalid', record: null, reason: 'quote_not_accepted' });
        return { status: 200, body: { epoch: 'e1', results } };
      },
      pull: emptyPull,
    };
    await new SyncEngine(store, transport, DEVICE, () => 'x').sync();

    const [failed] = await store.listFailed();
    expect(failed).toMatchObject({ reason: 'quote_not_accepted', op: { entityId: 'o1', fields: order, initialPayment: payment } });
  });

  it('m5: no se puede borrar una clienta que tiene cotizaciones o pedidos en el teléfono', async () => {
    // engine.remove (engine.ts:220) borra la ficha sin mirar quién depende de ella; la cotización queda sin clienta.
    const store = await setup();
    await store.applyPullPage([
      local('client', 'c1', { name: 'Clienta ficticia' }, 5, 1),
      local('quote', 'q3', { status: 'enviada', title: 'Ramo ficticio', clientId: 'c1' }, 6, 1),
    ], {});
    const engine = new SyncEngine(store, { push: async () => ({ status: 200, body: { epoch: 'e1', results: [] } }), pull: emptyPull }, DEVICE, () => 'x');

    await expect(engine.remove('client', 'c1')).rejects.toThrow();
    expect((await store.getRecord('client', 'c1'))?.deleted).toBe(false);
  });

  it('«Ya lo capturé» solo oculta un recuperado: la copia sigue en el teléfono y vuelve si otra restauración lo pierde', async () => {
    // Decidido por Claude (Ignacio puede corregirlo): nada guardado tras una restauración se borra con un toque.
    const store = await setup();
    const order = { folio: 'D1-0007', description: 'Ramo ficticio' };
    await store.applyPullPage([local('order', 'o5', order, 12, 1)], {});
    const recovered = JSON.stringify([{ entity: 'order', id: 'o5', deleted: false, fields: order }]);
    await store.setMeta({ [META.recovered]: recovered });
    let pulls = 0;
    const transport: Transport = {
      push: async () => ({ status: 200, body: { epoch: 'e2', results: [] } }),
      pull: async (cursor) => (pulls++ === 0
        ? { status: 409, body: { error: 'epoch_changed', epoch: 'e2', restoredAtSeq: 10 } as never }
        : emptyPull(cursor, 'e2')),
    };
    const engine = new SyncEngine(store, transport, DEVICE, () => 'x');

    await engine.hideRecovered('order', 'o5');
    await engine.hideRecovered('order', 'no-existe');
    expect(await store.getMeta(META.recovered)).toBe(recovered);
    expect(JSON.parse((await store.getMeta(META.recoveredHidden))!)).toEqual(['order:o5']);

    await engine.sync();
    expect(JSON.parse((await store.getMeta(META.recoveredHidden))!)).toEqual([]);
    expect(JSON.parse((await store.getMeta(META.recovered))!).filter((entry: { id: string }) => entry.id === 'o5')).toHaveLength(2);
  });
});
