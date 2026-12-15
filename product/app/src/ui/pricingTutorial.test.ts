// #352 (P-39): the words of the line in Precios y descuentos, with fictitious figures. Round 2: the row's name never
// enters the sentence, whatever she called it.
import { describe, expect, it } from 'vitest';
import { tutorialCalculatorLine, tutorialReleaseLine, tutorialTapLine } from './pricingTutorial';

const base = { isBase: true, multiplier: '2.60', priceCents: 78000 };
const discount = { isBase: false, multiplier: '1.80', priceCents: 54000 };

describe('línea del tutorial de precios', () => {
  it('al tocar el primer precio dice de dónde sale, sin repetir lo que gana', () => {
    expect(tutorialTapLine({ row: base, base, costCents: 30000, editable: true }))
      .toBe('Te cuesta $300.00 y aquí lo vendes en 2.6 veces eso: $780.00. Desliza para cambiarlo.');
  });

  it('al tocar un descuento dice cuánto menos que el primer precio', () => {
    expect(tutorialTapLine({ row: discount, base, costCents: 30000, editable: true }))
      .toBe('Aquí es 31 % menos que tu primer precio, que es $780.00: lo vendes en $540.00. Desliza para cambiarlo.');
  });

  it('ningún nombre de fila entra en la oración', () => {
    const line = tutorialTapLine({ row: { ...discount, name: 'Al 69 %' } as typeof discount, base, costCents: 30000, editable: true });
    expect(line).not.toMatch(/Al \d+ %|Normal|Mayoreo/);
  });

  it('sin cuenta no pide deslizar, porque no hay regla', () => {
    expect(tutorialTapLine({ row: discount, base, costCents: 30000, editable: false })).not.toContain('Desliza');
  });

  it('un precio arriba del primero sube, y debajo del costo dice que pierde', () => {
    expect(tutorialTapLine({ row: { ...discount, multiplier: '3.12', priceCents: 93600 }, base, costCents: 30000, editable: true }))
      .toContain('20 % más que tu primer precio');
    expect(tutorialReleaseLine({ row: { ...discount, multiplier: '0.83', priceCents: 25000 }, base, costCents: 30000 }))
      .toBe('Ahora es 68 % menos que tu primer precio: lo vendes en $250.00 y pierdes $50.00.');
  });

  it('al soltar un descuento dice su porcentaje real, aunque la fila conserve su nombre', () => {
    expect(tutorialReleaseLine({ row: { ...discount, multiplier: '1.85', priceCents: 55500 }, base, costCents: 30000 }))
      .toBe('Ahora es 29 % menos que tu primer precio: lo vendes en $555.00.');
    expect(tutorialReleaseLine({ row: { ...base, multiplier: '2.65', priceCents: 79500 }, base, costCents: 30000 }))
      .toBe('Ahora es 2.65 veces lo que te cuesta: lo vendes en $795.00.');
  });

  it('en Calcular porcentaje dice cuánto menos que el primer precio, sin repetir el monto de arriba', () => {
    expect(tutorialCalculatorLine({ percent: 80, saleCents: 62400, costCents: 30000 }))
      .toBe('Es 20 % menos que tu primer precio.');
    expect(tutorialCalculatorLine({ percent: 100, saleCents: 78000, costCents: 30000 })).toContain('lo mismo que tu primer precio');
    expect(tutorialCalculatorLine({ percent: 50, saleCents: 25000, costCents: 30000 })).toContain('y pierdes $50.00.');
  });
});
