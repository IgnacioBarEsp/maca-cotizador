import { act, createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeScreen } from './mountedDom';
import type { AgendaItem117, OrderAction117, OrdersProps117 } from '../order/orderTypes117';
import type { OrderRecord } from '../order/repository';
import { useOrders117 } from './useOrders117';

const mocked = vi.hoisted(() => ({
  read: vi.fn(),
  apply: vi.fn(),
}));

vi.mock('../order/agenda117', () => ({ readAgenda117: mocked.read }));
vi.mock('../order/actions117', () => ({ applyOrder117: mocked.apply }));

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

const screen = fakeScreen(() => {});
const settle = async () => {
  for (let round = 0; round < 10; round += 1) await act(async () => { await Promise.resolve(); });
};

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
});
