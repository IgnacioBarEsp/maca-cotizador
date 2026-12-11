// Pérdidas al sincronizar (revisión 2026-12-11, rama nube/sync-perdidas).
// Estas pruebas describen el comportamiento deseado y FALLAN en main hasta que se corrija cada caso.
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

describe('pérdidas al sincronizar (deben fallar hasta corregir)', () => {
  it('B1: el alta de un pedido espera a que se confirme el cambio pendiente de su cotización', async () => {
    // Hoy la aceptación (update de la cotización) y el alta del pedido salen en el mismo lote. Si la aceptación vuelve en
    // conflicto, el servidor rechaza el pedido con quote_not_accepted (sync.ts:463) y el motor borra pedido y anticipo.
    const store = await setup();
    const quote = { status: 'enviada', title: 'Ramo ficticio' };
    await store.applyPullPage([local('quote', 'q1', quote, 10, 3)], {});
    const accept = op('quote', 'q1', 'update', { status: 'aceptada' }, { baseRevision: 3, prevOpId: null });
    await store.saveLocalMutation(local('quote', 'q1', { ...quote, status: 'aceptada' }, 10, 3), accept);
    const order = { quoteId: 'q1', folio: 'D1-0001', address: 'Calle Ficticia 1' };
    const payment = { id: 'pay-1', fields: { orderId: 'o1', amountCents: 50000, method: 'efectivo', effectiveDate: '2026-12-11' } };
    const create = op('order', 'o1', 'create', order, { baseRevision: 0, prevOpId: null, initialPayment: payment });
    await store.saveLocalMutation(local('order', 'o1', order), create, {}, [local('payment', 'pay-1', payment.fields)]);

    const batches: string[][] = [];
    const server = { entity: 'quote', id: 'q1', revision: 4, lastOpId: 'otra', updatedBy: 'D2', seq: 30, deleted: false, fields: { ...quote, status: 'borrador' } } as RemoteRecord;
    const transport: Transport = {
      push: async ({ ops }) => {
        batches.push(ops.map((o) => o.opId));
        const results: OpResult[] = ops.map((o) => o.entity === 'quote'
          ? { opId: o.opId, status: 'conflict', record: server, reason: 'stale_revision' }
          : { opId: o.opId, status: 'invalid', record: null, reason: 'quote_not_accepted' });
        return { status: 200, body: { epoch: 'e1', results } };
      },
      pull: emptyPull,
    };
    await new SyncEngine(store, transport, DEVICE, () => 'x').sync();

    expect(batches[0]).not.toContain(create.opId);
    expect((await store.getRecord('order', 'o1'))?.deleted).not.toBe(true);
    expect((await store.getRecord('payment', 'pay-1'))?.deleted).not.toBe(true);
  });

  it('B1: una venta en tienda rechazada no borra en el teléfono la cotización que el servidor conserva', async () => {
    // engine.ts:460-463 entierra la cotización del counterQuote aunque el servidor tiene el borrador q2 (revisión 2).
    const store = await setup();
    await store.applyPullPage([local('quote', 'q2', { status: 'borrador', title: 'Borrador ficticio' }, 12, 2)], {});
    const create = op('order', 'o2', 'create', { quoteId: 'q2', origin: 'mostrador' }, {
      baseRevision: 0, prevOpId: null, counterQuote: { fields: { status: 'aceptada' }, baseRevision: 2 },
    });
    await store.saveLocalMutation(local('order', 'o2', create.fields), create);
    const transport: Transport = {
      push: async ({ ops }) => ({ status: 200, body: { epoch: 'e1', results: ops.map((o) => ({ opId: o.opId, status: 'invalid', record: null, reason: 'stale_quote_revision' })) } }),
      pull: emptyPull,
    };
    await new SyncEngine(store, transport, DEVICE, () => 'x').sync();

    expect((await store.getRecord('quote', 'q2'))?.deleted).toBe(false);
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
});
