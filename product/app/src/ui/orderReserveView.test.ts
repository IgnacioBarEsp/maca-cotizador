import { describe, expect, it } from 'vitest';
import { quickDates, reserveAction, reserveFooter, reserveSummary, type ReserveGaps } from './orderReserveView';

const none: ReserveGaps = {
  noPrice: false, paused: false, noDate: false, badDate: false, pastDate: false, noShift: false,
  noAddress: false, badShipping: false, badAmount: false, noAdvanceChoice: false, confirmExtra: false, noReason: false,
};
const base = { priceCents: 104000, shippingCents: 0, depositPercent: 50, otherCents: null };

describe('P-52: apartar el pedido', () => {
  it('las fechas rápidas cuentan desde el día de la tienda', () => {
    // 15 dic 2026, 01:00 UTC is still 14 dic in the shop (America/Mexico_City).
    expect(quickDates(new Date('2026-12-15T01:00:00Z'))).toEqual([
      { date: '2026-12-14', label: 'Hoy 14 dic' },
      { date: '2026-12-15', label: 'Mañana 15 dic' },
      { date: '2026-12-16', label: 'Mié 16 dic' },
    ]);
    expect(quickDates(new Date('2026-12-31T18:00:00Z')).map(({ date }) => date)).toEqual(['2026-12-31', '2027-01-01', '2027-01-02']);
  });

  it('con el anticipo sugerido: «Faltará $520.00» y «Apartar con $520.00»', () => {
    const summary = reserveSummary({ ...base, mode: 'sugerido' });
    expect(summary).toEqual({ total: 104000, suggested: 52000, advance: 52000, balance: 52000 });
    expect(reserveFooter(summary)).toEqual({ label: 'Faltará', figure: '$520.00', money: 'falta' });
    expect(reserveAction(summary, none)).toEqual({ label: 'Apartar con $520.00', reason: null });
  });

  it('con envío el total y el anticipo crecen', () => {
    const summary = reserveSummary({ ...base, shippingCents: 2000, mode: 'sugerido' });
    expect(summary.total).toBe(106000);
    expect(reserveAction(summary, none).label).toBe('Apartar con $530.00');
  });

  it('todo pagado: «Quedará pagado» con el total, nunca un saldo negativo', () => {
    expect(reserveFooter(reserveSummary({ ...base, mode: 'todo' }))).toEqual({ label: 'Quedará pagado', figure: '$1,040.00', money: 'pagado' });
    const extra = reserveSummary({ ...base, mode: 'otro', otherCents: 120000 });
    expect(extra.balance).toBe(0);
    expect(reserveAction(extra, { ...none, confirmExtra: true })).toEqual({ label: 'Apartar con $1,200.00', reason: 'Confirma el importe de más.' });
  });

  it('sin anticipo el botón lo dice y pide el motivo', () => {
    const summary = reserveSummary({ ...base, mode: 'ninguno' });
    expect(summary.advance).toBe(0);
    expect(reserveFooter(summary).figure).toBe('$1,040.00');
    expect(reserveAction(summary, { ...none, noReason: true })).toEqual({
      label: 'Apartar sin anticipo', reason: 'Escribe el motivo para apartar sin anticipo.',
    });
  });

  it('con anticipo sugerido de 0 % no hay nada elegido: el botón pide elegir el anticipo (QA, m2 del #408)', () => {
    const summary = reserveSummary({ ...base, depositPercent: 0, mode: 'sugerido' });
    expect(summary.suggested).toBe(0);
    expect(reserveAction(summary, { ...none, noAdvanceChoice: true })).toEqual({ label: 'Apartar', reason: 'Elige el anticipo para apartar.' });
  });

  it('sin fecha el botón dice por qué está apagado, antes que cualquier otra causa', () => {
    const summary = reserveSummary({ ...base, mode: 'sugerido' });
    expect(reserveAction(summary, { ...none, noDate: true, noShift: true }).reason).toBe('Elige la fecha de entrega para apartar el pedido.');
    expect(reserveAction(summary, { ...none, noShift: true }).reason).toBe('Elige el turno de envío.');
    expect(reserveAction(summary, { ...none, pastDate: true }).reason).toBe('Elige una fecha de entrega de hoy en adelante.');
  });
});
