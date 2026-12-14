import { describe, expect, it } from 'vitest';
import { Rational } from '../src/domain/rational';

describe('aritmética racional exacta (D-044)', () => {
  it('normaliza signo y fracción al construir', () => {
    const r = Rational.of(2, -4);
    expect(r.num).toBe(-1n);
    expect(r.den).toBe(2n);
    expect(Rational.of(0, -7).den).toBe(1n);
  });

  it('rechaza denominador y divisor cero', () => {
    expect(() => Rational.of(1, 0)).toThrow(RangeError);
    expect(() => Rational.of(1).div(Rational.of(0))).toThrow(RangeError);
  });

  it('fromDecimal acepta decimales, negativos y espacios; rechaza el resto', () => {
    expect(Rational.fromDecimal(' 0.5 ').compare(Rational.of(1, 2))).toBe(0);
    expect(Rational.fromDecimal('-2.125').toFixed(3)).toBe('-2.125');
    expect(Rational.fromDecimal('007').roundHalfUp()).toBe(7n);
    for (const bad of ['', '1,5', '.5', '5.', '1e3', '+1', '--1', 'abc', '1.2.3']) {
      expect(() => Rational.fromDecimal(bad), bad).toThrow(RangeError);
    }
  });

  it('roundHalfUp redondea .5 lejos de cero, también en negativos', () => {
    expect(Rational.of(1, 2).roundHalfUp()).toBe(1n);
    expect(Rational.of(-1, 2).roundHalfUp()).toBe(-1n);
    expect(Rational.of(499, 1000).roundHalfUp()).toBe(0n);
    expect(Rational.of(-499, 1000).roundHalfUp()).toBe(0n);
    expect(Rational.of(5, 2).roundHalfUp()).toBe(3n);
    expect(Rational.of(-5, 2).roundHalfUp()).toBe(-3n);
    expect(Rational.of(1, 3).roundHalfUp()).toBe(0n);
    expect(Rational.of(2, 3).roundHalfUp()).toBe(1n);
  });

  it('toFixed rellena ceros, redondea y conserva el signo', () => {
    expect(Rational.of(1, 8).toFixed(2)).toBe('0.13');
    expect(Rational.of(-1, 8).toFixed(2)).toBe('-0.13');
    expect(Rational.of(1, 3).toFixed(4)).toBe('0.3333');
    expect(Rational.of(2, 3).toFixed(0)).toBe('1');
    expect(Rational.of(5, 100).toFixed(1)).toBe('0.1');
    expect(Rational.of(0).toFixed(2)).toBe('0.00');
    expect(Rational.of(-1, 1000).toFixed(2)).toBe('0.00');
    expect(Rational.of(1999, 100).toFixed(1)).toBe('20.0');
  });

  it('las operaciones son exactas donde el punto flotante falla', () => {
    const tenth = Rational.fromDecimal('0.1');
    const sum = tenth.add(Rational.fromDecimal('0.2'));
    expect(sum.compare(Rational.fromDecimal('0.3'))).toBe(0);
    expect(sum.sub(Rational.fromDecimal('0.3')).isZero()).toBe(true);
    expect(Rational.of(1, 3).mul(Rational.of(3)).compare(Rational.of(1))).toBe(0);
    expect(Rational.of(1, 3).div(Rational.of(2, 3)).compare(Rational.of(1, 2))).toBe(0);
    expect(Rational.fromDecimal('1.15').mul(Rational.of(100)).roundHalfUp()).toBe(115n);
  });

  it('compare ordena con signos y denominadores distintos', () => {
    expect(Rational.of(-1, 2).compare(Rational.of(-1, 3))).toBe(-1);
    expect(Rational.of(2, 3).compare(Rational.of(3, 5))).toBe(1);
    expect(Rational.of(2, 4).compare(Rational.of(1, 2))).toBe(0);
  });

  it('maneja valores mayores a Number.MAX_SAFE_INTEGER sin perder dígitos', () => {
    const big = Rational.fromDecimal('9007199254740993');
    expect(big.add(Rational.of(1)).roundHalfUp()).toBe(9007199254740994n);
  });
});
