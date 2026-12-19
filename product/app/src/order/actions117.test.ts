import { beforeEach, describe, expect, it, vi } from 'vitest';

const readAgenda = vi.hoisted(() => vi.fn());
vi.mock('./agenda117', () => ({ readAgenda117: readAgenda }));

import { applyOrder117, KEPT_REDEMPTION_NOTICE117, preservedRedemptionNotice } from './actions117';
import type { AgendaItem117, OrderAction117, OrdersProps117 } from './orderTypes117';
import type { OrderRecord } from './repository';

const now = '2026-01-31T12:00:00.000Z';

function order(state: string): OrderRecord {
  return {
    id: 'o1', quoteId: 'q1', clientId: 'c1', modelId: null, origin: 'propio',
    description: 'Ramo ficticio', folio: 'D1-0001', folioReview: false, itemsCents: 1000,
    shippingCents: 0, totalCents: 1000, state: state as OrderRecord['state'],
    stateHistory: [] as unknown as OrderRecord['stateHistory'], modality: 'recoleccion' as unknown as OrderRecord['modality'],
    deliveryDate: '2026-02-01', shiftId: null, deliveryTime: '12:00', createdAt: now,
    createdBy: 'uid-ficticio', pending: false, practice: false, lines: [] as unknown as OrderRecord['lines'],
    fields: {} as unknown as OrderRecord['fields'],
  };
}

function item(paid: number, balance: number): AgendaItem117 {
  const payments = paid > 0 ? [{
    id: 'p1', orderId: 'o1', amountCents: paid, method: 'efectivo' as const,
    effectiveDate: '2026-01-31', createdAt: now, createdBy: 'uid-ficticio',
    note: null, reverses: null,
  }] : [];
  return {
    order: order('confirmado'), meta: {} as AgendaItem117['meta'], payments, paid, balance,
    turn: '1', stage: 'Confirmado', photoKey: null, blocked: false,
  };
}

describe('preservedRedemptionNotice (m-a)', () => {
  const redemption = (id: string, card: number, giftOrderId: string, undoneAt: string | null = null) => ({
    entity: 'redemption', id, deleted: false, fields: { clientId: 'c1', cardNumber: card, giftOrderId, undoneAt },
  });

  it('avisa cuando el canje se conserva porque ya hay una tarjeta nueva', () => {
    const records = [redemption('cf-c1-1', 1, 'cf-c1-1-r1'), redemption('cf-c1-2', 2, 'cf-c1-2-r1')];
    expect(preservedRedemptionNotice(records, 'cf-c1-1-r1')).toBe(KEPT_REDEMPTION_NOTICE117);
    expect(KEPT_REDEMPTION_NOTICE117).toBe('El canje se conserva porque ya hay una tarjeta nueva.');
  });

  it('no avisa si la tarjeta cancelada era la última o si su canje ya se deshizo', () => {
    expect(preservedRedemptionNotice([redemption('cf-c1-1', 1, 'cf-c1-1-r1')], 'cf-c1-1-r1')).toBeNull();
    const records = [redemption('cf-c1-1', 1, 'cf-c1-1-r1', now), redemption('cf-c1-2', 2, 'cf-c1-2-r1')];
    expect(preservedRedemptionNotice(records, 'cf-c1-1-r1')).toBeNull();
    expect(preservedRedemptionNotice(records, 'otro-pedido')).toBeNull();
  });
});

describe('applyOrder117 después de encolar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('al refrescar la vista a mitad del pago devuelve el pedido guardado y no informa fallo', async () => {
    const shown = item(0, 1000);
    const updated = item(1000, 0);
    let current = true;
    let queued = false;
    const deps = {
      store: {},
      engine: {
        appendPayment: vi.fn(async () => {
          queued = true;
          current = false;
          return { opId: 'op-1' };
        }),
      },
      author: 'uid-ficticio',
      now: () => now,
      newId: () => 'p1',
    };
    readAgenda.mockImplementation(async (props: OrdersProps117) => {
      if (!props.current()) return [];
      return [queued ? updated : shown];
    });
    const props = {
      port: { deps, current: () => true },
      ctx: { data: { workshop: 'taller-ficticio', sessionKey: 'scope-1' } },
      photos: {},
      current: () => current,
      mutate: async <T,>(work: (deps: unknown, live?: () => boolean) => Promise<T>) => work(deps, () => true),
      home: () => {},
      recorder: 'Ana Ficticia',
    } as unknown as OrdersProps117;
    const action: OrderAction117 = {
      kind: 'pay', cents: 1000, method: 'efectivo', at: now, receiver: 'Ana Ficticia',
    };

    const result = await applyOrder117(props, shown, action);

    expect(result.balance).toBe(0);
    expect(result.paid).toBe(1000);
    expect(result.payments).toHaveLength(1);
    expect(deps.engine.appendPayment).toHaveBeenCalledTimes(1);
  });

  it('si la relectura posterior falla devuelve la fila optimista marcada para recargar y no la anterior', async () => {
    const shown = item(0, 1000);
    let reads = 0;
    const deps = {
      store: {},
      engine: { appendPayment: vi.fn(async () => ({ opId: 'op-1' })) },
      author: 'uid-ficticio',
      now: () => now,
      newId: vi.fn(() => 'pago-nuevo'),
    };
    readAgenda.mockImplementation(async () => {
      reads += 1;
      if (reads >= 2) throw new Error('lectura fallida');
      return [shown];
    });
    const props = {
      port: { deps, current: () => true },
      ctx: { data: { workshop: 'taller-ficticio', sessionKey: 'scope-1' } },
      photos: {},
      current: () => true,
      mutate: async <T,>(work: (deps: unknown, live?: () => boolean) => Promise<T>) => work(deps, () => true),
      home: () => {},
      recorder: 'Ana Ficticia',
    } as unknown as OrdersProps117;
    const action: OrderAction117 = {
      kind: 'pay', cents: 1000, method: 'efectivo', at: now, receiver: 'Ana Ficticia',
    };

    const result = await applyOrder117(props, shown, action);

    expect(result).not.toBe(shown);
    expect(result.reloading).toBe(true);
    expect(result.paid).toBe(1000);
    expect(result.balance).toBe(0);
    expect(result.payments).toHaveLength(1);
    expect(result.payments[0]?.id).toBe('pago-nuevo');
  });
});
