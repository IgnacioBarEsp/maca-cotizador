import { describe, expect, it } from 'vitest';
import { addDays, isExpired, localDate, scaleQty, validUntilFor } from '../src/domain/quote';

describe('fechas y husos de cotización', () => {
  it('la medianoche local exacta de México (06:00 UTC) ya es el día nuevo', () => {
    expect(localDate(new Date('2026-12-01T05:59:59.999Z'))).toBe('2026-11-30');
    expect(localDate(new Date('2026-12-01T06:00:00.000Z'))).toBe('2026-12-01');
  });

  it('sin horario de verano: mismo desfase en enero y en julio', () => {
    expect(localDate(new Date('2026-07-01T05:59:59Z'))).toBe('2026-06-30');
    expect(localDate(new Date('2026-07-01T06:00:00Z'))).toBe('2026-07-01');
  });

  it('un huso explícito cambia el día y uno inválido cae al desfase fijo de seis horas', () => {
    expect(localDate(new Date('2026-12-01T23:30:00Z'), 'Asia/Tokyo')).toBe('2026-12-02');
    expect(localDate(new Date('2026-12-01T05:30:00Z'), 'No/Existe')).toBe('2026-11-30');
    expect(localDate(new Date('2026-12-01T06:30:00Z'), 'No/Existe')).toBe('2026-12-01');
  });

  it('addDays cruza fin de mes, año bisiesto y no bisiesto, y días negativos', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-12-04', 0)).toBe('2026-12-04');
    expect(addDays('2026-01-31', 30)).toBe('2026-03-02');
  });

  it('validUntilFor cuenta desde el día local del envío, no el UTC', () => {
    expect(validUntilFor(new Date('2026-12-31T03:00:00Z'))).toBe('2027-01-02');
    expect(validUntilFor(new Date('2026-12-31T07:00:00Z'), 0)).toBe('2026-12-31');
  });

  it('isExpired: el último día de vigencia aún vale; sin fecha no vence', () => {
    expect(isExpired({ status: 'enviada', validUntil: '2026-12-04' }, new Date('2026-12-05T05:59:59Z'))).toBe(false);
    expect(isExpired({ status: 'enviada', validUntil: '2026-12-04' }, new Date('2026-12-05T06:00:00Z'))).toBe(true);
    expect(isExpired({ status: 'enviada', validUntil: null }, new Date('2030-01-01T00:00:00Z'))).toBe(false);
    expect(isExpired({ status: 'enviada' }, new Date('2030-01-01T00:00:00Z'))).toBe(false);
  });

  it('scaleQty escala sin ruido de flotantes y rechaza texto inválido', () => {
    expect(scaleQty('0.1', '3')).toBe('0.3');
    expect(scaleQty('3', '1.5')).toBe('4.5');
    expect(scaleQty('1', '0')).toBe('0');
    expect(scaleQty('2', '1')).toBe('2');
    expect(() => scaleQty('abc', '2')).toThrow(RangeError);
    expect(() => scaleQty('1', '')).toThrow(RangeError);
  });
});
