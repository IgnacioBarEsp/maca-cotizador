import { act, createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import { fakeScreen } from './mountedDom';

const mocks = vi.hoisted(() => ({ readAgenda: vi.fn(), applyOrder: vi.fn(), dismissConflict: vi.fn() }));
vi.mock('../order/agenda117', () => ({ readAgenda117: mocks.readAgenda }));
vi.mock('../order/actions117', () => ({ applyOrder117: mocks.applyOrder }));

import { useOrders117 } from './useOrders117';

function row(id = 'o1', extra: Partial<AgendaItem117> = {}): AgendaItem117 {
  return {
    order: {
      id, quoteId: 'q1', clientId: null, modelId: null, origin: 'propio', description: 'Ramo ficticio', folio: 'D1-0001',
      folioReview: false, itemsCents: 1000, shippingCents: 0, totalCents: 1000, state: 'confirmado', stateHistory: [],
      modality: 'recoleccion', deliveryDate: '2026-12-20', shiftId: null, deliveryTime: '12:00', createdAt: '2026-12-18T18:00:00Z',
      createdBy: 'u1', pending: false, practice: false, lines: [], fields: {},
    },
    meta: {} as AgendaItem117['meta'], payments: [], paid: 0, balance: 1000, turn: '', stage: 'Confirmado', photoKey: null,
    blocked: false, ...extra,
  };
}

let latest: ReturnType<typeof useOrders117> | null = null;
function Harness({ props }: { props: OrdersProps117 }) {
  latest = useOrders117(props);
  return null;
}

const makeProps = (over: Partial<OrdersProps117> = {}): OrdersProps117 => ({
  port: { deps: { store: {}, engine: {}, author: 'u1' }, current: () => true },
  ctx: {}, photos: {}, current: () => true, mutate: async () => null, home: () => {},
  initialId: 'o1', dismissConflict: mocks.dismissConflict, ...over,
} as unknown as OrdersProps117);
const props = makeProps();

const screen = fakeScreen(() => {});
const settle = async () => { for (let round = 0; round < 10; round += 1) await act(async () => { await Promise.resolve(); }); };

describe('useOrders117', () => {
  beforeEach(() => {
    latest = null;
    mocks.readAgenda.mockReset();
    mocks.applyOrder.mockReset();
    mocks.dismissConflict.mockReset();
  });

  it('Minor 4: si recargar falla después de una acción fallida, muestra el aviso de error de la acción', async () => {
    mocks.readAgenda.mockResolvedValueOnce([row()]).mockRejectedValueOnce(new Error('sin red'));
    mocks.applyOrder.mockRejectedValueOnce(new Error('falló la acción'));
    await screen.mount(() => createElement(Harness, { props }));
    await settle();
    expect(latest?.selected?.order.id).toBe('o1');

    let outcome: boolean | undefined;
    await act(async () => { outcome = await latest!.run({ kind: 'flag', paymentId: 'pay-1', reason: 'duplicado' }); });
    await settle();
    expect(outcome).toBe(false);
    expect(latest?.error).toBe('falló la acción');
  });

  it('Minor 3: muestra el aviso del reemplazo perdedor que trae la agenda', async () => {
    mocks.readAgenda.mockResolvedValueOnce([row('o1', { blocked: true, notice: 'Otra persona corrigió este pago primero. Revisa la fecha.', conflictOpId: 'c1' })]);
    await screen.mount(() => createElement(Harness, { props }));
    await settle();
    expect(latest?.notice).toBe('Otra persona corrigió este pago primero. Revisa la fecha.');
    expect(latest?.conflictId).toBe('c1');
  });

  it('Minor: solo muestra el aviso del pedido que se está viendo, nunca el de otro', async () => {
    mocks.readAgenda.mockResolvedValueOnce([
      row('o1'),
      row('o2', { blocked: true, notice: 'Otra persona corrigió este pago primero. Revisa la fecha.', conflictOpId: 'c2' }),
    ]);
    await screen.mount(() => createElement(Harness, { props }));
    await settle();
    expect(latest?.selected?.order.id).toBe('o1');
    expect(latest?.notice).toBe('');
    expect(latest?.conflictId).toBe('');

    mocks.readAgenda.mockResolvedValueOnce([row('o1'), row('o2', { blocked: true, notice: 'Otra persona anuló este pago primero. Revisa el saldo.', conflictOpId: 'c2' })]);
    await screen.mount(() => createElement(Harness, { props: makeProps({ initialId: 'o2' }) }));
    await settle();
    expect(latest?.notice).toBe('Otra persona anuló este pago primero. Revisa el saldo.');
    expect(latest?.conflictId).toBe('c2');
  });

  it('Major 2: «Entendido» descarta el conflicto, recarga y el pedido vuelve a ser cobrable', async () => {
    mocks.readAgenda
      .mockResolvedValueOnce([row('o1', { blocked: true, notice: 'Otra persona corrigió este pago primero. Revisa la fecha.', conflictOpId: 'c1' })])
      .mockResolvedValueOnce([row('o1', { blocked: false })]);
    mocks.dismissConflict.mockResolvedValueOnce(true);
    await screen.mount(() => createElement(Harness, { props }));
    await settle();
    expect(latest?.selected?.blocked).toBe(true);

    let ok: boolean | undefined;
    await act(async () => { ok = await latest!.dismissNotice(); });
    await settle();
    expect(ok).toBe(true);
    expect(mocks.dismissConflict).toHaveBeenCalledWith('c1');
    expect(mocks.readAgenda).toHaveBeenCalledTimes(2);
    expect(latest?.notice).toBe('');
    expect(latest?.conflictId).toBe('');
    expect(latest?.selected?.blocked).toBe(false);
  });

  it('Minor 2: muestra el aviso de una edición propia rechazada al recargar tras la acción y «Entendido» la descarta', async () => {
    const notice = 'No se guardó tu cambio en estado. Otra persona cambió este pedido.';
    mocks.readAgenda
      .mockResolvedValueOnce([row('o1')])
      .mockResolvedValueOnce([row('o1', { blocked: true, notice, conflictOpId: 'c-state' })])
      .mockResolvedValueOnce([row('o1', { blocked: false })]);
    mocks.applyOrder.mockResolvedValueOnce({});
    mocks.dismissConflict.mockResolvedValueOnce(true);
    await screen.mount(() => createElement(Harness, { props }));
    await settle();

    let ok: boolean | undefined;
    await act(async () => { ok = await latest!.run({ kind: 'prepare' }); });
    await settle();
    expect(ok).toBe(true);
    expect(latest?.notice).toBe(notice);
    expect(latest?.conflictId).toBe('c-state');

    let dismissed: boolean | undefined;
    await act(async () => { dismissed = await latest!.dismissNotice(); });
    await settle();
    expect(dismissed).toBe(true);
    expect(mocks.dismissConflict).toHaveBeenCalledWith('c-state');
    expect(latest?.notice).toBe('');
    expect(latest?.conflictId).toBe('');
  });

  it('Minor 2: un conflicto de quote muestra aviso y «Entendido» lo descarta', async () => {
    const listConflicts = vi.fn(async () => [
      { opId: 'q-conflict', op: { entity: 'quote', kind: 'update', entityId: 'q1', fields: {} } },
    ]);
    mocks.readAgenda
      .mockResolvedValueOnce([row('o1', { blocked: true, notice: 'Otra persona cambió este pedido. Revisa los datos.', conflictOpId: 'q-conflict' })])
      .mockResolvedValueOnce([row('o1', { blocked: false })]);
    mocks.dismissConflict.mockResolvedValue(true);
    const scoped = makeProps({
      port: {
        deps: { store: { listConflicts }, engine: {}, author: 'u1' },
        current: () => true,
      } as unknown as OrdersProps117['port'],
    });
    await screen.mount(() => createElement(Harness, { props: scoped }));
    await settle();
    expect(latest?.notice).toBe('Otra persona cambió este pedido. Revisa los datos.');
    expect(latest?.conflictId).toBe('q-conflict');

    let dismissed: boolean | undefined;
    await act(async () => { dismissed = await latest!.dismissNotice(); });
    await settle();
    expect(dismissed).toBe(true);
    expect(mocks.dismissConflict).toHaveBeenCalledWith('q-conflict');
    expect(latest?.notice).toBe('');
  });

  it('Minor: «Entendido» descarta solo el conflicto mostrado y recarga', async () => {
    const notice = 'Otra persona cambió este pedido. Revisa los datos.';
    mocks.readAgenda
      .mockResolvedValueOnce([row('o1', { blocked: true, notice, conflictOpId: 'c1', conflictOpIds: ['c1', 'c2'] })])
      .mockResolvedValueOnce([row('o1', { blocked: true, notice: 'Otra persona anuló este pago primero. Revisa el saldo.', conflictOpId: 'c2', conflictOpIds: ['c2'] })]);
    const listConflicts = vi.fn(async () => [
      { opId: 'c1', op: { entity: 'order', kind: 'update', entityId: 'o1', fields: { paymentChecks117: '{}' } } },
      { opId: 'c2', op: { entity: 'payment', kind: 'append', entityId: 'p1', fields: { orderId: 'o1', replaces: 'p0' } } },
      { opId: 'c9', op: { entity: 'order', kind: 'update', entityId: 'o2', fields: {} } },
    ]);
    mocks.dismissConflict.mockResolvedValue(true);
    const scoped = makeProps({
      port: {
        deps: { store: { listConflicts }, engine: {}, author: 'u1' },
        current: () => true,
      } as unknown as OrdersProps117['port'],
    });
    await screen.mount(() => createElement(Harness, { props: scoped }));
    await settle();

    let ok: boolean | undefined;
    await act(async () => { ok = await latest!.dismissNotice(); });
    await settle();
    expect(ok).toBe(true);
    expect(mocks.dismissConflict).toHaveBeenCalledTimes(1);
    expect(mocks.dismissConflict).toHaveBeenCalledWith('c1');
    expect(mocks.dismissConflict).not.toHaveBeenCalledWith('c2');
    expect(mocks.dismissConflict).not.toHaveBeenCalledWith('c9');
    expect(mocks.readAgenda).toHaveBeenCalledTimes(2);
    expect(latest?.notice).toBe('Otra persona anuló este pago primero. Revisa el saldo.');
    expect(latest?.conflictId).toBe('c2');
    expect(latest?.selected?.blocked).toBe(true);
  });
});
