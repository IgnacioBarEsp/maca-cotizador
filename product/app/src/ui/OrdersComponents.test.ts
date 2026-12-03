import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { Payment } from '../order/payments';
import type { OrderRecord } from '../order/repository';
import type { SessionApi } from '../shell/useSession';
import { OrderReceiptScreen } from './OrderReceiptScreen';
import { QuoteShareScreen } from './QuoteShareScreen';
import type { QuoteRecord } from '../quote/repository';
import { OrderOutcome } from './OrderOutcome';
import { OrderPayments } from './OrderPayments';
import { OrderDetail } from './OrderDetail';
import { buildCleanDeliveryInput, isValidCalendarDate, OrderDepositFields, OrderWizard } from './OrderWizard';
import { AgendaResults } from './OrdersScreen';

vi.mock('react-native', () => ({
  StyleSheet: { create: (styles: object) => styles },
  Platform: { OS: 'web' },
  Image: () => null,
  Text: ({ children }: { children: ReactNode }) => createElement('span', null, children),
  View: ({ children }: { children: ReactNode }) => createElement('div', null, children),
}));
vi.mock('./useImage', () => ({ useImage: () => null, useImageSource: () => ({ uri: null, pending: false }) }));
vi.mock('./art', () => ({ Icon: () => null, bouquetFor: () => ({ kind: 'mix', seed: 1 }) }));
vi.mock('./OrderKit', () => ({
  webWriteStyle: {},
  GoldDrawing: () => null, GoldRibbon: () => null, OrderDisclosure: () => null, OrderEmpty: () => null,
  PaperSegments: () => null, PaperRow: () => null, PaymentRing: () => null,
  EditorialFolio: ({ value }: { value: string }) => createElement('strong', null, value),
  OrderWrite: ({ label, placeholder, value, emphasis }: { label: string; placeholder?: string; value: string; emphasis?: string }) =>
    createElement('input', { 'aria-label': label, placeholder, defaultValue: value, 'data-emphasis': emphasis }),
}));
vi.mock('./kit', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  return {
    AmountPanel: ({ label, amount, children, stacked }: { label: string; amount: string; children?: ReactNode; stacked?: boolean }) =>
      createElement('section', { 'data-stacked': stacked }, createElement('h2', null, label), createElement('p', null, amount), children),
    Body: block, Card: block, Eyebrow: block, Heading: block, Title: block, Notice: block, Row: block, Tag: block,
    BackBar: () => null, SearchBox: () => null, Tap: block, Toggle: () => null, useBack: () => {},
    Screen: ({ children, footer }: { children?: ReactNode; footer?: ReactNode }) => createElement('div', null, children, footer),
    Photo: ({ uri, fallback }: { uri: string | null; fallback?: { kind: string } }) =>
      createElement('img', { 'data-uri': uri ?? '', 'data-fallback': fallback?.kind ?? '' }),
    RecipeRow: block, styles: { recipeCard: {} },
    Button: ({ label, disabled, accessibilityLabel, variant }: { label: string; disabled?: boolean; accessibilityLabel?: string; variant?: string }) =>
      createElement('button', { disabled, 'aria-label': accessibilityLabel, 'data-variant': variant }, label),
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

  it.each([[400, 'Saldo', false], [1000, 'Liquidado', true], [1200, 'Pagado de más', true]] as const)
    ('muestra el saldo de un pedido con %s centavos y controla Liquidar restante', (amount, label, disabled) => {
      const detailApi = { ...api, orderData: { ...api.orderData!, payments: [payment(amount)] } };
      const detail = renderToStaticMarkup(createElement(OrderDetail, { api: detailApi, order, onBack() {}, onAgenda() {}, recovered: false }));
      expect(detail).toContain('>' + label + '<');
      expect(detail).not.toContain('data-stacked');
      const markup = renderToStaticMarkup(createElement(OrderPayments, { api, order, payments: [payment(amount)], advance: false,
        onBack() {}, onPaymentSaved() {}, onSavingChange() {} }));
      expect(markup).toContain(`<button${disabled ? ' disabled=""' : ''} data-variant="quiet">Liquidar restante</button>`);
      expect(markup).toMatch(/aria-label="Importe del pago"[^>]*placeholder="0\.00"[^>]*data-emphasis="amount"[^>]*value=""/);
    });

  it('conserva título, importes y respaldo visual si el ramo del catálogo fue renombrado o retirado', () => {
    const missingModelOrder: OrderRecord = { ...order, modelId: 'modelo-retirado', description: 'Ramo guardado antes de editar catálogo' };
    const detailApi = { ...api, catalog: { models: [{ id: 'otro-modelo', name: 'Ramo actual distinto', photoKey: 'foto-nueva' }] } } as unknown as SessionApi;
    const detail = renderToStaticMarkup(createElement(OrderDetail, { api: detailApi, order: missingModelOrder, onBack() {}, onAgenda() {}, recovered: false }));
    expect(detail).toContain('Ramo guardado antes de editar catálogo');
    expect(detail).not.toContain('Ramo actual distinto');
    expect(detail).toContain('$6.00');
    expect(detail).toContain('$10.00');
    expect(detail).toMatch(/data-uri=""[^>]*data-fallback="mix"/);
  });

  it('usa botón de peligro en Confirmar cancelación', () => {
    const markup = renderToStaticMarkup(createElement(OrderOutcome, { api, order, mode: 'cancel', busy: false, run() {}, onBack() {} }));
    expect(markup).toContain('data-variant="danger">Confirmar cancelación</button>');
  });

  it('muestra tres movimientos recientes y permite abrir el historial completo', () => {
    const payments = Array.from({ length: 4 }, (_, index) => ({ ...payment((index + 1) * 100), id: String(index),
      createdAt: new Date(now.getTime() + (index + 1) * 60000).toISOString() }));
    const detailApi = { ...api, orderData: { ...api.orderData!, payments } };
    const detail = renderToStaticMarkup(createElement(OrderDetail, { api: detailApi, order, onBack() {}, onAgenda() {}, recovered: false }));
    expect(detail.match(/Pago · /g)).toHaveLength(3);
    expect(detail).toContain('Ver los 5 movimientos');
    expect(detail).not.toContain('Pedido guardado');
  });

  it('muestra la conversión y la venta en tienda en una sola pantalla sin pasos ni segmentos', () => {
    const quote = { id: 'cotizacion-ficticia', status: 'aceptada', clientId: 'cliente-ficticia', modelId: null,
      title: 'Rosas rojas', finalPriceCents: 1000, lines: [] };
    const wizardApi = {
      ...api,
      quoteData: { ...api.quoteData!, quotes: [quote], clients: [{ id: 'cliente-ficticia', name: 'Mariana' }] },
    } as unknown as SessionApi;
    const fromQuote = renderToStaticMarkup(createElement(OrderWizard, {
      api: wizardApi, source: { kind: 'quote', id: quote.id }, orderId: 'nuevo-pedido', onBack() {}, onSaved() {},
    }));
    expect(fromQuote).toContain('Apartar Rosas rojas · Mariana');
    expect(fromQuote).toContain('>Confirmar pedido</button>');
    expect(fromQuote).not.toMatch(/Continuar al|Guardar pedido|Convertir en pedido|¿Cuándo lo entregas/);
    expect(fromQuote).not.toContain('data-stacked');

    const counter = renderToStaticMarkup(createElement(OrderWizard, {
      api: wizardApi,
      source: { kind: 'counter', id: 'venta-ficticia', draft: { title: 'Ramo de mostrador', modelId: null, clientId: null, finalPriceCents: 1000 } as never },
      orderId: 'nueva-venta', onBack() {}, onSaved() {},
    }));
    expect(counter).toContain('Venta: Ramo de mostrador');
    expect(counter).toContain('>Guardar venta</button>');
    expect(counter).not.toContain('Escribir dirección');
  });

  it('pone el anticipo sugerido fuera del importe recibido vacío y sin texto de ayuda', () => {
    const markup = renderToStaticMarkup(createElement(OrderDepositFields, {
      deposit: '', onDeposit() {}, total: 1000, advance: 500, method: 'efectivo', onMethod() {},
    }));
    expect(markup).toMatch(/aria-label="Importe recibido"[^>]*placeholder="0\.00"[^>]*data-emphasis="amount"[^>]*value=""/);
    expect(markup).toContain('de $10.00');
    expect(markup).not.toContain('Escribe lo que recibiste.');
    expect(markup).toContain('<button data-variant="quiet">Usar anticipo de $5.00</button>');
  });

  it('valida fechas reales de calendario y sanea campos ocultos al preparar la conversión', () => {
    expect(isValidCalendarDate('2026-11-30')).toBe(true);
    expect(isValidCalendarDate('2026-02-31')).toBe(false);
    expect(isValidCalendarDate('2026-13-01')).toBe(false);

    const cleaned = buildCleanDeliveryInput({
      input: {
        modality: 'recoleccion', deliveryDate: '2026-11-30', shippingCents: 3500, shiftId: 't1',
        zoneId: 'z1', address: 'Domicilio descartado', addressRefs: 'Ref', recipientName: 'Lía',
        recipientPhone: '5550000000', cardMessage: 'Tarjeta apagada', pickupByOther: true, advanceReason: 'Motivo',
      },
      hasCard: false,
      shippingAmount: 3500,
      withoutAdvance: true,
      paid: 15000,
      method: 'transferencia',
      effectiveDate: '2026-11-30',
    });
    expect(cleaned).toMatchObject({
      modality: 'recoleccion',
      shippingCents: 0,
      shiftId: undefined,
      zoneId: undefined,
      address: undefined,
      addressRefs: undefined,
      recipientPhone: undefined,
      cardMessage: undefined,
      pickupByOther: true,
      advanceReason: 'Motivo',
      payment: undefined,
    });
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
});
