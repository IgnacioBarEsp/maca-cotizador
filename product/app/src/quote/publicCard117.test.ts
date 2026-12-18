import { describe, expect, it } from 'vitest';
import { caption117, makeCard117, publicText117 } from './publicCard117';
const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const TERMS = 'Términos públicos 117';
const SECRETS = ['987654321', '987.654.321', '987,654,321', 'NOTA-INTERNA-117', 'CLAVE-PRIVADA-117', 'NOTA-OPCION-117', 'CLAVE-OPCION-117'];
const input = (over: Record<string, unknown> = {}) =>
  ({
    folio: 'ABC-117',
    expiry: '2027-03-15',
    percent: 50,
    terms: TERMS,
    how: 'En el mensaje',
    options: [
      { name: 'Opción A', size: 'Única', description: 'Descripción pública A', priceCents: 101, image: null, costCents: 987654321, cost: 987654321, internalNote: 'NOTA-OPCION-117', privateKey: 'CLAVE-OPCION-117' },
      { name: 'Opción B', size: 'Grande', description: 'Descripción pública B', priceCents: 250, image: PNG },
    ],
    costCents: 987654321,
    cost: 987654321,
    internalNote: 'NOTA-INTERNA-117',
    privateKey: 'CLAVE-PRIVADA-117',
    ...over,
  }) as unknown as Parameters<typeof makeCard117>[0];
const build = (over: Record<string, unknown> = {}) => makeCard117(input(over));

describe('publicCard117', () => {
  it('builds two public options, strips private data, and rounds deposit half-up', () => {
    const c = build();
    expect(c).not.toBeNull();
    if (!c) return;
    expect(c.folio).toBe('ABC-117');
    expect(c.options.map((o) => o.description)).toEqual(['Descripción pública A', 'Descripción pública B']);
    expect(c.options[0]?.depositCents).toBe(51);
    expect(c.options[1]?.image).toBe(PNG);
    const text = publicText117(c);
    const cap = caption117(c);
    const all = `${JSON.stringify(c)}\n${text}\n${cap}`;
    for (const secret of SECRETS) expect(all).not.toContain(secret);
    expect(text.startsWith('MACA · Cotización\n\nFolio ABC-117\n\nOpción 1 · ')).toBe(true);
    expect(cap.startsWith('Folio ABC-117')).toBe(true);
  });
  it.each([
    ['En el mensaje', false, true],
    ['En la tarjeta', true, false],
    ['No incluir', false, false],
  ] as const)('places terms for %s', (how, inText, inCaption) => {
    const c = build({ how });
    expect(c).not.toBeNull();
    if (!c) return;
    expect(publicText117(c).includes(TERMS)).toBe(inText);
    expect(caption117(c).includes(TERMS)).toBe(inCaption);
  });
  it('rejects invalid images, negative price, bad date, and third option', () => {
    const badImages = ['http://evil.test/x.png', 'javascript:alert(1)', 'data:text/html;base64,PHN2Zz4=', 'data:image/gif;base64,R0lGODlhAQAB'];
    for (const image of badImages) expect(build({ options: [{ name: 'X', size: 'S', description: 'D', priceCents: 100, image }] })).toBeNull();
    expect(build({ options: [{ name: 'X', size: 'S', description: 'D', priceCents: -1, image: null }] })).toBeNull();
    expect(build({ expiry: '2026-02-30' })).toBeNull();
    const opt = { name: 'X', size: 'S', description: 'D', priceCents: 100, image: null };
    expect(build({ options: [opt, opt, opt] })).toBeNull();
  });
});
