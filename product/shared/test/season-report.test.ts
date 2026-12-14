import { describe, expect, it } from 'vitest';
import { orderBalance, readSeasonReport, type Season, type SeasonOrder, type SeasonQuote } from '../src/index';

const today = new Date('2026-02-12T18:00:00Z');
const valentine = { kind: 'san-valentin' } as const;

function order(deliveryDate: string, state: SeasonOrder['state'] = 'confirmado', totalCents = 101): SeasonOrder {
  return { deliveryDate, state, totalCents };
}

describe('resultados de temporada (P-27 C2)', () => {
  it.each([
    [valentine, '2026-01-31', '2026-02-01', '2026-02-16', '2026-02-17'],
    [{ kind: 'dia-de-las-madres' }, '2026-04-30', '2026-05-01', '2026-05-10', '2026-05-11'],
    [{ kind: 'otra', start: '2025-12-30', end: '2026-01-02' }, '2025-12-29', '2025-12-30', '2026-01-02', '2026-01-03'],
  ] satisfies [Season, string, string, string, string][])(
    'incluye ambos bordes de %j por fecha de entrega',
    (season, before, start, end, after) => {
      const orders = [before, start, end, after].map((date) => ({ ...order(date), createdAt: '2025-10-01' }));
      expect(readSeasonReport(orders, [], season, today)).toMatchObject({ start, end, soldCents: 202n, soldOrders: 2 });
    },
  );

  it('elige el año local de las temporadas fijas cerca de medianoche', () => {
    const orders = [order('2025-02-01'), order('2026-02-01')];
    expect(readSeasonReport(orders, [], valentine, new Date('2026-01-01T05:59:59Z')).start).toBe('2025-02-01');
    expect(readSeasonReport(orders, [], valentine, new Date('2026-01-01T06:00:00Z')).start).toBe('2026-02-01');
  });

  it('agrupa los siete estados y separa vendido, por apartar y cancelados', () => {
    const date = '2026-02-12';
    const orders = [
      order(date, 'pendiente_anticipo', 302),
      order(date, 'confirmado', 101),
      order(date, 'en_produccion', 203),
      order(date, 'listo', 305),
      order(date, 'en_camino', 407),
      order(date, 'entregado', 509),
      order(date, 'cancelado', 10_000),
      { ...order(date), practice: true },
    ];
    expect(readSeasonReport(orders, [], valentine, today)).toMatchObject({
      soldCents: 1525n,
      soldOrders: 5,
      toReserveCents: 302n,
      ordersByState: { porApartar: 1, apartados: 1, enPreparacion: 3, entregados: 1, cancelados: 1 },
    });
  });

  it('conserva cada centavo aunque el total supere el límite de un entero seguro', () => {
    const date = '2026-02-12';
    const orders = [order(date, 'confirmado', Number.MAX_SAFE_INTEGER), order(date, 'confirmado', 2)];
    expect(readSeasonReport(orders, [], valentine, today).soldCents).toBe(9_007_199_254_740_993n);
  });

  it('una anulación cambia el saldo y el reporte refleja la corrección de estado si se hace', () => {
    const confirmed = order('2026-02-12', 'confirmado', 501);
    const payment = { amountCents: 501 };
    const reversal = { amountCents: -501 };
    const paidOrder = { ...confirmed, payments: [payment] };
    const reversedOrder = { ...confirmed, payments: [payment, reversal] };
    expect(orderBalance(confirmed.totalCents, reversedOrder.payments)).toBe(501n);
    expect(readSeasonReport([reversedOrder], [], valentine, today))
      .toEqual(readSeasonReport([paidOrder], [], valentine, today));
    const pending = { ...reversedOrder, state: 'pendiente_anticipo' } as const;
    expect(readSeasonReport([pending], [], valentine, today)).toMatchObject({ soldCents: 0n, toReserveCents: 501n });
  });

  it('muestra el porcentaje desde 10 enviadas y usa la fecha local del envío', () => {
    const sentAt = '2026-02-01T06:00:00Z';
    const firstNine: SeasonQuote[] = [
      ...Array.from({ length: 3 }, () => ({ status: 'aceptada' as const, sentAt })),
      ...Array.from({ length: 4 }, () => ({ status: 'enviada' as const, sentAt })),
      { status: 'rechazada', sentAt },
      { status: 'cancelada', sentAt },
    ];
    const excluded: SeasonQuote[] = [
      { status: 'borrador' },
      { status: 'aceptada', sentAt: null },
      { status: 'cancelada', sentAt: null },
      { status: 'enviada', sentAt: '2026-02-01T05:59:59Z' },
      { status: 'enviada', sentAt: '2026-02-17T06:00:00Z' },
    ];
    const tenth: SeasonQuote = { status: 'aceptada', sentAt: '2026-02-17T05:59:59Z' };
    expect(readSeasonReport([], [...firstNine, ...excluded], valentine, today).quotes)
      .toEqual({ sent: 9, accepted: 3, acceptancePercent: null });
    expect(readSeasonReport([], [...firstNine, ...excluded, tenth], valentine, today).quotes)
      .toEqual({ sent: 10, accepted: 4, acceptancePercent: 40 });
  });

  it('devuelve ceros y omite el porcentaje cuando la temporada está vacía', () => {
    expect(readSeasonReport([], [], valentine, today)).toEqual({
      start: '2026-02-01',
      end: '2026-02-16',
      soldCents: 0n,
      soldOrders: 0,
      toReserveCents: 0n,
      ordersByState: { porApartar: 0, apartados: 0, enPreparacion: 0, entregados: 0, cancelados: 0 },
      quotes: { sent: 0, accepted: 0, acceptancePercent: null },
    });
  });
});
