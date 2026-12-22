import { describe, expect, it } from 'vitest';
import type { Payment } from '../order/payments';
import type { OrderRecord } from '../order/repository';
import type { ClientRecord, QuoteRecord } from '../quote/repository';
import {
  channelLabel,
  clientCreditCents,
  clientFacts,
  clientInitials,
  clientPaidCents,
  deliveryShort,
  orderDueCents,
  orderPaidCents,
  orderState,
  quoteStateText,
  shortName,
  sortClientsByDelivery,
} from './clientV118';

const TODAY = '2026-12-17';
const person = (id: string, name: string, patch: Partial<ClientRecord> = {}): ClientRecord => ({
  id, name, phone: '+525550000142', channel: 'whatsapp', notes: null, createdAt: '2026-01-10T18:00:00Z', ...patch,
});
const order = (id: string, clientId: string, patch: Partial<OrderRecord> = {}): OrderRecord => ({
  id, quoteId: `q-${id}`, clientId, modelId: null, origin: 'propio', description: `Ramo ${id}`, folio: `D1-${id}`,
  folioReview: false, itemsCents: 60000, shippingCents: 0, totalCents: 60000, state: 'confirmado',
  stateHistory: [], modality: 'recoleccion', deliveryDate: '2026-12-20', shiftId: null, deliveryTime: null,
  createdAt: '2026-12-10T18:00:00Z', createdBy: 'u', pending: false, practice: false, lines: [], fields: {}, ...patch,
});
const quote = (id: string, clientId: string, patch: Partial<QuoteRecord> = {}): QuoteRecord => ({
  id, clientId, title: 'Cotización ficticia', entry: 'modelo', modelId: null, variantId: null, lines: [],
  useSeasonPrices: false, costCents: 1000, references: [], finalPriceCents: 2500, manualPriceReferenceCents: null,
  effectiveFactor: '2.5', finalReason: null, shareImage: false, budgetCents: null, status: 'enviada',
  createdBy: 'u', createdAt: '2026-12-01T18:00:00Z', sentAt: '2026-12-01T18:00:00Z', validUntil: '2026-12-20',
  shareDescription: null, shareDepositPercent: null, sharePhotoKey: null, acceptedAt: null, closedAt: null, ...patch,
});

describe('clientV118 helpers', () => {
  it('formatea la próxima entrega en forma de casa y conserva año solo cuando cambia', () => {
    expect(deliveryShort('2026-12-17', TODAY)).toBe('Hoy');
    expect(deliveryShort('2026-12-18', TODAY)).toBe('Mañana');
    expect(deliveryShort('2026-12-16', TODAY)).toBe('Ayer');
    expect(deliveryShort('2026-12-20', TODAY)).toMatch(/^dom 20$/);
    expect(deliveryShort('2027-01-05', TODAY)).toMatch(/^5 ene 2027$/);
    expect(deliveryShort(null, TODAY)).toBe('Sin fecha');
  });

  it('agrupa por pedido en curso y ordena por entrega y luego nombre', () => {
    const a = person('a', 'Ámbar Ficticia');
    const b = person('b', 'Berta Ficticia');
    const c = person('c', 'Cora Ficticia');
    const rows = sortClientsByDelivery([b, a, c], [
      order('a1', 'a', { deliveryDate: '2026-12-21' }),
      order('b1', 'b', { deliveryDate: '2026-12-19' }),
      order('a2', 'a', { deliveryDate: '2026-12-18' }),
    ], TODAY);
    expect(rows.map((row) => row.id)).toEqual(['a', 'b', 'c']);
  });

  it('calcula estados, resta, pagado y saldo a favor con pagos reales', () => {
    const live = order('1', 'a', { deliveryDate: '2026-12-10' });
    const delivered = order('2', 'a', { state: 'entregado', totalCents: 60000 });
    const cancelled = order('3', 'a', { state: 'cancelado', fields: { cancelOutcome: 'credito' } });
    const payments: Payment[] = [
      { id: 'p1', orderId: '1', amountCents: 20000, method: 'efectivo', effectiveDate: '2026-12-01', createdAt: '2026-12-01T18:00:00Z', createdBy: 'u', note: null, reverses: null },
      { id: 'p2', orderId: '2', amountCents: 60000, method: 'efectivo', effectiveDate: '2026-12-01', createdAt: '2026-12-01T18:00:00Z', createdBy: 'u', note: null, reverses: null },
      { id: 'p3', orderId: '3', amountCents: 15000, method: 'efectivo', effectiveDate: '2026-12-01', createdAt: '2026-12-01T18:00:00Z', createdBy: 'u', note: null, reverses: null },
    ];
    expect(orderState(live, TODAY)).toMatchObject({ word: 'Atrasado', token: 'late', late: true });
    expect(orderState(delivered, TODAY)).toMatchObject({ word: 'Entregado', token: 'ent', late: false });
    expect(orderState(cancelled, TODAY)).toMatchObject({ word: 'Cancelado', token: 'can' });
    expect(orderDueCents(live, payments)).toBe(40000);
    expect(orderPaidCents(delivered, payments)).toBe(60000);
    expect(clientPaidCents([live, delivered, cancelled], payments)).toBe(80000);
    expect(clientCreditCents([live, delivered, cancelled], payments)).toBe(15000);
  });

  it('resume hechos, estados de cotización y etiquetas sin inventar datos', () => {
    const orders = [order('1', 'a', { state: 'entregado', totalCents: 60000 })];
    const quotes = [quote('q1', 'a')];
    const payments: Payment[] = [
      { id: 'p1', orderId: '1', amountCents: 60000, method: 'efectivo', effectiveDate: '2026-12-01', createdAt: '2026-12-01T18:00:00Z', createdBy: 'u', note: null, reverses: null },
    ];
    expect(clientFacts(orders, quotes, payments)).toContain('1 pedido');
    expect(clientFacts(orders, quotes, payments)).toContain('$600.00 pagados');
    expect(clientFacts(orders, quotes, payments)).toContain('desde diciembre');
    expect(quoteStateText(quotes[0]!, undefined, TODAY)).toBe('Espera respuesta');
    expect(quoteStateText(quote('q2', 'a', { validUntil: '2026-12-10' }), undefined, TODAY)).toMatch(/^Venció/);
    expect(quoteStateText(quotes[0]!, orders[0], TODAY)).toBe('Apartada · ya es pedido');
    expect(quoteStateText(quote('q3', 'a', { status: 'borrador' }), undefined, TODAY)).toBe('Guardada, sin compartir');
    expect(shortName('  Ana María Ficticia ')).toBe('Ana');
    expect(clientInitials('Ana María Ficticia')).toBe('AF');
    expect(channelLabel('plataforma')).toBe('Plataforma');
    expect(channelLabel('legacy-raro')).toBe('legacy-raro');
  });
});
