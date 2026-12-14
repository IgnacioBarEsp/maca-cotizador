import { describe, expect, it } from 'vitest';
import { completePhone, looksLikePhone, visibleText } from './phone';

describe('teléfono completo (#250, M2)', () => {
  it('visibleText quita marcas invisibles y deja el «+» al inicio', () => {
    expect(visibleText('\u200E+52 55 1234 5678\u200F')).toBe('+52 55 1234 5678');
    expect(visibleText('\uFEFF 5512345678 \u2060')).toBe('5512345678');
    expect(visibleText('(+1) 415 555 2671')).toBe('+1  415 555 2671');
    expect(visibleText('( +52 ) 5512345678').startsWith('+52')).toBe(true);
    expect(visibleText('(55) 1234 5678')).toBe('(55) 1234 5678');
  });

  it('looksLikePhone solo admite dígitos y signos habituales', () => {
    expect(looksLikePhone('+52 (55) 1234-5678')).toBe(true);
    expect(looksLikePhone('55\u20101234\u20135678')).toBe(true);
    expect(looksLikePhone('55 1234 5678 ext 3')).toBe(false);
    expect(looksLikePhone('ana@mail.com')).toBe(false);
    expect(looksLikePhone('')).toBe(false);
  });

  it('México: diez dígitos que empiezan en 2 a 9, con o sin 52, 521 o +', () => {
    for (const text of ['5512345678', '55 1234 5678', '(55) 1234-5678', '52 5512345678', '+52 5512345678', '521 5512345678', '+521 5512345678']) {
      expect(completePhone(text), text).toBe('+525512345678');
    }
  });

  it('México: rechaza incompletos, lada con 0 o 1 y sobrantes', () => {
    for (const text of ['551234567', '55123456789', '0512345678', '1512345678', '+52 551234567', '+52 05512345678', '']) {
      expect(completePhone(text), JSON.stringify(text)).toBeNull();
    }
  });

  it('otros países exigen «+» y entre 8 y 15 dígitos', () => {
    expect(completePhone('+1 415 555 2671')).toBe('+14155552671');
    expect(completePhone('(+1) 415 555 2671')).toBe('+14155552671');
    expect(completePhone('+34 612 345 678')).toBe('+34612345678');
    expect(completePhone('14155552671')).toBeNull();
    expect(completePhone('+1234567')).toBeNull();
    expect(completePhone('+12345678')).toBe('+12345678');
    expect(completePhone('+1234567890123456')).toBeNull();
    expect(completePhone('+0 4155552671')).toBeNull();
  });
});
