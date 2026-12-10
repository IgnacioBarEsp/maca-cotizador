import { describe, expect, it } from 'vitest';
import { buildQuoteText, buildSharedQuote, cardPhotoKey } from './share';

describe('cotización para compartir', () => {
  it('comparte solo los campos públicos (CA-NOT-01)', () => {
    const quote = {
      title: 'Ramo amanecer',
      finalPriceCents: 26789,
      validUntil: '2026-12-03',
      costCents: 12345,
      references: [{ label: 'Precio privado de prueba', priceCents: 24001 }],
      effectiveFactor: '2.1067',
      finalReason: 'Ramo sencillo',
      lines: [{ name: 'Flor centinela', colorNote: 'Color interno de prueba' }],
      clientPhone: '+525550000001',
      notes: 'nota interna de prueba',
      imageKeys: ['0123456789abcdef0123456789abcdef'],
    };
    const details = { description: 'Flores en tonos del alba', depositPercent: 50, privateNote: 'otra nota interna', now: new Date('2026-12-01T18:00:00Z') };
    const projection = buildSharedQuote(quote, details);
    expect(projection).toEqual({
      shopName: "MACA D'tallitos florales",
      title: 'Ramo amanecer',
      description: 'Flores en tonos del alba',
      finalPrice: '$267.89',
      validity: '3 de diciembre',
      deposit: '$133.95',
    });
    const text = buildQuoteText(projection);
    expect(text).toContain('Flores en tonos del alba');
    expect(text).toContain('Total: *$267.89*');
    expect(text).toContain('Válida hasta el 3 de diciembre.');
    expect(text).toContain('Anticipo para reservar: $133.95.');
    for (const internal of ['123.45', '240.01', 'Precio privado de prueba', '2.1067', 'Ramo sencillo', 'Flor centinela', 'Color interno de prueba', quote.clientPhone, quote.notes, quote.imageKeys[0], details.privateNote]) {
      expect(text).not.toContain(internal);
    }
  });

  it('omite una descripción vacía', () => {
    const projection = buildSharedQuote(
      { title: 'Ramo amanecer', finalPriceCents: 7900, validUntil: '2026-12-03' },
      { description: '  ', depositPercent: 0, now: new Date('2025-12-01T18:00:00Z') },
    );
    expect(projection.validity).toBe('3 de diciembre de 2026');
    expect(buildQuoteText(projection)).not.toContain('Anticipo para reservar');
    expect(buildQuoteText(projection)).toContain('*Ramo amanecer*\nTotal: *$79.00*');
  });

  it('incluye precio anterior y leyenda cuando la cotización tiene promoción activa (#135)', () => {
    const projection = buildSharedQuote(
      { title: 'Ramo Día de Muertos', finalPriceCents: 52000, validUntil: '2026-12-03' },
      {
        description: '',
        depositPercent: 50,
        promo: { factorId: 'p1', label: 'Promoción Día de Muertos', regularPriceCents: 65000, promoPriceCents: 52000 },
      },
    );
    expect(projection.promo).toEqual({ label: 'Promoción Día de Muertos', regularPrice: '$650.00' });
    const text = buildQuoteText(projection);
    expect(text).toContain('Promoción Día de Muertos (antes $650.00)');
    expect(text).toContain('Total: *$520.00*');
  });
});

describe('foto de la tarjeta (revisión 2)', () => {
  const catalog = 'a'.repeat(32);
  const frozen = 'b'.repeat(32);
  it('en borrador usa la foto del ramo del catálogo; enviada, la que se congeló al enviar', () => {
    expect(cardPhotoKey({ status: 'borrador', sharePhotoKey: null }, catalog)).toBe(catalog);
    expect(cardPhotoKey({ status: 'enviada', sharePhotoKey: frozen }, catalog)).toBe(frozen);
    expect(cardPhotoKey({ status: 'aceptada', sharePhotoKey: null }, catalog)).toBeNull();
    expect(cardPhotoKey({ status: 'borrador', sharePhotoKey: null }, null)).toBeNull();
  });

  it('nunca toma la imagen de referencia del cliente ni cambia el permiso de compartirla', () => {
    const quote = { status: 'enviada', sharePhotoKey: frozen, imageKeys: ['c'.repeat(32)], shareImage: false };
    expect(cardPhotoKey(quote, catalog)).toBe(frozen);
    expect(quote.shareImage).toBe(false);
  });
});

