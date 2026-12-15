import { describe, expect, it } from 'vitest';
import { parseMoney } from '../src/domain/money';

describe('dinero escrito a centavos enteros (10-data-model §2)', () => {
  it('acepta enteros y uno o dos decimales con punto', () => {
    expect(parseMoney('0')).toBe(0);
    expect(parseMoney('12')).toBe(1200);
    expect(parseMoney('12.5')).toBe(1250);
    expect(parseMoney('12.05')).toBe(1205);
    expect(parseMoney('0.01')).toBe(1);
    expect(parseMoney('9999999.99')).toBe(999999999);
  });

  it('ignora espacios y el signo de pesos', () => {
    expect(parseMoney(' $ 1 250.50 ')).toBe(125050);
    expect(parseMoney('$0.29')).toBe(29);
  });

  it('la coma es millar en grupos de tres o decimal con 1 o 2 dígitos finales', () => {
    expect(parseMoney('1,250.50')).toBe(125050);
    expect(parseMoney('1,250,000')).toBe(125000000);
    expect(parseMoney('12,50')).toBe(1250);
    expect(parseMoney('12,5')).toBe(1250);
  });

  it('rechaza lo ambiguo en lugar de adivinar', () => {
    for (const text of ['', ' ', '$', '1,2,3', '1.250,50', '1,2345', '12.345', '1..5', '.5', '5.', '-5', '+5', '1e3', 'abc', '1,250.505', '1,25,0']) {
      expect(parseMoney(text), JSON.stringify(text)).toBeNull();
    }
    expect(parseMoney('1,25')).toBe(125);
    expect(parseMoney('12,345')).toBe(1234500);
  });

  it('rechaza importes de más de 7 dígitos enteros', () => {
    expect(parseMoney('10000000')).toBeNull();
    expect(parseMoney('10000000.00')).toBeNull();
    expect(parseMoney('1,000,000,000')).toBeNull();
  });

  it('no se equivoca por un factor de 100 con coma de millar', () => {
    expect(parseMoney('1,000')).toBe(100000);
  });

  // Revisión Fable, K: «$4 $8» se guardaba como 4,800 centavos y «$12 $35» como $1,235.00 porque se quitaban todos los
  // signos y espacios. Dos importes juntos se rechazan; el espacio solo vale como separador de millar.
  it('rechaza dos importes juntos en lugar de unirlos (K)', () => {
    for (const text of ['$4 $8', '$12 $35', '4 8', '12 35', '4$8', '$4$8', '1,040 $5', '12 3456', '1 25']) {
      expect(parseMoney(text), JSON.stringify(text)).toBeNull();
    }
    expect(parseMoney('1,040')).toBe(104000);
    expect(parseMoney('1040.50')).toBe(104050);
    expect(parseMoney('$1,040.00')).toBe(104000);
    expect(parseMoney(' 1040 ')).toBe(104000);
    expect(parseMoney('$ 1040')).toBe(104000);
    expect(parseMoney('$1 040')).toBe(104000);
  });
});
