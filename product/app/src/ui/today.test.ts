import { describe, expect, it } from 'vitest';
import type { OrderRecord } from '../order/repository';
import type { QuoteRecord } from '../quote/repository';
import type { Payment } from '../order/payments';
import { deliveredOwing, deliveriesIn, overdueOrders, waitingQuotes } from './today';

const now = new Date('2026-12-15T18:00:00Z');
const order = (id: string, deliveryDate: string, over: Partial<OrderRecord> = {}) =>
  ({ id, quoteId: `c-${id}`, deliveryDate, deliveryTime: null, shiftId: null, state: 'confirmado', createdAt: '2026-12-01T00:00:00Z', ...over }) as OrderRecord;
const quote = (id: string, status: QuoteRecord['status'], sentAt: string) => ({ id, status, sentAt, createdAt: sentAt, validUntil: '2026-12-30T00:00:00Z' }) as QuoteRecord;

describe('Hoy (#416)', () => {
  it('atrasado es lo de un día pasado que sigue sin entregar; lo entregado o cancelado no cuenta', () => {
    const orders = [order('a', '2026-12-14'), order('b', '2026-12-10'), order('c', '2026-12-10', { state: 'entregado' }), order('d', '2026-12-10', { state: 'cancelado' }), order('e', '2026-12-15')];
    expect(overdueOrders(orders, now).map(({ id }) => id)).toEqual(['b', 'a']);
  });

  it('separa las entregas de hoy de las de mañana', () => {
    const orders = [order('a', '2026-12-15'), order('b', '2026-12-16'), order('c', '2026-12-15', { state: 'entregado' })];
    expect(deliveriesIn(orders, now, 0).map(({ id }) => id)).toEqual(['a']);
    expect(deliveriesIn(orders, now, 1).map(({ id }) => id)).toEqual(['b']);
  });

  it('por cobrar: entregado con saldo, también si se anuló su pago; nunca lo pagado ni lo cancelado', () => {
    const owes = (id: string, state: OrderRecord['state']) => order(id, '2026-12-10', { state, totalCents: 1000 });
    const paid = (orderId: string, amountCents: number) => ({ id: `${orderId}${amountCents}`, orderId, amountCents }) as Payment;
    const orders = [owes('debe', 'entregado'), owes('pagado', 'entregado'), owes('anulado', 'entregado'), owes('cancelado', 'cancelado'), owes('abierto', 'listo')];
    expect(deliveredOwing(orders, [paid('debe', 400), paid('pagado', 1000), paid('anulado', 1000), paid('anulado', -1000)]).map(({ id }) => id).sort()).toEqual(['anulado', 'debe']);
  });

  it('pone primero las aceptadas sin pedido y luego las enviadas; ni borradores ni las que ya tienen pedido', () => {
    const quotes = [quote('e1', 'enviada', '2026-12-14T00:00:00Z'), quote('b', 'borrador', '2026-12-14T00:00:00Z'), quote('a1', 'aceptada', '2026-12-13T00:00:00Z'), quote('a2', 'aceptada', '2026-12-13T00:00:00Z')];
    const api = { quoteData: { quotes }, orderData: { orders: [order('x', '2026-12-20', { quoteId: 'a2' })] }, conflicts: [], failed: [] } as unknown as Parameters<typeof waitingQuotes>[0];
    expect(waitingQuotes(api, now).map(({ quote: { id }, accepted }) => [id, accepted])).toEqual([['a1', true], ['e1', false]]);
  });
});
