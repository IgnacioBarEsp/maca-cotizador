import { act, createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { OrderRecord } from '../order/repository';
import type { useOrders117 } from './useOrders117';
import type { FilaGestos118 } from './gestosWeb118';

const mocks = vi.hoisted(() => ({
  spec: null as FilaGestos118 | null,
}));

vi.mock('./gestosAdaptadores118', async (original) => ({
  ...await original<object>(),
  hayDomGestos118: () => true,
}));
vi.mock('./gestosWeb118', async (original) => ({
  ...await original<object>(),
  registrarFilaGestos118: (spec: FilaGestos118) => {
    mocks.spec = spec;
    return () => { if (mocks.spec === spec) mocks.spec = null; };
  },
}));

import { Agenda117 } from './Agenda117.web';
import { click, webScreen } from '../test/webDom';

const screen = webScreen();
const now = '2026-12-21T18:00:00.000Z';

function makeItem(patch: Partial<Omit<AgendaItem117, 'order'>> & { order?: Partial<OrderRecord> } = {}): AgendaItem117 {
  const { order: orderPatch, ...rest } = patch;
  const order: OrderRecord = {
    id: 'o1', quoteId: 'q1', clientId: null, modelId: null, origin: 'propio', description: 'Ramo ficticio',
    folio: 'D1-0001', folioReview: false, itemsCents: 1000, shippingCents: 0, totalCents: 1000,
    state: 'confirmado', stateHistory: [], modality: 'envio', deliveryDate: '2026-12-21', shiftId: null,
    deliveryTime: '12:00', createdAt: '2026-12-18T18:00:00Z', createdBy: 'u1', pending: false, practice: false,
    lines: [], fields: {}, ...orderPatch,
  };
  return {
    order, meta: { buyer: 'Rosa Ficticia', channel: 'WhatsApp' } as AgendaItem117['meta'], payments: [],
    paid: 0, balance: 1000, turn: '12:00', stage: 'Confirmado', photoKey: null, blocked: false, ...rest,
  };
}

function makeProps(): OrdersProps117 {
  return {
    port: { deps: { author: 'u1', now: () => now }, current: () => true },
    ctx: { data: { workshop: 'w', sessionKey: 's' } }, photos: {}, current: () => true,
    mutate: vi.fn(async () => null), home: vi.fn(), recorder: 'Ana Ficticia', receivers: ['Ana Ficticia'],
  } as unknown as OrdersProps117;
}

function makeH() {
  return {
    rows: [], selected: null, busy: false, error: '', notice: '', conflictId: '',
    open: vi.fn(), back: vi.fn(), refresh: vi.fn(), dismissNotice: vi.fn(async () => true),
    run: vi.fn(async () => true), runOn: vi.fn(async () => true), runOnResult: vi.fn(async () => ({ ok: true })),
    lastError: () => '', writeDeferred: vi.fn(async () => true),
  } as unknown as ReturnType<typeof useOrders117>;
}

beforeEach(() => {
  mocks.spec = null;
  vi.clearAllMocks();
});

describe('Agenda117 · intents declarativos del gesto (#657 Major 2/3)', () => {
  it('Cobrar/Anotar/Entrega/Comprobante piden el intent exacto y no ejecutan clics globales', async () => {
    const previous = process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED;
    process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED = 'true';
    try {
    const item = makeItem();
    const h = { ...makeH(), rows: [item] };
    const onRequestDetail = vi.fn();
    await screen.mount(() => createElement(Agenda117, {
      props: makeProps(), h: h as unknown as ReturnType<typeof useOrders117>, today: '2026-12-21', onRequestDetail,
    }));
    expect(mocks.spec).not.toBeNull();
    const rowEl = screen.container.querySelector('[data-testid="ag-order"]') as unknown as HTMLElement;
    expect(rowEl).toBeTruthy();
    const menu = mocks.spec!.menu!(rowEl)!;
    const run = (label: string): void => {
      const found = menu.items.find((entry) => entry.t === label);
      expect(found, label).toBeTruthy();
      found!.run(rowEl);
    };
    const tray = mocks.spec!.izq!(rowEl);
    const cobrar = tray.find((entry) => entry.t === 'Cobrar');
    expect(cobrar).toBeTruthy();
    cobrar!.run(rowEl);
    expect(onRequestDetail).toHaveBeenLastCalledWith('o1', 'pay');
    run('Anotar pago');
    expect(onRequestDetail).toHaveBeenLastCalledWith('o1', 'pay');
    run('Cambiar la entrega');
    expect(onRequestDetail).toHaveBeenLastCalledWith('o1', 'editDelivery');
    run('Ver la receta');
    expect(h.open).toHaveBeenCalledWith('o1');
    expect(onRequestDetail).not.toHaveBeenCalledWith('o1', 'cancel');
    expect(h.runOn).not.toHaveBeenCalled();
    expect(document.querySelector('[data-testid="order-detail"]')).toBeNull();
    } finally {
      if (previous === undefined) delete process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED;
      else process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED = previous;
    }
  });

  it('listo + envío con saldo: deslizar derecha pide Liquidar/Cobrar y no ejecuta route; con saldo 0 sí ejecuta route', async () => {
    const withBalance = makeItem({
      order: { state: 'listo', modality: 'envio' }, paid: 400, balance: 600,
    });
    const h = { ...makeH(), rows: [withBalance] };
    const onRequestDetail = vi.fn();
    await screen.mount(() => createElement(Agenda117, {
      props: makeProps(), h: h as unknown as ReturnType<typeof useOrders117>, today: '2026-12-21', onRequestDetail,
    }));
    const rowEl = screen.container.querySelector('[data-testid="ag-order"]') as unknown as HTMLElement;
    const der = mocks.spec!.der!(rowEl)!;
    expect(der.t).toBe('Cobrar');
    der.run(rowEl);
    expect(onRequestDetail).toHaveBeenCalledWith('o1', 'settle');
    expect(h.runOnResult).not.toHaveBeenCalled();
    expect(h.runOn).not.toHaveBeenCalled();

    await screen.unmount();
    mocks.spec = null;
    const settled = makeItem({ order: { state: 'listo', modality: 'envio' }, paid: 1000, balance: 0 });
    const h2 = { ...makeH(), rows: [settled] };
    const onRequest2 = vi.fn();
    await screen.mount(() => createElement(Agenda117, {
      props: makeProps(), h: h2 as unknown as ReturnType<typeof useOrders117>, today: '2026-12-21', onRequestDetail: onRequest2,
    }));
    const rowEl2 = screen.container.querySelector('[data-testid="ag-order"]') as unknown as HTMLElement;
    const der2 = mocks.spec!.der!(rowEl2)!;
    expect(der2.t).toBe('Salir a ruta');
    der2.run(rowEl2);
    await Promise.resolve();
    expect(h2.runOnResult).toHaveBeenCalledWith('o1', { kind: 'route' });
    expect(onRequest2).not.toHaveBeenCalled();
  });

  it('Deshacer envía el recibo exacto al escritor y, si falla, no revierte la fila ni oculta el motivo', async () => {
    const item = makeItem();
    const h = {
      ...makeH(),
      rows: [item],
      lastError: () => 'El avance cambió. Revisa el pedido y vuelve a intentarlo.',
    };
    const advanced: AgendaItem117 = {
      ...item,
      order: {
        ...item.order,
        state: 'en_produccion',
        stateHistory: [{ from: 'confirmado', to: 'en_produccion', at: now, by: 'u1' }],
        fields: { state: 'en_produccion', stateHistory: JSON.stringify([{ from: 'confirmado', to: 'en_produccion', at: now, by: 'u1' }]) },
      },
    };
    const onRequestDetail = vi.fn();
    let call = 0;
    (h.runOnResult as ReturnType<typeof vi.fn>).mockImplementation(async () => {
      call += 1;
      return call === 1 ? { ok: true, row: advanced } : { ok: false };
    });
    await screen.mount(() => createElement(Agenda117, {
      props: makeProps(), h: h as unknown as ReturnType<typeof useOrders117>, today: '2026-12-21', onRequestDetail,
    }));
    const rowEl = screen.container.querySelector('[data-testid="ag-order"]') as unknown as HTMLElement;
    await act(async () => {
      mocks.spec!.der!(rowEl)!.run(rowEl);
      await Promise.resolve();
      await Promise.resolve();
    });
    await screen.redraw();
    const undo = screen.container.querySelector('[data-testid="ag-action-undo"]');
    expect(undo).toBeTruthy();
    await click(undo!);
    expect(h.runOnResult).toHaveBeenCalledTimes(2);
    expect(h.runOnResult).toHaveBeenLastCalledWith('o1', expect.objectContaining({
      kind: 'correct',
      reason: 'Se deshizo el avance por gesto',
      receipt: expect.objectContaining({ orderId: 'o1', from: 'confirmado', to: 'en_produccion' }),
    }));
    expect(screen.container.querySelector('[data-testid="ag-action-notice"]')?.textContent).toContain('No se deshizo el avance');
    expect(h.rows[0]?.order.state).toBe('confirmado');
  });
});
