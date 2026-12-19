import { act, createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeScreen } from './mountedDom';
import type { ReviewProps117 } from './reviewProps117';
import type { Catalog117 } from '../quote/openEditor117';
import { useBooking117 } from './useBooking117';

const mocked = vi.hoisted(() => ({
  read: vi.fn(),
  submit: vi.fn(),
  reverse: vi.fn(),
}));

vi.mock('../order/book117', () => ({
  readBook117: mocked.read,
  submitBook117: mocked.submit,
  reverseBook117: mocked.reverse,
}));

const a = {
  snapshot: { itemsCents: 1560 }, folio: null, version: 'v1', option: 'b',
  answeredAt: '2026-01-01T10:00:00.000Z', name: 'Prueba', size: '',
  job: '', channel: 'WhatsApp', percent: 50, photoKey: null,
};
const r = {
  delivery: {
    shifts: [{ id: 's', label: 'Mañana', weekdays: [0, 1, 2, 3, 4, 5, 6], start: '10:00', end: '14:00' }],
    zones: [{ id: 'z', name: 'Centro', suggestedCents: 0 }],
    noDeliveryDates: [],
  },
  leadHours: 24,
};

let hook: ReturnType<typeof useBooking117>;
function Probe({ props }: { props: ReviewProps117 }) {
  hook = useBooking117(props);
  return null;
}

const screen = fakeScreen(() => {});
const settle = async () => {
  for (let round = 0; round < 20; round += 1) await act(async () => { await Promise.resolve(); });
};

function propsFor(current: () => boolean, canWrite?: (permission: string | null) => boolean): ReviewProps117 {
  const deps = {
    store: {}, engine: {}, author: 'uid-ficticio',
    now: () => '2026-01-01T10:00:00.000Z', newId: () => 'id-ficticio',
  };
  return {
    port: { deps, current: () => true } as unknown as ReviewProps117['port'],
    ctx: { key: 'ctx-1', data: { workshop: 'taller-ficticio', sessionKey: 'scope-1' } } as unknown as Catalog117,
    proposal: 'propuesta-1',
    base: {},
    photos: {} as ReviewProps117['photos'],
    night: false,
    big: false,
    current,
    ...(canWrite ? { canWrite } : {}),
    reserve: async () => null,
    write: async () => null,
    close() {},
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocked.read.mockResolvedValue({ a, r, existing: null });
});

describe('useBooking117: guardado con sync a mitad', () => {
  it('si el pedido ya se guardó, muestra el pedido y libera el botón aunque current cambie', async () => {
    let current = true;
    const props = propsFor(() => current);
    await screen.mount(() => createElement(Probe, { props }));
    await settle();
    expect(hook.busy).toBe(false);

    act(() => { hook.edit({ buyer: 'Prueba', day: '2026-01-10', amt: '15.60' }); });
    await screen.redraw();
    expect(hook.calc?.error).toBe('');

    let resolveSubmit!: (value: unknown) => void;
    mocked.submit.mockImplementation(() => new Promise((resolve) => { resolveSubmit = resolve; }));
    act(() => { hook.save(); });
    expect(hook.busy).toBe(true);

    // La sync termina mientras se guarda y cambia la vista.
    current = false;
    await act(async () => {
      resolveSubmit({ saved: { id: 'pedido-1', folio: 'D1-0001', name: 'Prueba', buyer: 'Prueba', day: '2026-01-10', delivery: 'Recoge en tienda · 12:00', total: 1560, paid: 1560, balance: 0, payment: null } });
      await Promise.resolve();
    });
    await screen.redraw();

    expect(hook.saved?.id).toBe('pedido-1');
    expect(hook.error).toBe('');
    expect(hook.busy).toBe(false);
  });

  it('la reversa no descarta el éxito si current cambia mientras se guarda', async () => {
    let current = true;
    const booked = {
      id: 'pedido-1', folio: 'D1-0001', name: 'Prueba', buyer: 'Prueba', day: '2026-01-10',
      delivery: 'Recoge en tienda · 12:00', total: 1560, paid: 1560, balance: 0,
      payment: { id: 'p1', orderId: 'pedido-1', amountCents: 1560, method: 'efectivo', effectiveDate: '2026-01-01', createdAt: '2026-01-01T10:00:00.000Z', createdBy: 'uid-ficticio', note: null, reverses: null },
    };
    const reversed = { ...booked, paid: 0, balance: 1560, payment: null };
    mocked.read.mockResolvedValue({ a, r, existing: booked });
    const props = propsFor(() => current);
    await screen.mount(() => createElement(Probe, { props }));
    await settle();
    expect(hook.saved?.id).toBe('pedido-1');

    let resolveReverse!: (value: unknown) => void;
    mocked.reverse.mockImplementation(() => new Promise((resolve) => { resolveReverse = resolve; }));
    act(() => { hook.reverse(); });
    current = false;
    await act(async () => {
      resolveReverse(reversed);
      await Promise.resolve();
    });
    await screen.redraw();

    expect(mocked.reverse).toHaveBeenCalledWith(props, booked);
    expect(hook.saved?.paid).toBe(0);
    expect(hook.saved?.balance).toBe(1560);
    expect(hook.error).toBe('');
    expect(hook.busy).toBe(false);
  });

  it('si el permiso de pedidos se retira a mitad, avisa de permiso en vez del error genérico', async () => {
    let allowed = true;
    const props = propsFor(() => true, (permission) => permission === 'pedidos' ? allowed : true);
    await screen.mount(() => createElement(Probe, { props }));
    await settle();
    act(() => { hook.edit({ buyer: 'Prueba', day: '2026-01-10', amt: '15.60' }); });
    await screen.redraw();
    expect(hook.calc?.error).toBe('');

    mocked.submit.mockImplementation(async () => {
      allowed = false;
      throw new Error('No tienes permiso para pedidos y pagos. Pide a una administradora que te lo active.');
    });
    act(() => { hook.save(); });
    await settle();
    await screen.redraw();

    expect(hook.error).toBe('No tienes permiso para pedidos y pagos. Pide a una administradora que te lo active.');
    expect(hook.busy).toBe(false);
  });
});
