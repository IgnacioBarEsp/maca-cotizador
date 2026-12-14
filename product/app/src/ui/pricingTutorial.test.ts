// #352 (P-39): the words of the line in Precios y descuentos, with fictitious figures.
import { describe, expect, it } from 'vitest';
import { tutorialCalculatorLine, tutorialReleaseLine, tutorialTapLine } from './pricingTutorial';

const normal = { name: 'Normal', isBase: true, multiplier: '2.60', priceCents: 78000 };
const mayoreo = { name: 'Mayoreo', isBase: false, multiplier: '1.80', priceCents: 54000 };

describe('línea del tutorial de precios', () => {
  it('al tocar Normal dice de dónde sale el precio y cuánto le queda', () => {
    expect(tutorialTapLine({ row: normal, base: normal, costCents: 30000, editable: true }))
      .toBe('Te cuesta $300 y Normal lo multiplica por 2.6: lo das en $780 y te quedan $480. Desliza para cambiarlo.');
  });

  it('al tocar un descuento parte de Normal y dice cuánto le baja', () => {
    expect(tutorialTapLine({ row: mayoreo, base: normal, costCents: 30000, editable: true }))
      .toBe('Normal lo das en $780; Mayoreo le baja 31 %: lo das en $540 y te quedan $240. Desliza para cambiarlo.');
  });

  it('sin cuenta no pide deslizar, porque no hay regla', () => {
    expect(tutorialTapLine({ row: mayoreo, base: normal, costCents: 30000, editable: false })).not.toContain('Desliza');
  });

  it('un precio arriba de Normal sube, y debajo del costo dice que pierde', () => {
    expect(tutorialTapLine({ row: { ...mayoreo, multiplier: '3.12', priceCents: 93600 }, base: normal, costCents: 30000, editable: true }))
      .toContain('le sube 20 %');
    expect(tutorialReleaseLine(25000, 30000)).toBe('Queda en $250 y pierdes $50.');
  });

  it('al soltar dice en cuánto queda y cuánto le queda, sin guardar', () => {
    expect(tutorialReleaseLine(58500, 30000)).toBe('Queda en $585 y te quedan $285.');
  });

  it('en Calcular porcentaje dice en cuánto lo da, cuánto menos que Normal y cuánto le queda', () => {
    expect(tutorialCalculatorLine({ baseName: 'Normal', percent: 80, saleCents: 62400, costCents: 30000 }))
      .toBe('Lo das en $624: es Normal con 20 % menos y te quedan $324.');
    expect(tutorialCalculatorLine({ baseName: 'Normal', percent: 100, saleCents: 78000, costCents: 30000 })).toContain('es Normal tal cual');
    expect(tutorialCalculatorLine({ baseName: 'Normal', percent: 50, saleCents: 25000, costCents: 30000 })).toContain('y pierdes $50.');
  });
});
