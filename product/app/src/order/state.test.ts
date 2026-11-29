import { describe, expect, it } from 'vitest';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { Fields } from '../../../shared/src/protocol/types';
import { UnlinkedTransport } from '../sync/http-transport';
import { readOrder } from './repository';
import { moveOrder } from './state';

async function fixture(patch: Fields = {}) {
  const store = new MemoryRecordStore();
  const newId = () => crypto.randomUUID();
  const now = () => '2026-11-29T06:01:00Z';
  const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId);
  await store.applyPullPage([{
    id: 'order', entity: 'order', revision: 1, seq: 4, deleted: false, lastOpId: null, updatedBy: null,
    fields: {
      quoteId: 'quote', folio: 'D1-0001', createdAt: now(), createdBy: 'autor-a', origin: 'propio',
      description: 'Ramo ficticio', lines: '[{"type":"ajuste","label":"Lazo","amountCents":100,"applyFactor":false}]',
      itemsCents: 100, shippingCents: 0, totalCents: 100, deliveryDate: '2026-11-29',
      state: 'pendiente_anticipo', stateHistory: '[]', modality: 'recoleccion', ...patch,
    },
  }], {});
  const read = async () => readOrder(await store.getRecord('order', 'order'))!;
  return { deps: { store, now, engine, author: 'autor-b', newId }, read, now };
}

describe('order transitions', () => {
  it('uses the authenticated author, retains history and requires a reason for corrections', async () => {
    const { deps, read, now } = await fixture();
    await expect(moveOrder(deps, await read(), 'confirmado')).rejects.toThrow('Anota el anticipo');
    await moveOrder(deps, await read(), 'confirmado', { advanceReason: 'Acuerdo ficticio' });
    const confirmed = await read();
    expect(confirmed.stateHistory).toEqual([{ from: 'pendiente_anticipo', to: 'confirmado', at: now(), by: 'autor-b' }]);
    await moveOrder(deps, confirmed, 'en_produccion');
    await expect(moveOrder(deps, await read(), 'confirmado')).rejects.toThrow('escribe el motivo');
    await moveOrder(deps, await read(), 'confirmado', { reason: 'Cambio ficticio' });
    expect((await read()).stateHistory).toMatchObject([...confirmed.stateHistory, { to: 'en_produccion' }, { to: 'confirmado', reason: 'Cambio ficticio' }]);
    await expect(moveOrder(deps, confirmed, 'en_produccion')).rejects.toThrow('El pedido cambió');
  });
});
