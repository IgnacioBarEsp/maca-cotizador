import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { Payment } from '../order/payments';
import type { OrderRecord } from '../order/repository';
import type { SessionApi } from '../shell/useSession';
import { OrderReceiptScreen } from './OrderReceiptScreen';
import { QuoteShareScreen } from './QuoteShareScreen';
import type { QuoteRecord } from '../quote/repository';
import { OrderPayments, PaymentReview } from './OrderPayments';
import { OrderDepositFields } from './OrderWizard';
import { AgendaResults } from './OrdersScreen';

vi.mock('react-native', () => ({
  AccessibilityInfo: { setAccessibilityFocus: vi.fn() },
  findNodeHandle: () => null,
  StyleSheet: { create: (styles: object) => styles },
  Platform: { OS: 'web' },
  Image: () => null,
  Text: ({ children }: { children: ReactNode }) => createElement('span', null, children),
  View: ({ children }: { children: ReactNode }) => createElement('div', null, children),
}));
vi.mock('./useImage', () => ({ useImage: () => null, useImageSource: () => ({ uri: null, pending: false }) }));
vi.mock('./art', () => ({ Icon: () => null }));
vi.mock('./OrderKit', () => ({
  webWriteStyle: {},
  GoldDrawing: () => null, GoldRibbon: () => null, OrderDisclosure: () => null, OrderEmpty: () => null,
  PaperSegments: () => null,
  PaperRow: ({ label, detail, selected }: { label: string; detail?: string; selected?: boolean }) =>
    createElement('button', { role: 'radio', 'aria-checked': Boolean(selected) }, [label, detail].filter(Boolean).join(' · ')),
  PaymentRing: () => null,
  EditorialFolio: ({ value }: { value: string }) => createElement('strong', null, value),
  OrderWrite: ({ label, placeholder, value }: { label: string; placeholder?: string; value: string }) =>
    createElement('input', { 'aria-label': label, placeholder, defaultValue: value }),
}));
vi.mock('./kit', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  return {
    AmountPanel: ({ label, amount, children, stacked }: { label: string; amount: string; children?: ReactNode; stacked?: boolean }) =>
      createElement('section', { 'data-stacked': stacked }, createElement('h2', null, label), createElement('p', null, amount), children),
    Body: block, Card: block, Eyebrow: block, Heading: block, Title: block, Notice: block, Row: block, Tag: block,
    BackBar: () => null, SearchBox: () => null, Tap: block, Toggle: () => null, Screen: block, useBack: () => {},
    Button: ({ label, disabled, accessibilityLabel }: { label: string; disabled?: boolean; accessibilityLabel?: string }) =>
      createElement('button', { disabled, 'aria-label': accessibilityLabel }, label),
  };
});

const now = new Date('2026-11-29T19:00:00Z');
const order: OrderRecord = {
  id: 'orden-ficticia', quoteId: 'cotizacion-ficticia', folio: 'D4-0142-B', folioReview: true, state: 'confirmado', origin: 'propio',
  modelId: null, clientId: null, description: 'Ramo ficticio de envío', lines: [], stateHistory: [], itemsCents: 800, shippingCents: 200,
  totalCents: 1000, modality: 'envio', deliveryDate: '2026-11-29', deliveryTime: '13:00', shiftId: 't1', pending: false, practice: false,
  createdAt: now.toISOString(), createdBy: 'cuenta-ficticia', fields: { address: 'CALLE_CENTINELA 13, Col. Ficticia, Zamora' },
};
const payment = (amountCents: number): Payment => ({
  id: 'abono-ficticio', orderId: order.id, amountCents, method: 'efectivo', effectiveDate: '2026-11-29', createdAt: now.toISOString(),
  createdBy: 'cuenta-ficticia', note: null, reverses: null,
});
const api = {
  ordersEnabled: true, conflicts: [], quoteData: { depositPercent: 50, clients: [] },
  orderData: { orders: [order, { ...order, id: 'otro-ficticio', folio: 'D4-0199', description: 'Otro ramo ficticio', modality: 'recoleccion' }],
    zones: [], shifts: [{ id: 't1', label: 'Turno 1', start: '12:30', end: '14:30', weekdays: [0] }], payments: [payment(400)] },
} as unknown as SessionApi;

describe('Pedidos en el árbol renderizado', () => {
  it.each(['D4-0142', 'd4-0142-b'])('filtra los pedidos por %s y muestra zona y saldo sin domicilio completo', (query) => {
    const markup = renderToStaticMarkup(createElement(AgendaResults, { api, tab: 'hoy', query, now, onOpen() {} }));
    expect(markup).toContain('aria-label="Ver pedido D4-0142-B"');
    expect(markup).toContain('Envío · Col. Ficticia');
    expect(markup).toContain('Turno 1');
    expect(markup).toContain('Saldo por cobrar');
    expect(markup).toContain('$6.00');
    expect(markup).not.toMatch(/CALLE_CENTINELA|D4-0199/);
  });

  it('muestra la modalidad de recolección en su tarjeta', () => {
    const markup = renderToStaticMarkup(createElement(AgendaResults, { api, tab: 'hoy', query: 'D4-0199', now, onOpen() {} }));
    expect(markup).toContain('Recoge en tienda');
  });

  it.each([[400, 'Saldo por cobrar', false], [1000, 'Liquidado', true], [1200, 'Pagado de más', true]] as const)
    ('muestra %s centavos sin separar la etiqueta y controla Liquidar restante', (amount, label, disabled) => {
      const markup = renderToStaticMarkup(createElement(OrderPayments, { api, order, payments: [payment(amount)], onBack() {} }));
      expect(markup).toContain(`<section data-stacked="true"><h2>${label}</h2>`);
      expect(markup).toContain(`<button${disabled ? ' disabled=""' : ''}>Liquidar restante</button>`);
      expect(markup).toMatch(/aria-label="Importe del pago"[^>]*placeholder="0\.00"[^>]*value=""/);
    });

  it('muestra una pista neutral y pone el anticipo sugerido fuera del importe recibido vacío', () => {
    const markup = renderToStaticMarkup(createElement(OrderDepositFields, {
      deposit: '', onDeposit() {}, total: 1000, advance: 500, method: 'efectivo', onMethod() {},
    }));
    expect(markup).toMatch(/aria-label="Importe recibido"[^>]*placeholder="0\.00"[^>]*value=""/);
    expect(markup).toContain('Escribe lo que recibiste.');
    expect(markup).toContain('<button>Usar anticipo de $5.00</button>');
  });

  it('renderiza tarjeta y comprobante con una acción de compartir y omite datos privados de origen', () => {
    const privateFields = { address: 'DOMICILIO_CENTINELA', recipientPhone: 'TELEFONO_CENTINELA',
      addressRefs: 'REFERENCIA_CENTINELA', cardMessage: 'TARJETA_CENTINELA', notes: 'NOTAS_CENTINELA', receiverName: 'RECEPTORA_CENTINELA' };
    const quote = { id: 'cotizacion-ficticia', status: 'borrador', clientId: 'cliente-ficticio', title: 'Ramo ficticio',
      finalPriceCents: 800, shareImage: false, sharePhotoKey: null, ...privateFields } as unknown as QuoteRecord;
    const privacyApi = { ...api, quoteData: { ...api.quoteData, quotes: [quote], validDays: 3, clients: [
      { id: 'cliente-ficticio', name: 'Cliente de prueba', phone: 'TELEFONO_CENTINELA', notes: 'NOTAS_CENTINELA' },
    ] } } as unknown as SessionApi;
    const receipt = renderToStaticMarkup(createElement(OrderReceiptScreen, { api: privacyApi,
      order: { ...order, fields: privateFields }, onBack() {} }));
    const card = renderToStaticMarkup(createElement(QuoteShareScreen, { api: privacyApi, quote, backLabel: 'Cotizar',
      onBack() {}, onUpdated() {}, onVersion() {}, onConvert() {}, onOrder() {} }));
    for (const markup of [receipt, card]) {
      expect(markup.match(/>Compartir<\/button>/g)).toHaveLength(1);
      expect(markup).not.toContain('CENTINELA');
    }
    expect(receipt).toContain('D4-0142-B');
    expect(card).toContain('Ramo ficticio');
  });

  it('muestra «Pago ya anotado» con importe y fecha canónicos, y protege cuando el pedido aún no descarga (#178)', () => {
    const failedApi = {
      ...api,
      session: { dataScope: 'scope-1', linkedCode: 'D4' },
      failed: [{
        localSeq: 1,
        reason: 'id_in_use',
        op: {
          opId: 'op-pago-1', entity: 'payment', entityId: 'abono-ficticio', kind: 'append',
          deviceId: 'd2', protocolVersion: 3,
          fields: { orderId: 'otro-ficticio', amountCents: 1200, method: 'efectivo', effectiveDate: '2026-11-29', createdAt: now.toISOString(), createdBy: 'd2', reverses: null },
        },
        record: {
          id: 'abono-ficticio', entity: 'payment', revision: 1, seq: 5, lastOpId: 'op-a', updatedBy: 'd1', deleted: false,
          fields: { orderId: order.id, amountCents: 8800, method: 'transferencia', effectiveDate: '2026-11-27', createdAt: now.toISOString(), createdBy: 'd1', reverses: null },
        },
      }],
    } as unknown as SessionApi;
    const markup = renderToStaticMarkup(createElement(PaymentReview, {
      api: failedApi, orders: api.orderData!.orders, payments: api.orderData!.payments, onOpen() {},
    }));
    expect(markup).toContain('Pago ya anotado');
    expect(markup).toContain('$88.00');
    expect(markup).toContain('2026-11-27');
    expect(markup).not.toContain('$12.00');
    expect(markup).toContain('D4-0142-B · Ramo ficticio de envío');
    expect(markup).toContain('<button>Ver el pedido</button>');
    expect(markup).not.toContain('Anotar en el pedido elegido');
    expect(markup).not.toContain('Los pagos de esta lista no se sumaron');

    // Cuando el pedido original A aún no llega en el pull local, no ofrece «Ver el pedido» sino «Actualizar».
    const missingOrderMarkup = renderToStaticMarkup(createElement(PaymentReview, {
      api: failedApi, orders: api.orderData!.orders.filter((item) => item.id !== order.id), payments: api.orderData!.payments, onOpen() {},
    }));
    expect(missingOrderMarkup).toContain('Pago ya anotado');
    expect(missingOrderMarkup).not.toContain('<button>Ver el pedido</button>');
    expect(missingOrderMarkup).toContain('<button>Actualizar</button>');

    // Cuando payment_id_in_use aún no tiene el registro canónico del pago, nunca permite anotarlo en B.
    const unresolvedCollisionApi = {
      ...api,
      session: { dataScope: 'scope-1', linkedCode: 'D4' },
      failed: [{
        localSeq: 2,
        reason: 'payment_id_in_use',
        record: null,
        op: {
          opId: 'op-counter-1', entity: 'order', entityId: 'nuevo-fallido', kind: 'create',
          deviceId: 'd2', protocolVersion: 3, fields: { quoteId: 'q-1', state: 'confirmado' },
          initialPayment: { id: 'pago-remoto', fields: { amountCents: 4500, effectiveDate: '2026-11-28', orderId: 'nuevo-fallido' } },
        },
      }],
    } as unknown as SessionApi;
    const unresolvedMarkup = renderToStaticMarkup(createElement(PaymentReview, {
      api: unresolvedCollisionApi, orders: api.orderData!.orders, payments: [], onOpen() {},
    }));
    expect(unresolvedMarkup).toContain('Pago ya anotado');
    expect(unresolvedMarkup).toContain('<button>Actualizar</button>');
    expect(unresolvedMarkup).not.toContain('$45.00');
    expect(unresolvedMarkup).not.toContain('2026-11-28');
    expect(unresolvedMarkup).not.toContain('Revisar pago');
    expect(unresolvedMarkup).not.toContain('Anotar en el pedido elegido');
  });
});
