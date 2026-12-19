import { act, createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AgendaItem117, OrderAction117, OrdersProps117 } from '../order/orderTypes117';
import type { OrderRecord } from '../order/repository';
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
    mocks.applyOrder.mockResolvedValueOnce(row('o1'));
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

// Escrituras de #574 (guard con permiso por familia y relectura sin cobro doble), sobre los mismos mocks.
const mocked = { read: mocks.readAgenda, apply: mocks.applyOrder };

const now = '2026-01-31T12:00:00.000Z';

function item(paid: number, balance: number): AgendaItem117 {
  const order: OrderRecord = {
    id: 'o1', quoteId: 'q1', clientId: 'c1', modelId: null, origin: 'propio',
    description: 'Ramo ficticio', folio: 'D1-0001', folioReview: false, itemsCents: 1000,
    shippingCents: 0, totalCents: 1000, state: 'confirmado' as OrderRecord['state'],
    stateHistory: [] as unknown as OrderRecord['stateHistory'], modality: 'recoleccion' as unknown as OrderRecord['modality'],
    deliveryDate: '2026-02-01', shiftId: null, deliveryTime: '12:00', createdAt: now,
    createdBy: 'uid-ficticio', pending: false, practice: false, lines: [] as unknown as OrderRecord['lines'],
    fields: {} as unknown as OrderRecord['fields'],
  };
  const payments = paid > 0 ? [{
    id: 'p1', orderId: 'o1', amountCents: paid, method: 'efectivo' as const,
    effectiveDate: '2026-01-31', createdAt: now, createdBy: 'uid-ficticio',
    note: null, reverses: null,
  }] : [];
  return {
    order, meta: {} as AgendaItem117['meta'], payments, paid, balance,
    turn: '1', stage: 'Confirmado', photoKey: null, blocked: false,
  };
}

let hook: ReturnType<typeof useOrders117>;
function Probe({ props }: { props: OrdersProps117 }) {
  hook = useOrders117(props);
  return null;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useOrders117: pago después de encolar', () => {
  it('si current cambia al encolar, muestra el pedido guardado y devuelve éxito', async () => {
    const shown = item(0, 1000);
    const updated = item(1000, 0);
    let current = true;
    let queued = false;
    const deps = { now: () => now };
    const props = {
      port: { deps, current: () => true },
      ctx: { data: { workshop: 'taller-ficticio', sessionKey: 'scope-1' } },
      photos: {},
      current: () => current,
      mutate: async () => null,
      home: () => {},
      initialId: 'o1',
      recorder: 'Ana Ficticia',
      receivers: ['Ana Ficticia'],
    } as unknown as OrdersProps117;
    mocked.read.mockImplementation(async () => [queued ? updated : shown]);
    mocked.apply.mockImplementation(async () => {
      queued = true;
      current = false;
      return updated;
    });

    await screen.mount(() => createElement(Probe, { props }));
    await settle();
    expect(hook.selected?.balance).toBe(1000);

    const action: OrderAction117 = {
      kind: 'pay', cents: 1000, method: 'efectivo', at: now, receiver: 'Ana Ficticia',
    };
    let ok = false;
    await act(async () => {
      ok = await hook.run(action);
    });
    current = true;
    await screen.redraw();

    expect(mocked.apply).toHaveBeenCalledWith(props, shown, action);
    expect(ok).toBe(true);
    expect(hook.selected?.paid).toBe(1000);
    expect(hook.selected?.balance).toBe(0);
    expect(hook.error).toBe('');
    expect(hook.busy).toBe(false);
  });

  it('si la relectura falla tras cobrar, muestra la fila optimista, avisa y no permite cobrar dos veces', async () => {
    const shown = item(0, 1000);
    const optimistic = { ...item(1000, 0), reloading: true };
    let ready = false;
    const props = {
      port: { deps: { now: () => now }, current: () => true },
      ctx: { data: { workshop: 'taller-ficticio', sessionKey: 'scope-1' } },
      photos: {},
      current: () => true,
      mutate: async () => null,
      canWrite: () => true,
      home: () => {},
      initialId: 'o1',
      recorder: 'Ana Ficticia',
      receivers: ['Ana Ficticia'],
    } as unknown as OrdersProps117;
    mocked.read.mockImplementation(async () => {
      if (ready) throw new Error('lectura fallida');
      return [shown];
    });
    mocked.apply.mockImplementation(async () => {
      ready = true;
      return optimistic;
    });

    await screen.mount(() => createElement(Probe, { props }));
    await settle();
    expect(hook.selected?.balance).toBe(1000);

    const action: OrderAction117 = {
      kind: 'pay', cents: 1000, method: 'efectivo', at: now, receiver: 'Ana Ficticia',
    };
    let ok = false;
    await act(async () => { ok = await hook.run(action); });
    await settle();
    await screen.redraw();

    expect(ok).toBe(true);
    expect(hook.selected?.reloading).toBe(true);
    expect(hook.selected?.balance).toBe(0);
    expect(hook.notice).toContain('recargando');
    expect(hook.rows).toHaveLength(1);

    let second = true;
    await act(async () => { second = await hook.run(action); });
    expect(second).toBe(false);
    expect(mocked.apply).toHaveBeenCalledTimes(1);
  });

  it('si el permiso se retira a mitad, avisa de permiso y conserva las filas de la agenda', async () => {
    const shown = item(0, 1000);
    let allowed = true;
    const props = {
      port: { deps: { now: () => now }, current: () => true },
      ctx: { data: { workshop: 'taller-ficticio', sessionKey: 'scope-1' } },
      photos: {},
      current: () => true,
      mutate: async () => null,
      canWrite: () => allowed,
      home: () => {},
      initialId: 'o1',
      recorder: 'Ana Ficticia',
      receivers: ['Ana Ficticia'],
    } as unknown as OrdersProps117;
    mocked.read.mockImplementation(async () => [shown]);
    mocked.apply.mockImplementation(async () => {
      allowed = false;
      throw new Error('El pedido cambió. Vuelve a intentarlo.');
    });

    await screen.mount(() => createElement(Probe, { props }));
    await settle();
    expect(hook.selected?.balance).toBe(1000);

    const action: OrderAction117 = {
      kind: 'pay', cents: 1000, method: 'efectivo', at: now, receiver: 'Ana Ficticia',
    };
    let ok = true;
    await act(async () => { ok = await hook.run(action); });
    await screen.redraw();

    expect(ok).toBe(false);
    expect(hook.error).toBe('No tienes permiso para pedidos y pagos. Pide a una administradora que te lo active.');
    expect(hook.rows).toHaveLength(1);
    expect(hook.selected?.order.id).toBe('o1');
  });
});

describe('useOrders117: anular o corregir tras el «Deshacer» (#550, M2)', () => {
  const paid = { id: 'pay-1', orderId: 'o1', amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10', createdAt: '2026-12-10T18:00:00Z', createdBy: 'u1', note: null, reverses: null, replaces: null } as const;
  const shown = (): AgendaItem117 => row('o1', { payments: [{ ...paid }], paid: 400, balance: 600 });
  const action: OrderAction117 = { kind: 'reverse', paymentId: 'pay-1', reason: 'duplicado' };

  beforeEach(() => {
    latest = null;
    mocks.readAgenda.mockReset();
    mocks.applyOrder.mockReset();
  });

  it('salir de Pedidos: con el hook desmontado la anulación se escribe igual, con el pedido que se mostraba', async () => {
    mocks.readAgenda.mockImplementation(async () => [shown()]);
    mocks.applyOrder.mockImplementation(async () => shown());
    const live = makeProps();
    await screen.mount(() => createElement(Harness, { props: live }));
    await settle();
    const hook = latest!;
    await screen.unmount();

    let ok: boolean | undefined;
    await act(async () => { ok = await hook.writeDeferred('o1', action, true); });
    expect(ok).toBe(true);
    expect(mocks.applyOrder).toHaveBeenCalledTimes(1);
    expect(mocks.applyOrder).toHaveBeenCalledWith(live, expect.objectContaining({ order: expect.objectContaining({ id: 'o1' }) }), action);
  });

  it('vencer el plazo con Pedidos montado y libre pasa por la acción normal y recarga', async () => {
    mocks.readAgenda.mockImplementation(async () => [shown()]);
    mocks.applyOrder.mockImplementation(async () => shown());
    await screen.mount(() => createElement(Harness, { props }));
    await settle();
    const reads = mocks.readAgenda.mock.calls.length;

    let ok: boolean | undefined;
    await act(async () => { ok = await latest!.writeDeferred('o1', action, false); });
    await settle();
    expect(ok).toBe(true);
    expect(mocks.applyOrder).toHaveBeenCalledTimes(1);
    expect(mocks.readAgenda.mock.calls.length).toBeGreaterThan(reads);
    expect(latest?.lost).toBe('');
  });

  it('con el guard ya no vivo no escribe y lo avisa la próxima vez, solo a la misma cuenta', async () => {
    let alive = true;
    const guarded = makeProps({ current: () => alive });
    mocks.readAgenda.mockImplementation(async () => [shown()]);
    // applyOrder117 → mutate devuelve null con el guard muerto: no se escribe nada.
    mocks.applyOrder.mockImplementation(async () => { throw new Error('El pedido cambió. Vuelve a intentarlo.'); });
    await screen.mount(() => createElement(Harness, { props: guarded }));
    await settle();
    const hook = latest!;
    await screen.unmount();
    alive = false;

    let ok: boolean | undefined;
    await act(async () => { ok = await hook.writeDeferred('o1', action, true); });
    expect(ok).toBe(false);

    // Otra cuenta abre Pedidos: no ve el aviso ajeno.
    const other = makeProps({ port: { deps: { store: {}, engine: {}, author: 'u2' }, current: () => true } } as unknown as Partial<OrdersProps117>);
    await screen.mount(() => createElement(Harness, { props: other }));
    await settle();
    expect(latest?.lost).toBe('');
    await screen.unmount();

    // La misma cuenta vuelve a Pedidos: ve qué no se guardó y lo descarta con «Entendido».
    await screen.mount(() => createElement(Harness, { props }));
    await settle();
    expect(latest?.lost).toBe('No se anuló el pago de $4. La sesión cambió antes de guardarlo. Revisa el pedido y vuelve a intentarlo.');
    await act(async () => { latest!.dismissLost(); });
    expect(latest?.lost).toBe('');
  });

  it('un rechazo mientras Pedidos sigue abierto se muestra de inmediato', async () => {
    mocks.readAgenda.mockImplementation(async () => [shown()]);
    mocks.applyOrder.mockImplementation(async () => { throw new Error('Ya se anuló este pago.'); });
    await screen.mount(() => createElement(Harness, { props }));
    await settle();

    let ok: boolean | undefined;
    await act(async () => { ok = await latest!.writeDeferred('o1', { kind: 'correctDate', paymentId: 'pay-1', date: '2026-12-09' }, true); });
    await settle();
    expect(ok).toBe(false);
    expect(latest?.lost).toBe('No se corrigió la fecha del pago de $4. Ya se anuló este pago.');
    expect(latest?.lastError()).toBe('No se corrigió la fecha del pago de $4. Ya se anuló este pago.');
  });
});
