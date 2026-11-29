import { describe, expect, it } from 'vitest';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { Fields } from '../../../shared/src/protocol/types';
import { UnlinkedTransport } from '../sync/http-transport';
import { readOrder } from './repository';
import { cancelOrder, deliverOrder, moveOrder } from './state';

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

  it('stores a late delivery across the Mexico City date boundary and keeps its audit on correction', async () => {
    const { deps, read } = await fixture({ state: 'listo', pickupByOther: true });
    const input = { date: '2026-11-28', time: '23:55', name: '', relation: '' };
    await expect(deliverOrder(deps, await read(), input)).rejects.toThrow('quién recibió');
    await expect(deliverOrder(deps, await read(), { ...input, date: '2026-11-29', time: '00:10', name: 'Persona ficticia' })).rejects.toThrow('fecha y hora');
    await deliverOrder(deps, await read(), { ...input, name: 'Persona ficticia' });
    await moveOrder(deps, await read(), 'listo', { reason: 'Entrega anotada por error' });
    expect((await read()).fields).toMatchObject({
      deliveredAt: '2026-11-29T05:55:00.000Z', deliveryCapturedAt: '2026-11-29T06:01:00Z',
      deliveryCapturedBy: 'autor-b', receiverName: 'Persona ficticia', receiverRelation: null,
    });
  });

  it('keeps a cancellation terminal and records the selected agreement', async () => {
    const { deps, read } = await fixture();
    await cancelOrder(deps, await read(), 'credito', 'Acuerdo ficticio');
    const cancelled = await read();
    expect(cancelled.fields).toMatchObject({ cancelOutcome: 'credito', cancelNote: 'Acuerdo ficticio', state: 'cancelado' });
    await expect(moveOrder(deps, cancelled, 'confirmado', { reason: 'Cambio' })).rejects.toThrow('estado anterior');
  });

  it('appends a second shipping delivery and preserves the recipient and author of the first', async () => {
    const { deps, read } = await fixture({ state: 'en_camino', modality: 'envio', address: 'Calle ficticia', shiftId: 'turno1' });
    await deliverOrder({ ...deps, author: 'autor-a' }, await read(), { date: '2026-11-28', time: '23:48', name: 'Persona ficticia A', relation: 'Madre' });
    await moveOrder(deps, await read(), 'en_camino', { reason: 'Revisión ficticia' });
    await deliverOrder(deps, await read(), { date: '2026-11-28', time: '23:55', name: 'Persona ficticia B', relation: 'Hermana' });
    const fields = (await read()).fields;
    expect(JSON.parse(String(fields.deliveryHistory))).toEqual([
      { deliveredAt: '2026-11-29T05:48:00.000Z', deliveryCapturedAt: deps.now(), deliveryCapturedBy: 'autor-a', receiverName: 'Persona ficticia A', receiverRelation: 'Madre' },
      { deliveredAt: '2026-11-29T05:55:00.000Z', deliveryCapturedAt: deps.now(), deliveryCapturedBy: 'autor-b', receiverName: 'Persona ficticia B', receiverRelation: 'Hermana' },
    ]);
  });
});
