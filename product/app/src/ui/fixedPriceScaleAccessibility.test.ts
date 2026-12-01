import { describe, expect, it } from 'vitest';
import { fixedPriceScaleAccessibilityValue } from './fixedPriceScaleAccessibility';

const factorText = (value: number) => (value / 100).toFixed(2);

describe('rango accesible de la regla G1', () => {
  it('da a Android pasos enteros y conserva el factor decimal para TalkBack', () => {
    expect(fixedPriceScaleAccessibilityValue('android', 100, 500, 260, factorText))
      .toEqual({ min: 100, max: 500, now: 260, text: '2.60' });
    expect(fixedPriceScaleAccessibilityValue('android', 100, 500, 265, factorText))
      .toEqual({ min: 100, max: 500, now: 265, text: '2.65' });
    expect(fixedPriceScaleAccessibilityValue('android', 100, 500, 264.99, factorText))
      .toEqual({ min: 100, max: 500, now: 265, text: '2.65' });
  });

  it('mantiene los decimales en web', () => {
    expect(fixedPriceScaleAccessibilityValue('web', 100, 500, 265, factorText))
      .toEqual({ min: 1, max: 5, now: 2.65, text: '2.65' });
  });
});
