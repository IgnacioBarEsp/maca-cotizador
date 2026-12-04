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
import { OrderPayments, PaymentReview } from './OrderPayments';
import { OrderDetail } from './OrderDetail';
import { OrderDepositFields } from './OrderWizard';
import { AgendaResults, OrdersScreen } from './OrdersScreen';
import { QuoteHistoryScreen } from './QuoteLists';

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
vi.mock('./art', () => ({ Icon: () => null, bouquetFor: () => ({ kind: 'mix', seed: 1 }) }));
vi.mock('expo-crypto', () => ({}));
vi.mock('./CatalogScreen', () => ({ RamoCard: () => null }));
vi.mock('./OrderKit', () => ({
  webWriteStyle: {},
  GoldDrawing: () => null, GoldRibbon: () => null, OrderDisclosure: () => null, OrderEmpty: () => null,
  PaperSegments: () => null,
  PaperRow: ({ label, detail, selected }: { label: string; detail?: string; selected?: boolean }) =>
    createElement('button', { role: 'radio', 'aria-checked': Boolean(selected) }, [label, detail].filter(Boolean).join(' · ')),
  PaymentRing: () => null,
  TitleFilter: ({ label }: { label: string }) => createElement('h1', null, label),
  EditorialFolio: ({ value }: { value: string }) => createElement('strong', null, value),
  OrderWrite: ({ label, placeholder, value, emphasis }: { label: string; placeholder?: string; value: string; emphasis?: string }) =>
    createElement('input', { 'aria-label': label, placeholder, defaultValue: value, 'data-emphasis': emphasis }),
}));
vi.mock('./kit', () => {
  const block = ({ children }: { children?: ReactNode }) => createElement('div', null, children);
  return {
    AmountPanel: ({ label, amount, children, stacked }: { label: string; amount: string; children?: ReactNode; stacked?: boolean }) =>
      createElement('section', { 'data-stacked': stacked }, createElement('h2', null, label), createElement('p', null, amount), children),
    Body: block, Card: block, Eyebrow: block, Heading: block, Title: block,
    Notice: ({ tone, children }: { tone?: string; children?: ReactNode }) => createElement('aside', { 'data-tone': tone }, children),
    Row: block, Tag: block,
    BackBar: () => null, SearchBox: () => null, Toggle: () => null,
    Tap: ({ children, accessibilityLabel }: { children?: ReactNode; accessibilityLabel?: string }) =>
      createElement('div', { 'aria-label': accessibilityLabel }, children),
    Screen: ({ children, footer }: { children?: ReactNode; footer?: ReactNode }) => createElement('div', null, children, footer),
    useBack: () => {},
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
  ordersEnabled: true, failed: [], conflicts: [], quoteData: { depositPercent: 50, clients: [] },
  orderData: { orders: [order, { ...order, id: 'otro-ficticio', folio: 'D4-0199', description: 'Otro ramo ficticio', modality: 'recoleccion' }],
    zones: [], shifts: [{ id: 't1', label: 'Turno 1', start: '12:30', end: '14:30', weekdays: [0] }], payments: [payment(400)] },
} as unknown as SessionApi;

describe('Pedidos en el árbol renderizado', () => {
  it.each(['D4-0142', 'd4-0142-b'])('filtra los pedidos por %s y muestra zona y saldo en tinta sin domicilio completo', (query) => {
    const markup = renderToStaticMarkup(createElement(AgendaResults, { api, tab: 'hoy', query, now, onOpen() {} }));
    expect(markup).toContain('aria-label="Ver pedido D4-0142-B, Ramo ficticio de envío');
    expect(markup).toContain('Envío · Col. Ficticia');
    expect(markup).toContain('13:00');
    expect(markup).toContain('$6.00');
    expect(markup).not.toMatch(/CALLE_CENTINELA|D4-0199/);
  });

  it('trunca calle o número si una colonia no tiene coma separadora y evita confundir turno con hora acordada', () => {
    const uncommaOrder: OrderRecord = {
      ...order, id: 'sin-coma', folio: 'D4-0300', deliveryTime: null,
      fields: { address: 'Col. Ficticia Calle Oculta 99' },
    };
    const testApi = { ...api, orderData: { ...api.orderData!, orders: [uncommaOrder] } } as unknown as SessionApi;
    const markup = renderToStaticMarkup(createElement(AgendaResults, { api: testApi, tab: 'hoy', query: '', now, onOpen() {} }));
    expect(markup).toContain('Envío · Col. Ficticia');
    expect(markup).toContain('Sin hora');
    expect(markup).toContain('Turno 1');
    expect(markup).not.toMatch(/Calle Oculta|12:30/);
  });

  it('muestra la modalidad de recolección en su fila', () => {
    const markup = renderToStaticMarkup(createElement(AgendaResults, { api, tab: 'hoy', query: 'D4-0199', now, onOpen() {} }));
    expect(markup).toContain('Recoge en tienda');
  });

  it('muestra Próximos días y etiqueta el día real cuando una búsqueda global coincide fuera de Hoy o en cancelados', () => {
    const futureOrder: OrderRecord = { ...order, id: 'futuro', folio: 'D4-0250', deliveryDate: '2026-12-03', description: 'Ramo de diciembre', modality: 'recoleccion' };
    const cancelledOtherDay: OrderRecord = { ...order, id: 'canc-otro', folio: 'D4-0251', state: 'cancelado', deliveryDate: '2026-12-02', description: 'Ramo cancelado de otro día' };
    const futureApi = { ...api, orderData: { ...api.orderData!, orders: [order, futureOrder, cancelledOtherDay] } } as unknown as SessionApi;
    const upcoming = renderToStaticMarkup(createElement(AgendaResults, { api: futureApi, tab: 'proximos', query: '', now, onOpen() {} }));
    expect(upcoming).toContain('Ramo de diciembre');
    expect(upcoming).not.toContain('Ramo ficticio de envío');

    const globalHit = renderToStaticMarkup(createElement(AgendaResults, { api: futureApi, tab: 'hoy', query: 'diciembre', now, onOpen() {} }));
    expect(globalHit).toContain('Ramo de diciembre');
    expect(globalHit).toContain('jue');

    const cancelHit = renderToStaticMarkup(createElement(AgendaResults, { api: futureApi, tab: 'hoy', query: 'D4-0251', now, onOpen() {} }));
    expect(cancelHit).toContain('Ramo cancelado de otro día');
    expect(cancelHit).toContain('Cancelado');
    expect(cancelHit).toContain('mié');
  });

  it('muestra el título como filtro en Pedidos e historial sin segmentos ni Otros estados', () => {
    const agendaScreen = renderToStaticMarkup(createElement(OrdersScreen, { api, onSale() {}, onOpen() {}, onRecover() {} }));
    expect(agendaScreen).toContain('Hoy');
    expect(agendaScreen).toContain('Venta en tienda');

    const quote = {
      id: 'q-1', clientId: 'c-1', modelId: null, title: 'Ramo Esperando', status: 'enviada',
      validUntil: '2099-12-31', finalPriceCents: 68000, createdAt: now.toISOString(), createdBy: 'cuenta-ficticia',
    } as unknown as QuoteRecord;
    const histApi = { ...api, quoteData: { ...api.quoteData!, quotes: [quote], clients: [{ id: 'c-1', name: 'Clienta Ficticia' }] } } as unknown as SessionApi;
    const historyScreen = renderToStaticMarkup(createElement(QuoteHistoryScreen, {
      api: histApi, active: true, onBack() {}, onOpen() {},
    }));
    expect(historyScreen).toContain('Por responder');
    expect(historyScreen).toContain('Ramo Esperando');
    expect(historyScreen).toContain('$680.00');
    expect(historyScreen).not.toContain('Otros estados');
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

  it('muestra una pista neutral y pone el anticipo sugerido fuera del importe recibido vacío', () => {
    const markup = renderToStaticMarkup(createElement(OrderDepositFields, {
      deposit: '', onDeposit() {}, total: 1000, advance: 500, method: 'efectivo', onMethod() {},
    }));
    expect(markup).toMatch(/aria-label="Importe recibido"[^>]*placeholder="0\.00"[^>]*value=""/);
    expect(markup).toContain('Escribe lo que recibiste.');
    expect(markup).toContain('<button data-variant="quiet">Usar anticipo de $5.00</button>');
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
    expect(markup).toContain('<button data-variant="secondary">Ver el pedido</button>');
    expect(markup).not.toContain('Anotar en el pedido elegido');
    expect(markup).not.toContain('Los pagos de esta lista no se sumaron');

    // Cuando el pedido original A aún no llega en el pull local, no ofrece «Ver el pedido» sino «Actualizar».
    const missingOrderMarkup = renderToStaticMarkup(createElement(PaymentReview, {
      api: failedApi, orders: api.orderData!.orders.filter((item) => item.id !== order.id), payments: api.orderData!.payments, onOpen() {},
    }));
    expect(missingOrderMarkup).toContain('Pago ya anotado');
    expect(missingOrderMarkup).not.toContain('>Ver el pedido</button>');
    expect(missingOrderMarkup).toContain('<button data-variant="secondary">Actualizar</button>');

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
    expect(unresolvedMarkup).toContain('<button data-variant="secondary">Actualizar</button>');
    expect(unresolvedMarkup).not.toContain('$45.00');
    expect(unresolvedMarkup).not.toContain('2026-11-28');
    expect(unresolvedMarkup).not.toContain('Revisar pago');
    expect(unresolvedMarkup).not.toContain('Anotar en el pedido elegido');
  });

  it('muestra título de estado, botón primario y filas secundarias correctas en los 6 estados de cotización (#172)', () => {
    const future = '2099-12-31';
    const past = '2026-01-01';
    const baseQuote = {
      id: 'cot-estado', clientId: 'cli-1', title: 'Ramo Primaveral',
      finalPriceCents: 145000, costCents: 65432, shareDescription: 'Rosas y eucalipto',
      shareDepositPercent: 50, shareImage: false, sharePhotoKey: null,
      references: [{ label: 'Ref secreta', priceCents: 99999 }],
    } as unknown as QuoteRecord;
    const baseApi = {
      ...api,
      quoteData: { ...api.quoteData, validDays: 3, quotes: [], clients: [{ id: 'cli-1', name: 'Valeria Ficticia', phone: '5550001111', notes: 'NOTA_SECRETA' }] },
      orderData: { ...api.orderData, orders: [] },
    } as unknown as SessionApi;

    const renderQuote = (patch: Record<string, unknown>, extraApi?: Partial<SessionApi>) => {
      const q = { ...baseQuote, ...patch } as unknown as QuoteRecord;
      const scopedApi = { ...baseApi, ...extraApi, quoteData: { ...baseApi.quoteData, quotes: [q] } } as unknown as SessionApi;
      return renderToStaticMarkup(createElement(QuoteShareScreen, {
        api: scopedApi, quote: q, backLabel: 'Cotizar',
        onBack() {}, onUpdated() {}, onVersion() {}, onConvert() {}, onOrder() {},
      }));
    };

    const draftHtml = renderQuote({ status: 'borrador', validUntil: future });
    expect(draftHtml).toContain('Lista para enviar');
    expect(draftHtml).toContain('Para Valeria Ficticia');
    expect(draftHtml).toContain('Compartir</button>');
    expect(draftHtml).toContain('Ya la envié');
    expect(draftHtml).toContain('Guardar como ramo nuevo');
    expect(draftHtml).not.toMatch(/654\.32|999\.99|NOTA_SECRETA|5550001111/);

    const sentHtml = renderQuote({ status: 'enviada', validUntil: future });
    expect(sentHtml).toContain('Cotización enviada');
    expect(sentHtml).toContain('Compartir</button>');
    expect(sentHtml).toContain('Hacer otra versión');
    expect(sentHtml).toContain('Ya aceptó');
    expect(sentHtml).toContain('No le interesó');
    expect(sentHtml).toContain('Cancelar cotización');

    const expiredHtml = renderQuote({ status: 'enviada', validUntil: past });
    expect(expiredHtml).toContain('Cotización vencida');
    expect(expiredHtml).toContain('Hacer otra versión</button>');
    expect(expiredHtml).not.toContain('Compartir</button>');
    expect(expiredHtml).toContain('Ya aceptó');

    const acceptedConvertHtml = renderQuote({ status: 'aceptada', validUntil: future });
    expect(acceptedConvertHtml).toContain('Cotización aceptada');
    expect(acceptedConvertHtml).toContain('Convertir en pedido</button>');
    expect(acceptedConvertHtml).toContain('Hacer otra versión');

    const acceptedOrderHtml = renderQuote(
      { id: 'cotizacion-ficticia', status: 'aceptada', validUntil: future },
      { orderData: api.orderData },
    );
    expect(acceptedOrderHtml).toContain('Ver pedido D4-0142-B</button>');

    const rejectedHtml = renderQuote({ status: 'rechazada', validUntil: future });
    expect(rejectedHtml).toContain('Cotización rechazada');
    expect(rejectedHtml).toContain('Hacer otra versión');
    expect(rejectedHtml).not.toContain('Compartir</button>');

    const canceledHtml = renderQuote({ status: 'cancelada', validUntil: future });
    expect(canceledHtml).toContain('Cotización cancelada');
    expect(canceledHtml).toContain('Hacer otra versión');
    expect(canceledHtml).not.toContain('Compartir</button>');

    const blockedHtml = renderQuote(
      { id: 'cot-bloqueada', status: 'aceptada', validUntil: future },
      { failed: [{ opId: 'op-1', op: { entity: 'order', entityId: 'ord-1', kind: 'create', fields: { quoteId: 'cot-bloqueada' } } }] as unknown as SessionApi['failed'] },
    );
    expect(blockedHtml).toContain('data-tone="info"');
    expect(blockedHtml).not.toContain('data-tone="warn"');
  });
});
