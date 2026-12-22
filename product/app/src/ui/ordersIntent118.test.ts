import { act, createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { OrderRecord } from '../order/repository';
import type { OrderDetailIntent118 } from '../order/orderIntent118';
import { AppLocked117 } from './appLock117';
import { fakeScreen } from './mountedDom';

const mocks = vi.hoisted(() => ({
  readAgenda: vi.fn(),
  agenda: null as Record<string, any> | null,
  detail: null as Record<string, any> | null,
  detailMounts: [] as Array<{ orderId: string; intent: OrderDetailIntent118 | null }>,
}));

vi.mock('../order/agenda117', async (original) => ({
  ...await original<object>(),
  readAgenda117: mocks.readAgenda,
}));
vi.mock('./Agenda117.web', () => ({
  Agenda117: (props: Record<string, any>) => { mocks.agenda = props; return null; },
}));
vi.mock('./OrderDetail117.web', () => ({
  OrderDetail117: (props: Record<string, any>) => {
    mocks.detail = props;
    mocks.detailMounts.push({ orderId: props.item.order.id, intent: props.detailIntent ?? null });
    return null;
  },
}));

import { Orders117 } from './Orders117.web';

const screen = fakeScreen(() => {});
const now = '2026-12-21T18:00:00.000Z';

function row(id: string): AgendaItem117 {
  const order: OrderRecord = {
    id, quoteId: `q-${id}`, clientId: null, modelId: null, origin: 'propio', description: 'Ramo ficticio',
    folio: id === 'o1' ? 'D1-0001' : 'D1-0002', folioReview: false, itemsCents: 1000, shippingCents: 0,
    totalCents: 1000, state: 'confirmado', stateHistory: [], modality: 'recoleccion', deliveryDate: '2026-12-21',
    shiftId: null, deliveryTime: '12:00', createdAt: '2026-12-18T18:00:00Z', createdBy: 'u1', pending: false,
    practice: false, lines: [], fields: {},
  };
  return {
    order, meta: { buyer: `Clienta ${id}` } as AgendaItem117['meta'], payments: [], paid: 0, balance: 1000,
    turn: '12:00', stage: 'Confirmado', photoKey: null, blocked: false,
  };
}

function makeProps(patch: Partial<OrdersProps117> = {}): OrdersProps117 {
  return {
    port: { deps: { author: 'u1', now: () => now, store: {}, engine: {} }, current: () => true },
    ctx: { data: { workshop: 'taller-ficticio', sessionKey: 's1' } },
    photos: {}, current: () => true, mutate: vi.fn(async () => null), home: vi.fn(),
    recorder: 'Ana Ficticia', receivers: ['Ana Ficticia'], ...patch,
  } as unknown as OrdersProps117;
}

const settle = async (): Promise<void> => {
  for (let round = 0; round < 12; round += 1) await act(async () => { await Promise.resolve(); });
  await screen.redraw();
  for (let round = 0; round < 6; round += 1) await act(async () => { await Promise.resolve(); });
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.agenda = null;
  mocks.detail = null;
  mocks.detailMounts = [];
});

describe('Orders117 · intents declarativos de detalle (#657 Major 2)', () => {
  it('otra fila abierta antes de responder nunca recibe el intent de la fila destino', async () => {
    let release: ((rows: AgendaItem117[]) => void) | null = null;
    mocks.readAgenda.mockImplementation(async () => {
      if (releasePending) {
        releasePending = false;
        return await new Promise<AgendaItem117[]>((resolve) => { release = resolve; });
      }
      return [row('o1'), row('o2')];
    });
    let releasePending = false;
    await screen.mount(() => createElement(Orders117, makeProps({ initialId: 'o1' })));
    await settle();
    expect(mocks.detail?.item.order.id).toBe('o1');

    releasePending = true;
    await act(async () => {
      mocks.agenda!.onRequestDetail('o2', 'pay');
    });
    await settle();
    // Mientras la fila o2 carga, el detalle anterior no recibe su intent.
    expect(mocks.detailMounts.every((mount) => mount.intent === null || mount.intent.orderId === mount.orderId)).toBe(true);
    expect(mocks.detailMounts.some((mount) => mount.orderId === 'o1' && mount.intent !== null)).toBe(false);
    expect(mocks.detail?.item.order.id).not.toBe('o2');

    await act(async () => { release?.([row('o1'), row('o2')]); });
    await settle();
    expect(mocks.detail?.item.order.id).toBe('o2');
    expect(mocks.detail?.detailIntent).toMatchObject({ orderId: 'o2', kind: 'pay' });
    expect(mocks.detailMounts.every((mount) => mount.intent === null || mount.intent.orderId === mount.orderId)).toBe(true);
  });

  it('bloqueo de app cancela el intent pendiente y no lo entrega al cargar', async () => {
    let release: ((rows: AgendaItem117[]) => void) | null = null;
    let hold = false;
    mocks.readAgenda.mockImplementation(async () => {
      if (hold) {
        hold = false;
        return await new Promise<AgendaItem117[]>((resolve) => { release = resolve; });
      }
      return [row('o1'), row('o2')];
    });
    const props = makeProps();
    let locked = false;
    await screen.mount(() => createElement(AppLocked117.Provider, { value: locked },
      createElement(Orders117, props)));
    await settle();
    expect(mocks.agenda).not.toBeNull();

    hold = true;
    await act(async () => { mocks.agenda!.onRequestDetail('o2', 'pay'); });
    await settle();
    locked = true;
    await screen.redraw();
    await act(async () => {
      if (release !== null) release([row('o1'), row('o2')]);
    });
    await settle();
    expect(mocks.detail?.detailIntent ?? null).toBeNull();
    expect(mocks.detailMounts.every((mount) => mount.intent === null)).toBe(true);
  });

  it('cambio de cuenta/taller cancela el intent y abrir otra fila también lo descarta', async () => {
    mocks.readAgenda.mockResolvedValue([row('o1'), row('o2')]);
    let activeProps = makeProps();
    await screen.mount(() => createElement(Orders117, activeProps));
    await settle();
    await act(async () => { mocks.agenda!.onRequestDetail('o1', 'receipt'); });
    await settle();
    expect(mocks.detail?.detailIntent).toMatchObject({ orderId: 'o1', kind: 'receipt' });
    await act(async () => { mocks.detail?.onDetailIntentConsumed(mocks.detail.detailIntent.token); });
    await settle();
    expect(mocks.detail?.detailIntent ?? null).toBeNull();

    await act(async () => { mocks.agenda!.onRequestDetail('o1', 'pay'); });
    await settle();
    expect(mocks.detail?.detailIntent).toMatchObject({ orderId: 'o1', kind: 'pay' });
    await act(async () => { mocks.agenda!.onOpenOrder('o1'); });
    await settle();
    expect(mocks.detail?.detailIntent ?? null).toBeNull();

    await act(async () => { mocks.agenda!.onRequestDetail('o2', 'pay'); });
    await settle();
    activeProps = makeProps({
      port: { deps: { author: 'u2', now: () => now, store: {}, engine: {} }, current: () => true } as unknown as OrdersProps117['port'],
      ctx: { data: { workshop: 'taller-ficticio', sessionKey: 's2' } },
    } as unknown as Partial<OrdersProps117>);
    await screen.redraw();
    await settle();
    expect(mocks.detail?.detailIntent ?? null).toBeNull();
    expect(mocks.detailMounts.every((mount) => mount.intent === null || mount.intent.orderId === mount.orderId)).toBe(true);
  });
});
