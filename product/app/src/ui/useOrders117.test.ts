import { act, createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AgendaItem117, OrderAction117, OrdersProps117 } from '../order/orderTypes117';
import type { OrderRecord } from '../order/repository';
import {
  deferredPaymentScope117,
  deferredPaymentStorageKey117,
  readDeferredPaymentIntents117,
  saveDeferredPaymentIntent117,
} from '../order/deferredPayment117';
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

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    key: (index: number) => [...values.keys()][index] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, String(value)); },
    removeItem: (key: string) => { values.delete(key); },
    clear: () => { values.clear(); },
  };
}

describe('useOrders117: anular o corregir tras el «Deshacer» (#550, M2)', () => {
  const paid = { id: 'pay-1', orderId: 'o1', amountCents: 400, method: 'efectivo', effectiveDate: '2026-12-10', createdAt: '2026-12-10T18:00:00Z', createdBy: 'u1', note: null, reverses: null, replaces: null } as const;
  const shown = (): AgendaItem117 => row('o1', { payments: [{ ...paid }], paid: 400, balance: 600 });
  const action: OrderAction117 = { kind: 'reverse', paymentId: 'pay-1', reason: 'duplicado' };
  const scope = deferredPaymentScope117('u1', undefined);
  const globals = globalThis as Record<string, unknown>;
  const previousStorage = globals.localStorage;
  const storage = () => globals.localStorage as ReturnType<typeof memoryStorage>;
  const intent = {
    paymentId: 'pay-1', orderId: 'o1', folio: 'D1-0001', kind: 'void' as const, reason: 'duplicado', at: '2026-12-18T18:00:00Z',
  };

  beforeEach(() => {
    latest = null;
    mocks.readAgenda.mockReset();
    mocks.applyOrder.mockReset();
    globals.localStorage = memoryStorage();
    // La intención guardada caduca a los 7 días: el reloj se queda en la fecha de los datos.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-18T18:00:00Z') });
  });
  afterEach(() => {
    vi.useRealTimers();
    globals.localStorage = previousStorage;
  });

  it('salir de Pedidos: con el hook desmontado la anulación se escribe igual y borra la intención', async () => {
    mocks.readAgenda.mockImplementation(async () => [shown()]);
    mocks.applyOrder.mockImplementation(async () => shown());
    saveDeferredPaymentIntent117(scope, intent);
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
    expect(readDeferredPaymentIntents117(scope)).toEqual([]);
    expect(storage().getItem(deferredPaymentStorageKey117(scope))).toBeNull();
  });

  it('vencer el plazo con Pedidos montado y libre pasa por la acción normal, recarga y borra la intención', async () => {
    mocks.readAgenda.mockImplementation(async () => [shown()]);
    mocks.applyOrder.mockImplementation(async () => shown());
    saveDeferredPaymentIntent117(scope, intent);
    await screen.mount(() => createElement(Harness, { props }));
    await settle();
    const reads = mocks.readAgenda.mock.calls.length;

    let ok: boolean | undefined;
    await act(async () => { ok = await latest!.writeDeferred('o1', action, false); });
    await settle();
    expect(ok).toBe(true);
    expect(mocks.applyOrder).toHaveBeenCalledTimes(1);
    expect(mocks.readAgenda.mock.calls.length).toBeGreaterThan(reads);
    expect(readDeferredPaymentIntents117(scope)).toEqual([]);
    expect(latest?.pending).toEqual([]);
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
    expect(readDeferredPaymentIntents117(scope)).toMatchObject([
      { paymentId: 'pay-1', orderId: 'o1', folio: 'D1-0001', kind: 'void', reason: 'duplicado' },
    ]);

    // Otra cuenta abre Pedidos: no ve el aviso ajeno.
    const other = makeProps({ port: { deps: { store: {}, engine: {}, author: 'u2' }, current: () => true } } as unknown as Partial<OrdersProps117>);
    await screen.mount(() => createElement(Harness, { props: other }));
    await settle();
    expect(latest?.pending).toEqual([]);
    await screen.unmount();

    // La misma cuenta vuelve a Pedidos: ve la intención guardada y la descarta con «Descartar».
    await screen.mount(() => createElement(Harness, { props }));
    await settle();
    expect(latest?.pending).toMatchObject([
      { paymentId: 'pay-1', orderId: 'o1', folio: 'D1-0001', kind: 'void', reason: 'duplicado', buyer: 'Cliente' },
    ]);
    await act(async () => { latest!.discardPending(latest!.pending[0]!); });
    expect(latest?.pending).toEqual([]);
    expect(readDeferredPaymentIntents117(scope)).toEqual([]);
  });

  it('un rechazo mientras Pedidos sigue abierto guarda la intención para sobrevivir a recargar', async () => {
    mocks.readAgenda.mockImplementation(async () => [shown()]);
    mocks.applyOrder.mockImplementation(async () => { throw new Error('Ya se anuló este pago.'); });
    await screen.mount(() => createElement(Harness, { props }));
    await settle();

    let ok: boolean | undefined;
    await act(async () => { ok = await latest!.writeDeferred('o1', { kind: 'correctDate', paymentId: 'pay-1', date: '2026-12-09' }, true); });
    await settle();
    expect(ok).toBe(false);
    expect(latest?.pending).toMatchObject([
      { paymentId: 'pay-1', orderId: 'o1', folio: 'D1-0001', kind: 'correct', reason: 'fecha_incorrecta', date: '2026-12-09' },
    ]);
    expect(readDeferredPaymentIntents117(scope)).toHaveLength(1);
    expect(latest?.lastError()).toBe('No se corrigió la fecha del pago de $4. Ya se anuló este pago.');
  });

  it('Minor 1: la intención cuyo pago ya está anulado o corregido se filtra y borra en silencio', async () => {
    const reversal = { ...paid, id: 'rev-1', amountCents: -400, reverses: 'pay-1' };
    const resolvedRow = row('o1', { payments: [{ ...paid }, reversal], paid: 0, balance: 1000 });
    mocks.readAgenda.mockImplementation(async () => [resolvedRow]);
    saveDeferredPaymentIntent117(scope, intent);
    await screen.mount(() => createElement(Harness, { props }));
    await settle();

    expect(latest?.pending).toEqual([]);
    expect(readDeferredPaymentIntents117(scope)).toEqual([]);
    expect(storage().getItem(deferredPaymentStorageKey117(scope))).toBeNull();

    const replacement = { ...paid, id: 'rep-1', replaces: 'pay-1' };
    const correctedRow = row('o1', { payments: [{ ...paid }, replacement], paid: 0, balance: 1000 });
    mocks.readAgenda.mockImplementation(async () => [correctedRow]);
    saveDeferredPaymentIntent117(scope, { ...intent, kind: 'correct', reason: 'fecha_incorrecta', date: '2026-12-09' });
    await screen.mount(() => createElement(Harness, { props }));
    await settle();
    expect(latest?.pending).toEqual([]);
    expect(readDeferredPaymentIntents117(scope)).toEqual([]);
  });
});

describe('useOrders117: #605 permiso de lectura y refresco suave', () => {
  const globals = globalThis as Record<string, unknown>;
  const previousStorage = globals.localStorage;

  beforeEach(() => {
    latest = null;
    mocks.readAgenda.mockReset();
    mocks.applyOrder.mockReset();
    mocks.dismissConflict.mockReset();
    globals.localStorage = memoryStorage();
    // La intención guardada caduca a los 7 días: el reloj se queda en la fecha de los datos.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-18T18:00:00Z') });
  });
  afterEach(() => {
    vi.useRealTimers();
    globals.localStorage = previousStorage;
  });

  it('la lectura regular conserva filas y detalle con permiso de pedidos en false, sin escribir', async () => {
    const mutate = vi.fn(async () => null);
    const denied = makeProps({ canWrite: () => false, mutate });
    mocks.readAgenda.mockResolvedValueOnce([row('o1')]);
    await screen.mount(() => createElement(Harness, { props: denied }));
    await settle();

    expect(mocks.readAgenda).toHaveBeenCalledTimes(1);
    expect(latest?.rows.map((entry) => entry.order.id)).toEqual(['o1']);
    expect(latest?.selected?.order.id).toBe('o1');
    expect(latest?.error).toBe('');
    expect(latest?.busy).toBe(false);

    let ok = true;
    await act(async () => { ok = await latest!.run({ kind: 'prepare' }); });
    expect(ok).toBe(false);
    expect(mocks.applyOrder).not.toHaveBeenCalled();
    expect(mutate).not.toHaveBeenCalled();
  });

  it('la bandeja global no lee sin permiso y al cambiar de ámbito cierra la selección anterior', async () => {
    const denied = makeProps({ canWrite: () => false, reviewInbox: true });
    mocks.readAgenda.mockResolvedValue([row('o1')]);
    await screen.mount(() => createElement(Harness, { props: denied }));
    await settle();
    expect(mocks.readAgenda).not.toHaveBeenCalled();
    expect(latest?.rows).toEqual([]);
    expect(latest?.selected).toBeNull();
    expect(latest?.busy).toBe(false);
    await screen.unmount();

    mocks.readAgenda.mockReset();
    let release: ((rows: AgendaItem117[]) => void) | null = null;
    mocks.readAgenda
      .mockResolvedValueOnce([row('o1')])
      .mockImplementationOnce(() => new Promise<AgendaItem117[]>((resolve) => { release = resolve; }));
    const scoped = makeProps({
      canWrite: () => true,
      reviewInbox: true,
      initialId: 'o1',
      recorder: 'Ana Ficticia',
      receivers: ['Ana Ficticia'],
    });
    await screen.mount(() => createElement(Harness, { props: scoped }));
    await settle();
    expect(latest?.selected?.order.id).toBe('o1');

    scoped.initialId = 'o2';
    await screen.redraw();
    await settle();
    expect(latest?.rows).toEqual([]);
    expect(latest?.selected).toBeNull();
    expect(latest?.busy).toBe(true);

    await act(async () => { release?.([row('o2')]); });
    await settle();
    expect(latest?.rows.map((entry) => entry.order.id)).toEqual(['o2']);
    expect(latest?.selected?.order.id).toBe('o2');
  });

  it('un refresco fallido en el mismo ámbito conserva detalle y no despacha escrituras ni Undo', async () => {
    const scope = deferredPaymentScope117('u1', undefined);
    saveDeferredPaymentIntent117(scope, {
      paymentId: 'pay-1', orderId: 'o1', folio: 'D1-0001', kind: 'void', reason: 'duplicado', at: '2026-12-18T18:00:00Z',
    });
    const mutate = vi.fn(async () => null);
    const live = makeProps({ snapshot: 's1', canWrite: () => true, mutate });
    mocks.readAgenda
      .mockResolvedValueOnce([row('o1')])
      .mockRejectedValue(new Error('sin red'));
    await screen.mount(() => createElement(Harness, { props: live }));
    await settle();
    expect(latest?.selected?.order.id).toBe('o1');
    expect(readDeferredPaymentIntents117(scope)).toHaveLength(1);

    live.snapshot = 's2';
    await screen.redraw();
    await settle();
    expect(latest?.rows.map((entry) => entry.order.id)).toEqual(['o1']);
    expect(latest?.selected?.order.id).toBe('o1');
    expect(latest?.error).toBe('');
    expect(mocks.applyOrder).not.toHaveBeenCalled();
    expect(mutate).not.toHaveBeenCalled();
    expect(readDeferredPaymentIntents117(scope)).toHaveLength(1);

    await act(async () => { latest!.refresh(); });
    await settle();
    expect(latest?.rows.map((entry) => entry.order.id)).toEqual(['o1']);
    expect(latest?.selected?.order.id).toBe('o1');
    expect(latest?.error).toBe('');
    expect(mocks.applyOrder).not.toHaveBeenCalled();
    expect(mutate).not.toHaveBeenCalled();
    expect(readDeferredPaymentIntents117(scope)).toHaveLength(1);
  });

  it('open y back durante un refresco suave cancelan la lectura vieja sin reponer selección obsoleta', async () => {
    let releaseRefresh: ((rows: AgendaItem117[]) => void) | null = null;
    let releaseOpen: ((rows: AgendaItem117[]) => void) | null = null;
    let releaseBack: ((rows: AgendaItem117[]) => void) | null = null;
    let releaseBackReload: ((rows: AgendaItem117[]) => void) | null = null;
    mocks.readAgenda.mockResolvedValueOnce([row('o1'), row('o2')]);
    await screen.mount(() => createElement(Harness, { props: makeProps({ initialId: 'o1' }) }));
    await settle();
    expect(latest?.selected?.order.id).toBe('o1');

    mocks.readAgenda
      .mockImplementationOnce(() => new Promise<AgendaItem117[]>((resolve) => { releaseRefresh = resolve; }))
      .mockImplementationOnce(() => new Promise<AgendaItem117[]>((resolve) => { releaseOpen = resolve; }));
    await act(async () => { latest!.refresh(); });
    expect(releaseRefresh).not.toBeNull();
    await act(async () => { latest!.open('o2'); });
    expect(releaseOpen).not.toBeNull();

    await act(async () => { releaseRefresh?.([row('o1')]); });
    await settle();
    expect(latest?.selected).toBeNull();
    expect(latest?.busy).toBe(true);

    await act(async () => { releaseOpen?.([row('o1'), row('o2', { balance: 500 })]); });
    await settle();
    expect(latest?.selected?.order.id).toBe('o2');
    expect(latest?.selected?.balance).toBe(500);
    expect(latest?.busy).toBe(false);

    mocks.readAgenda
      .mockImplementationOnce(() => new Promise<AgendaItem117[]>((resolve) => { releaseBack = resolve; }))
      .mockImplementationOnce(() => new Promise<AgendaItem117[]>((resolve) => { releaseBackReload = resolve; }));
    await act(async () => { latest!.refresh(); });
    expect(releaseBack).not.toBeNull();
    await act(async () => { latest!.back(); });
    expect(releaseBackReload).not.toBeNull();
    expect(latest?.selected).toBeNull();
    expect(latest?.rows.map((entry) => entry.order.id)).toEqual(['o1', 'o2']);
    expect(latest?.busy).toBe(false);

    await act(async () => { releaseBack?.([row('o1'), row('o2', { balance: 500 })]); });
    await settle();
    expect(latest?.selected).toBeNull();
    expect(latest?.rows.map((entry) => entry.order.id)).toEqual(['o1', 'o2']);
    expect(latest?.busy).toBe(false);

    await act(async () => { releaseBackReload?.([row('o1'), row('o2')]); });
    await settle();
    expect(latest?.selected).toBeNull();
    expect(latest?.rows.map((entry) => entry.order.id)).toEqual(['o1', 'o2']);
    expect(latest?.busy).toBe(false);
  });

  it('Minor: back cancela refresco suave y relee filas nuevas sin abrir hoja ni bloquear foco', async () => {
    let releaseCancelled: ((rows: AgendaItem117[]) => void) | null = null;
    let releaseReload: ((rows: AgendaItem117[]) => void) | null = null;
    mocks.readAgenda.mockResolvedValueOnce([row('o1'), row('o2')]);
    const live = makeProps({ initialId: 'o1', snapshot: 's1' });
    await screen.mount(() => createElement(Harness, { props: live }));
    await settle();
    expect(latest?.selected?.order.id).toBe('o1');
    expect(latest?.rows.map((entry) => entry.order.id)).toEqual(['o1', 'o2']);

    mocks.readAgenda
      .mockImplementationOnce(() => new Promise<AgendaItem117[]>((resolve) => { releaseCancelled = resolve; }))
      .mockImplementationOnce(() => new Promise<AgendaItem117[]>((resolve) => { releaseReload = resolve; }));
    live.snapshot = 's2';
    await screen.redraw();
    await settle();
    expect(releaseCancelled).not.toBeNull();

    await act(async () => { latest!.back(); });
    await settle();
    expect(mocks.readAgenda).toHaveBeenCalledTimes(3);
    expect(releaseReload).not.toBeNull();
    expect(latest?.selected).toBeNull();
    expect(latest?.rows.map((entry) => entry.order.id)).toEqual(['o1', 'o2']);
    expect(latest?.busy).toBe(false);

    await act(async () => { releaseCancelled?.([row('o1'), row('o2'), row('o-stale')]); });
    await settle();
    expect(latest?.rows.map((entry) => entry.order.id)).toEqual(['o1', 'o2']);
    expect(latest?.selected).toBeNull();
    expect(latest?.busy).toBe(false);

    await act(async () => { releaseReload?.([row('o1'), row('o2'), row('o3', { balance: 500 })]); });
    await settle();
    expect(latest?.rows.map((entry) => entry.order.id)).toEqual(['o1', 'o2', 'o3']);
    expect(latest?.rows.find((entry) => entry.order.id === 'o3')?.balance).toBe(500);
    expect(latest?.selected).toBeNull();
    expect(latest?.busy).toBe(false);
    expect(latest?.error).toBe('');
  });
});
