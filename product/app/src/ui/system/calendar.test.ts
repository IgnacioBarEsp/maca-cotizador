import { describe, expect, it } from 'vitest';
import { daySpoken, dayTitle, monthTitle, monthWeeks, moveMonth, quickDayOf } from './calendar';

describe('calendario (#416)', () => {
  it('acomoda el mes de lunes a domingo, con huecos a los lados', () => {
    const weeks = monthWeeks('2026-12');
    expect(weeks[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(weeks.at(-1)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null]);
    expect(monthWeeks('2028-02').flat().filter(Boolean)).toHaveLength(29);
  });

  it('cambia de mes y de año', () => {
    expect(moveMonth('2026-12', 1)).toBe('2027-01');
    expect(moveMonth('2027-01', -1)).toBe('2026-12');
  });

  it('dice el mes y el día como se hablan', () => {
    expect(monthTitle('2026-12')).toBe('Diciembre 2026');
    expect(dayTitle('2026-12-19')).toBe('Sábado 19 de diciembre');
    expect(daySpoken('2026-12-19', { count: 1, noDelivery: true, today: false })).toBe('Sábado 19 de diciembre, 1 pedido, sin envío');
  });

  it('marca Hoy, Ayer u Otro día', () => {
    expect(quickDayOf('2026-12-15', '2026-12-15')).toBe('hoy');
    expect(quickDayOf('2026-11-30', '2026-12-01')).toBe('ayer');
    expect(quickDayOf('2026-12-10', '2026-12-15')).toBe('otro');
  });
});
