// Aviso en banda de color del sistema (lote 4, P-50): el par de color sale de toneColors y la acción es un terciario.
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('react-native-svg', async () => (await import('./testDoubles')).svgDouble);
vi.mock('../kit', () => ({ useReducedMotion: () => false }));
vi.mock('../textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => 1 }));

import { Notice } from './Notice';
import { toneColors } from './Pills';
import { SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';
import { contrast, palettes } from './tokens';

function draw(node: ReactElement, scheme: 'dia' | 'noche' = 'dia') {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: false }, node)));
}

describe('Notice', () => {
  it.each(['dia', 'noche'] as const)('en %s, el fondo y el texto son el par pizarra de toneColors, con contraste AA', (scheme) => {
    const look = toneColors(palettes[scheme], 'pizarra');
    const markup = draw(createElement(Notice, { text: 'Vista de mostrador · costo y ganancia ocultos' }), scheme);
    expect(markup).toContain(`"backgroundColor":"${look.back}"`);
    expect(markup).toContain(`"color":"${look.text}"`);
    expect(contrast(look.text, look.back)).toBeGreaterThanOrEqual(4.5);
  });

  it('la acción es un terciario del sistema de 48 con su nombre hablado, y el aviso se anuncia', () => {
    const markup = draw(createElement(Notice, {
      text: 'Vista de mostrador · costo y ganancia ocultos', strong: true,
      action: { label: 'Mostrar', accessibilityLabel: 'Mostrar costo y ganancia', onPress: () => undefined },
    }));
    expect(markup).toContain('aria-live="polite"');
    expect(markup).toMatch(/role="button" aria-label="Mostrar costo y ganancia"/);
    expect(markup).toContain('"minHeight":48');
    expect(markup).toContain('>Mostrar<');
  });
});
