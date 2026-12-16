// Armar, entregar y cobrar en un toque (#416, F4), con el motor y el almacén de verdad. Datos ficticios.
import { describe, expect, it, vi } from 'vitest';
import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { Fields } from '../../../shared/src/protocol/types';
import { UnlinkedTransport } from '../sync/http-transport';
import { handOver, NOT_RECORDED, startMaking, STARTED_WITHOUT_DEPOSIT, UNDONE } from './advance';
import { paymentSummary, readPayments, savePayment } from './payments';
import { readOrder } from './repository';
import { moveOrder } from './state';

const NOW = '2026-12-15T20:00:00Z';

async function fixture(patch: Fields = {}) {
  const store = new MemoryRecordStore();
  const newId = () => crypto.randomUUID();
  const engine = new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId);
  await store.applyPullPage([{
    id: 'order', entity: 'order', revision: 1, seq: 4, deleted: false, lastOpId: null, updatedBy: null,
    fields: {
      quoteId: 'quote', folio: 'D1-0001', createdAt: NOW, createdBy: 'autor-a', origin: 'propio', description: 'Ramo ficticio',
      lines: '[{"type":"ajuste","label":"Lazo","amountCents":10000,"applyFactor":false}]', itemsCents: 10000, shippingCents: 0, totalCents: 10000,
      deliveryDate: '2026-12-15', state: 'confirmado', stateHistory: '[]', modality: 'recoleccion', ...patch,
    },
  }], {});
  const deps = { store, now: () => NOW, engine, author: 'autor-b', newId };
  const read = async () => readOrder(await store.getRecord('order', 'order'))!;
  const balance = async () => paymentSummary((await read()).totalCents, readPayments(await store.listRecords())).balance;
  return { deps, read, balance };
}
const SHIPPING = { modality: 'envio', address: 'Calle ficticia 1', shiftId: 'turno1' };
const AT = { date: '2026-12-15', time: '13:30' };

describe('empezar a armar', () => {
  it('un pedido que espera su anticipo pasa a armarse con el motivo anotado, sin inventar un pago', async () => {
    const { deps, read, balance } = await fixture({ state: 'pendiente_anticipo' });
    await startMaking(deps, await read(), false);
    const order = await read();
    expect(order.stateHistory.map(({ from, to }) => [from, to])).toEqual([['pendiente_anticipo', 'confirmado'], ['confirmado', 'en_produccion']]);
    expect(String(order.fields.ruleOverrides)).toContain(STARTED_WITHOUT_DEPOSIT);
    expect(await balance()).toBe(10000n);
  });

  it('con anticipo no anota ningún motivo, y «Deshacer» regresa a donde estaba', async () => {
    const { deps, read } = await fixture({ state: 'pendiente_anticipo' });
    await savePayment(deps, 'order', { amountCents: 5000, method: 'efectivo', effectiveDate: '2026-12-15' });
    await startMaking(deps, await read(), true);
    expect((await read()).fields.ruleOverrides ?? null).toBeNull();
    await moveOrder(deps, await read(), 'pendiente_anticipo', { reason: UNDONE });
    expect((await read()).state).toBe('pendiente_anticipo');
  });
});

describe('entregar', () => {
  it('un envío listo se entrega en un toque: cobra el saldo, anota la salida y quién recibió', async () => {
    const { deps, read, balance } = await fixture({ ...SHIPPING, state: 'listo' });
    await savePayment(deps, 'order', { amountCents: 4000, method: 'transferencia', effectiveDate: '2026-12-14' });
    await handOver(deps, await read(), { ...AT, receiver: { name: 'Luis Ficticio', relation: 'Quien lo esperaba' }, collected: { balance: 6000n, method: 'efectivo' } });
    const order = await read();
    expect(order.state).toBe('entregado');
    expect(order.stateHistory.map(({ to }) => to)).toEqual(['en_camino', 'entregado']);
    expect(order.fields).toMatchObject({ receiverName: 'Luis Ficticio', receiverRelation: 'Quien lo esperaba', deliveredAt: '2026-12-15T19:30:00.000Z' });
    expect(await balance()).toBe(0n);
  });

  it('sin decir quién recibió ni cobrar, se entrega y el saldo se queda', async () => {
    const { deps, read, balance } = await fixture({ ...SHIPPING, state: 'en_camino' });
    await handOver(deps, await read(), { ...AT, receiver: null, collected: null });
    expect((await read()).fields).toMatchObject({ state: 'entregado', receiverName: NOT_RECORDED, receiverRelation: NOT_RECORDED });
    expect(await balance()).toBe(10000n);
  });

  it('en la tienda, sin nombre, no guarda ningún relleno', async () => {
    const { deps, read } = await fixture({ state: 'listo' });
    await handOver(deps, await read(), { ...AT, receiver: null, collected: null });
    expect((await read()).fields).toMatchObject({ state: 'entregado', receiverName: null, receiverRelation: null });
  });

  it('si el saldo cambió por otro pago, no cobra dos veces ni entrega', async () => {
    const { deps, read, balance } = await fixture({ state: 'listo' });
    const seen = await read();
    await savePayment(deps, 'order', { amountCents: 10000, method: 'efectivo', effectiveDate: '2026-12-15' });
    await expect(handOver(deps, seen, { ...AT, receiver: null, collected: { balance: 10000n, method: 'efectivo' } })).rejects.toThrow('El saldo cambió');
    expect((await read()).state).toBe('listo');
    expect(await balance()).toBe(0n);
  });

  it('si otra persona ya lo movió, no cobra: la entrega se revisa antes que el pago', async () => {
    const { deps, read, balance } = await fixture({ state: 'listo' });
    const seen = await read();
    await moveOrder(deps, seen, 'en_produccion', { reason: 'Cambio ficticio' });
    await expect(handOver(deps, seen, { ...AT, receiver: null, collected: { balance: 10000n, method: 'efectivo' } })).rejects.toThrow('El pedido cambió');
    expect(await balance()).toBe(10000n);
  });

  it('una hora que no ha llegado se rechaza antes de anotar el pago', async () => {
    const { deps, read, balance } = await fixture({ state: 'listo' });
    await expect(handOver(deps, await read(), { date: '2026-12-15', time: '23:00', receiver: null, collected: { balance: 10000n, method: 'efectivo' } })).rejects.toThrow('fecha y hora');
    expect(await balance()).toBe(10000n);
  });

  it('un receptor inválido no guarda ni el cobro ni la salida', async () => {
    const { deps, read } = await fixture({ ...SHIPPING, state: 'listo' });
    await expect(handOver(deps, await read(), { ...AT,
      receiver: { name: 'A'.repeat(SHORT_TEXT_MAX + 1), relation: 'Otra persona' },
      collected: { balance: 10000n, method: 'efectivo' },
    })).rejects.toThrow('Escribe un nombre más corto');
    expect(await deps.store.listPending()).toEqual([]);
    expect((await read()).state).toBe('listo');
  });

  it('un pedido que aún se está armando no guarda el cobro', async () => {
    const { deps, read } = await fixture({ state: 'en_produccion' });
    await expect(handOver(deps, await read(), { ...AT, receiver: null,
      collected: { balance: 10000n, method: 'efectivo' },
    })).rejects.toThrow('El pedido no está listo para entregar');
    expect(await deps.store.listPending()).toEqual([]);
    expect((await read()).state).toBe('en_produccion');
  });

  it('si falla escribir el cobro, no avanza el pedido ni informa un pago guardado', async () => {
    const { deps, read } = await fixture({ ...SHIPPING, state: 'listo' });
    vi.spyOn(deps.store, 'saveLocalMutation').mockRejectedValueOnce(new Error('Fallo de almacén ficticio'));
    await expect(handOver(deps, await read(), { ...AT, receiver: null,
      collected: { balance: 10000n, method: 'efectivo' },
    })).rejects.toThrow('Fallo de almacén ficticio');
    expect(await deps.store.listPending()).toEqual([]);
    expect((await read()).state).toBe('listo');
  });

  it.each(['en_camino', 'entregado'] as const)('si falla escribir %s, conserva un pago y deja terminar la entrega al releer', async (failureAt) => {
    const { deps, read, balance } = await fixture({ ...SHIPPING, state: 'listo' });
    const persist = deps.store.saveLocalMutation.bind(deps.store);
    const storage = vi.spyOn(deps.store, 'saveLocalMutation').mockImplementation(async (record, ...args) => {
      if (record.entity === 'order' && record.fields.state === failureAt) throw new Error('Fallo de almacén ficticio');
      return persist(record, ...args);
    });
    const input = { ...AT, receiver: null };
    await expect(handOver(deps, await read(), { ...input, collected: { balance: 10000n, method: 'efectivo' } })).resolves.toBe('payment-saved');
    expect((await read()).state).toBe(failureAt === 'en_camino' ? 'listo' : 'en_camino');
    expect(await balance()).toBe(0n);

    storage.mockRestore();
    await expect(handOver(deps, await read(), { ...input, collected: null })).resolves.toBe(true);
    expect((await read()).stateHistory.map(({ to }) => to)).toEqual(['en_camino', 'entregado']);
    expect(readPayments(await deps.store.listRecords())).toHaveLength(1);
    expect(await balance()).toBe(0n);
  });
});
