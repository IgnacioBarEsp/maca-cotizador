import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { OrderRecord } from '../order/repository';
import { OrderDetail117 } from './OrderDetail117.web';

const now = '2026-01-31T12:00:00.000Z';

function item(): AgendaItem117 {
  const order: OrderRecord = {
    id: 'o1', quoteId: 'q1', clientId: 'c1', modelId: null, origin: 'propio',
    description: 'Ramo ficticio', folio: 'D1-0001', folioReview: false, itemsCents: 1000,
    shippingCents: 0, totalCents: 1000, state: 'confirmado' as OrderRecord['state'],
    stateHistory: [] as unknown as OrderRecord['stateHistory'], modality: 'recoleccion' as unknown as OrderRecord['modality'],
    deliveryDate: '2026-02-01', shiftId: null, deliveryTime: '12:00', createdAt: now,
    createdBy: 'uid-ficticio', pending: false, practice: false, lines: [] as unknown as OrderRecord['lines'],
    fields: { receiverName: null, receiverRelation: null } as unknown as OrderRecord['fields'],
  };
  return {
    order, meta: { buyer: 'Clienta Ficticia' } as AgendaItem117['meta'], payments: [], paid: 0, balance: 1000,
    turn: '12:00', stage: 'Confirmado', photoKey: null, blocked: false,
  };
}

function markup(canOrders: boolean, spy = item()): string {
  const props = {
    port: { deps: { author: 'uid-ficticio' }, current: () => true },
    ctx: {},
    photos: {},
    current: () => true,
    mutate: async () => null,
    canWrite: (permission: string | null) => permission !== 'pedidos' || canOrders,
    home: () => {},
  } as unknown as OrdersProps117;
  const h = {
    rows: [spy], selected: spy, open() {}, back() {}, refresh() {}, busy: false, error: '', notice: '',
    run: async () => false,
  } as unknown as ReturnType<typeof import('./useOrders117').useOrders117>;
  return renderToStaticMarkup(createElement(OrderDetail117, { props, h, item: spy }));
}

function giftItem(): AgendaItem117 {
  const base = item();
  return {
    ...base,
    order: {
      ...base.order, id: 'cf-c1-1-r1', description: 'Arreglo sorpresa · Club Florece',
      itemsCents: 0, shippingCents: 0, totalCents: 0, modality: 'recoleccion',
      fields: { gift: true, receiverName: null, receiverRelation: null } as unknown as OrderRecord['fields'],
    },
  };
}

describe('OrderDetail117: botones según permisos', () => {
  it('sin «pedidos» no muestra cobrar, entregar, cancelar ni corregir', () => {
    const html = markup(false);
    expect(html).not.toContain('Anotar pago');
    expect(html).not.toContain('Liquidar');
    expect(html).not.toContain('Cancelar pedido');
    expect(html).not.toContain('Corregir estado');
    expect(html).not.toContain('Empezar a preparar');
    expect(html).not.toContain('Confirmar entrega');
  });

  it('con «pedidos» sí muestra las acciones de cobro y entrega', () => {
    const html = markup(true);
    expect(html).toContain('Anotar pago');
    expect(html).toContain('Cancelar pedido');
    expect(html).toContain('Empezar a preparar');
  });

  it('un regalo del Club muestra modalidad y envío en solo lectura (m-b)', () => {
    const html = markup(true, giftItem());
    expect(html).toContain('data-testid="gift-delivery-readonly"');
    expect(html).toContain('Modalidad: <b>Recoge en tienda</b>');
    expect(html).toContain('Envío: <b>$0</b>');
    expect(html).not.toContain('<select');
  });
});
