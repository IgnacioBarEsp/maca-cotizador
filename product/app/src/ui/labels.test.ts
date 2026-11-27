import { describe, expect, it } from 'vitest';
import { phoneForDisplay } from './labels';

describe('teléfono legible', () => {
  it('agrupa los números de México por su clave de larga distancia y deja los demás como están', () => {
    expect(phoneForDisplay('+525550000001')).toBe('55 5000 0001');
    expect(phoneForDisplay('+523515550000')).toBe('351 555 0000');
    expect(phoneForDisplay('+14155550000')).toBe('+14155550000');
  });
});
