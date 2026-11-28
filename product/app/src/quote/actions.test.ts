import { describe, expect, it } from 'vitest';
import { canShareQuote, closeQuoteActions, confirmQuoteStatus } from './actions';

describe('acciones sobre cotizaciones enviadas', () => {
  it.each(Object.keys(closeQuoteActions) as (keyof typeof closeQuoteActions)[])('solo permite confirmar %s sobre una enviada', (status) => {
    expect(confirmQuoteStatus(null, 'enviada')).toBeNull();
    expect(confirmQuoteStatus(status, 'enviada')).toBe(status);
    expect(confirmQuoteStatus(status, 'aceptada')).toBeNull();
    expect(closeQuoteActions[status].confirm).not.toBe(closeQuoteActions[status].label);
  });

  it('puede reenviar durante el último día local, y deja de compartir a medianoche', () => {
    const quote = { status: 'enviada', validUntil: '2026-11-30' } as const;
    expect(canShareQuote(quote, new Date('2026-12-01T05:59:59Z'))).toBe(true);
    expect(canShareQuote(quote, new Date('2026-12-01T06:00:00Z'))).toBe(false);
  });
});
