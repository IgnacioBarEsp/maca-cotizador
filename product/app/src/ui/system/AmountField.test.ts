// Campo de importe héroe (lote 2, tokens.css `.campo-importe`): serif de 34, «$» fijo, sin «MXN», teclado decimal.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('../kit', () => ({ useReducedMotion: () => false }));
vi.mock('../textScale', () => ({ TITLE_MAX_SCALE: 1.3, cappedSize: (size: number) => size }));

import { AMOUNT_FIELD_HEIGHT, AmountField, type AmountFieldProps } from './AmountField';
import { SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';
import { contrast, families, palettes } from './tokens';

function draw(props: Partial<AmountFieldProps> = {}, scheme: 'dia' | 'noche' = 'dia') {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: false },
    createElement(AmountField, { label: 'Anticipo', value: '480.00', onChangeText: () => undefined, ...props }))));
}

describe('AmountField', () => {
  it('cifra serif de 34 en tinta, con «$» fijo y sin «MXN»', () => {
    const markup = draw();
    expect(markup).toContain(`"fontFamily":"${families.sansSemibold}"`);
    expect(markup).toContain('"fontSize":34');
    expect(markup).toContain('>$</span>');
    expect(markup).toContain('value="480.00"');
    expect(markup).not.toContain('MXN');
  });

  it('teclado decimal y nombre hablado en pesos', () => {
    const markup = draw();
    expect(markup).toContain('inputMode="decimal"');
    expect(markup).toContain('aria-label="Anticipo, en pesos"');
  });

  it('borde de campo de 1 px y 64 de alto en reposo', () => {
    const markup = draw();
    expect(AMOUNT_FIELD_HEIGHT).toBe(64);
    expect(markup).toContain('"minHeight":64');
    expect(markup).toContain('"borderColor":"#868B90","borderWidth":1');
  });

  it('foco: 2 px en tinta con halo', () => {
    const markup = draw({ showFocus: true });
    expect(markup).toContain('"borderColor":"#31597D","borderWidth":2');
    expect(markup).toContain('boxShadow');
  });

  it('caso negativo: con error el borde es terracota, el mensaje se anuncia y el lector lo oye', () => {
    const markup = draw({ error: 'Más que el total', hint: 'Mitad del total' });
    expect(markup).toContain('"borderColor":"#9B2C2C","borderWidth":2');
    expect(markup).toContain('aria-invalid="true"');
    expect(markup).toContain('aria-label="Anticipo, en pesos. Más que el total"');
    expect(markup).toContain('aria-live="polite"');
    expect(markup).not.toContain('Mitad del total');
  });

  it('cifra, signo, ayuda y error a 4.5:1 sobre la superficie en Día y Noche', () => {
    for (const scheme of ['dia', 'noche'] as const) {
      const c = palettes[scheme];
      for (const text of [c.ink, c.meta, c.terracota]) expect(contrast(text, c.surface), `${scheme} ${text}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
