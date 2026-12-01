import { describe, expect, it } from 'vitest';
import { formatMoney, moneyInput, parseCount, parseMoney, parseMultiplier, parseQuantity } from './format';

describe('formato de dinero y cantidades', () => {
  it('convierte pesos escritos a centavos sin punto flotante', () => {
    expect(parseMoney('250')).toBe(25000);
    expect(parseMoney('0.5')).toBe(50);
    expect(parseMoney('$1,250.50')).toBe(125050);
    expect(parseMoney('0.29')).toBe(29);
    expect(parseMoney('12.345')).toBeNull();
    expect(parseMoney('-5')).toBeNull();
    expect(parseMoney('')).toBeNull();
  });

  it('muestra centavos como pesos', () => {
    expect(formatMoney(125050)).toBe('$1,250.50');
    expect(formatMoney(5)).toBe('$0.05');
    expect(formatMoney(-30000)).toBe('-$300.00');
    expect(formatMoney(-18_014_398_509_481_981n)).toBe('-$180,143,985,094,819.81');
    expect(moneyInput(125050)).toBe('1250.50');
    expect(moneyInput(null)).toBe('');
  });

  it('solo admite un anticipo entero de 0 a 100 inclusive', () => {
    expect(['0', '35', '100'].map((text) => parseCount(text, 100, 0))).toEqual([0, 35, 100]);
    for (const text of ['', '-1', '101', '50.5', '1e2']) {
      expect(parseCount(text, 100, 0)).toBeNull();
    }
  });

  it('acepta cantidades positivas de hasta 3 decimales y multiplicadores de hasta 4', () => {
    expect(parseQuantity('0.500')).toBe('0.5');
    expect(parseQuantity('03')).toBe('3');
    expect(parseQuantity('1,5')).toBe('1.5');
    expect(parseQuantity('0')).toBeNull();
    expect(parseQuantity('1.2345')).toBeNull();
    expect(parseMultiplier('1.75')).toBe('1.75');
    expect(parseMultiplier('2.60')).toBe('2.6');
    expect(parseMultiplier('0.0')).toBeNull();
    expect(parseCount('10')).toBe(10);
    expect(parseCount('0')).toBeNull();
    expect(parseCount('2.5')).toBeNull();
  });
});
