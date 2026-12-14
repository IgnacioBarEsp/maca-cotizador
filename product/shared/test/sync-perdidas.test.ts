// Pérdidas al sincronizar, lado del motor (revisión 2026-12-11; rehecho sobre main en nube/sync-perdidas-v2).
// M1, M2 y M3 entraron con #262; aquí quedan m5 y la parte del motor de «Ya lo capturé» (P-19).
// Datos ficticios; ningún dato real de MACA.
import { describe, expect, it } from 'vitest';
import { META, SyncEngine, type Transport } from '../src/protocol/engine';
import { MemoryRecordStore } from '../src/protocol/memory-store';
import { ORDERS_CAPABILITY, PROTOCOL_VERSION, type OpResult, type Operation, type RemoteRecord } from '../src/protocol/types';

const DEVICE = { deviceId: 'dev-1', deviceCode: 'D1' };
const emptyPull = (epoch = 'e1'): Transport['pull'] => async (cursor) => ({
  status: 200,
  body: { epoch, records: [], nextCursor: cursor, hasMore: false, folioHighWater: 0, capabilities: [ORDERS_CAPABILITY] } as never,
});
const quietPush: Transport['push'] = async () => ({ status: 200, body: { epoch: 'e1', results: [] } });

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

describe('pérdidas al sincronizar en el motor', () => {
  it('B1: un pedido rechazado como invalid deja su captura entera, con el anticipo, para recuperarla', async () => {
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
      pull: emptyPull(),
    };
    await new SyncEngine(store, transport, DEVICE, () => 'x').sync();

    const [failed] = await store.listFailed();
    expect(failed).toMatchObject({ reason: 'quote_not_accepted', op: { entityId: 'o1', fields: order, initialPayment: payment } });
  });

  it('m5: no se puede borrar una clienta que tiene cotizaciones o pedidos en el teléfono', async () => {
    const store = await setup();
    await store.applyPullPage([
      local('client', 'c1', { name: 'Clienta ficticia' }, 5, 1),
      local('quote', 'q3', { status: 'enviada', title: 'Ramo ficticio', clientId: 'c1' }, 6, 1),
      local('client', 'c2', { name: 'Otra clienta ficticia' }, 7, 1),
    ], {});
    const engine = new SyncEngine(store, { push: quietPush, pull: emptyPull() }, DEVICE, () => 'x');

    await expect(engine.remove('client', 'c1')).rejects.toThrow('no se puede borrar');
    expect((await store.getRecord('client', 'c1'))?.deleted).toBe(false);
    // Una clienta sin cotizaciones ni pedidos se sigue borrando como antes.
    await engine.remove('client', 'c2');
    expect((await store.getRecord('client', 'c2'))?.deleted).toBe(true);
  });

  it('m5: tampoco se borra si la cotización que la nombra aún no se envía', async () => {
    const store = await setup();
    await store.applyPullPage([local('client', 'c1', { name: 'Clienta ficticia' }, 5, 1)], {});
    const engine = new SyncEngine(store, { push: quietPush, pull: emptyPull() }, DEVICE, () => 'x');
    const fields = { status: 'borrador', title: 'Ramo ficticio', clientId: 'c1' };
    await store.saveLocalMutation(local('quote', 'q9', fields), op('quote', 'q9', 'create', fields, { baseRevision: 0, prevOpId: null }));

    await expect(engine.remove('client', 'c1')).rejects.toThrow('no se puede borrar');
  });

  it('m5: tampoco se borra si la nombra una venta en tienda pendiente o un cambio rechazado por revisar', async () => {
    const store = await setup();
    await store.applyPullPage([local('client', 'c1', { name: 'Clienta ficticia' }, 5, 1), local('client', 'c2', { name: 'Otra clienta ficticia' }, 6, 1)], {});
    const engine = new SyncEngine(store, { push: quietPush, pull: emptyPull() }, DEVICE, () => 'x');
    const order = { quoteId: 'q7', folio: 'D1-0002' };
    const counter = { fields: { entry: 'mostrador', status: 'aceptada', clientId: 'c1' }, baseRevision: 0 };
    await store.saveLocalMutation(local('order', 'o7', order), op('order', 'o7', 'create', order, { baseRevision: 0, prevOpId: null, counterQuote: counter }));
    await expect(engine.remove('client', 'c1')).rejects.toThrow('no se puede borrar');

    // La vista local ya tomó lo del servidor (otra clienta); solo el cambio rechazado nombra a c2.
    await store.applyPullPage([local('client', 'c3', { name: 'Tercera clienta ficticia' }, 7, 1), local('quote', 'q8', { status: 'borrador', title: 'Ramo ficticio', clientId: 'c3' }, 8, 1)], {});
    const rejected = op('quote', 'q8', 'update', { clientId: 'c2' }, { baseRevision: 1, prevOpId: null });
    await store.saveLocalMutation(local('quote', 'q8', { status: 'borrador', title: 'Ramo ficticio', clientId: 'c3' }, 8, 1), rejected);
    const localSeq = (await store.listPending()).find((entry) => entry.op.opId === rejected.opId)!.localSeq;
    await store.applyPushResults({ removeOpIds: [], records: [], conflicts: [], failed: [{ op: rejected, record: null, reason: 'bad_fields:clientId', localSeq }] });
    expect((await store.listPending()).some((entry) => entry.op.opId === rejected.opId)).toBe(false);
    await expect(engine.remove('client', 'c2')).rejects.toThrow('no se puede borrar');
  });

  it('«Ya lo capturé»: una restauración que vuelve a perder el registro lo muestra otra vez; lo demás sigue oculto', async () => {
    const store = await setup();
    const order = { folio: 'D1-0007', description: 'Ramo ficticio' };
    await store.applyPullPage([local('order', 'o5', order, 12, 1)], {});
    const recovered = JSON.stringify([
      { entity: 'order', id: 'o5', deleted: false, fields: order },
      { entity: 'order', id: 'o6', deleted: false, fields: { folio: 'D1-0008' } },
    ]);
    await store.setMeta({ [META.recovered]: recovered, [META.recoveredHidden]: JSON.stringify(['order:o5', 'order:o6']) });
    let pulls = 0;
    const transport: Transport = {
      push: async () => ({ status: 200, body: { epoch: 'e2', results: [] } }),
      pull: async (cursor, epoch) => (pulls++ === 0
        ? { status: 409, body: { error: 'epoch_changed', epoch: 'e2', restoredAtSeq: 10 } as never }
        : emptyPull('e2')(cursor, epoch)),
    };
    await new SyncEngine(store, transport, DEVICE, () => 'x').sync();

    expect(JSON.parse((await store.getMeta(META.recoveredHidden))!)).toEqual(['order:o6']);
    // La copia vieja y la nueva quedan las dos: nada guardado se borra al ocultar.
    expect(JSON.parse((await store.getMeta(META.recovered))!).filter((entry: { id: string }) => entry.id === 'o5')).toHaveLength(2);
  });
});
