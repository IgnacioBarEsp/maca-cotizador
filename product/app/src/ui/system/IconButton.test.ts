// Botón de ícono y botón flotante (lote 2, tokens.css `.btn-icono` y §20).
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

const textScale = vi.hoisted(() => ({ value: 1 }));
vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('../kit', () => ({ useReducedMotion: () => false }));
vi.mock('../textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => textScale.value }));

import { Plus, Search } from 'lucide-react-native';
import { Fab, fabCompacts, fabShadow } from './Fab';
import { IconButton, iconButtonColor } from './IconButton';
import { SystemProvider } from './SystemProvider';
import { pressedState, readable } from './testDoubles';
import { contrast, DISABLED_OPACITY, palettes } from './tokens';

function draw(node: ReactElement, scheme: 'dia' | 'noche' = 'dia') {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: false }, node)));
}

afterEach(() => { textScale.value = 1; pressedState.value = false; });

describe('IconButton', () => {
  const button = (props: Record<string, unknown> = {}) => createElement(IconButton, { icon: Search, label: 'Buscar', onPress: () => undefined, ...props });

  it('48 × 48, ícono de 24, sin borde ni relleno en reposo', () => {
    const markup = draw(button());
    expect(markup).toContain('"width":48');
    expect(markup).toContain('"height":48');
    expect(markup).toContain('data-size="24" data-stroke="1.75"');
    expect(markup).toContain('"backgroundColor":"transparent"');
    expect(markup).not.toMatch(/"border(Width|Color)"/);
  });

  it('es un botón con nombre hablado', () => {
    const markup = draw(button());
    expect(markup).toContain('role="button"');
    expect(markup).toContain('aria-label="Buscar"');
  });

  it('al presionar aparece el relleno tonal', () => {
    pressedState.value = true;
    expect(draw(button())).toContain('"backgroundColor":"#EAE3D6"');
  });

  it('caso negativo: deshabilitado (P-53: ícono en offLabel, sin opacidad), sin relleno aunque se presione', () => {
    pressedState.value = true;
    const markup = draw(button({ disabled: true }));
    expect(markup).not.toContain(`"opacity":${DISABLED_OPACITY}`);
    expect(markup).toContain('data-color="#525C66"');
    expect(markup).toContain('aria-disabled="true"');
    expect(markup).not.toContain('#EAE4D8');
  });

  it('tinta y meta contrastan 4.5:1 sobre superficie y fondo en Día y Noche', () => {
    for (const scheme of ['dia', 'noche'] as const) {
      const c = palettes[scheme];
      for (const tone of ['tinta', 'meta'] as const) {
        for (const behind of [c.surface, c.bg]) expect(contrast(iconButtonColor(c, tone), behind), `${scheme} ${tone}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe('Fab', () => {
  const fab = (props: Record<string, unknown> = {}) => createElement(Fab, { icon: Plus, label: 'Nuevo pedido', onPress: () => undefined, ...props });

  it('extendido (P-53): 56 de alto, radio 4, lleno tinta con texto marfil, brillo y sombra baja teñida de tinta', () => {
    const markup = draw(fab());
    expect(markup).toContain('"minHeight":56');
    expect(markup).toContain('"borderRadius":4');
    expect(markup).not.toContain('"borderRadius":9999');
    expect(markup).toContain('"backgroundColor":"#2E4A63"');
    expect(markup).toContain('"color":"#FFFDF9"');
    expect(markup).toContain('"boxShadow":"inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 1px 1px rgba(46, 74, 99, 0.10), 0 2px 4px rgba(46, 74, 99, 0.08)"');
    expect(markup).not.toContain('shadowOpacity');
    // Presionado se queda solo con el brillo.
    expect(fabShadow('dia', true)).toEqual({ boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.14)' });
    expect(markup).toContain('>Nuevo pedido</span>');
    expect(markup).not.toMatch(/"borderWidth"/);
  });

  it('compacto: solo ícono de 56 × 56 que conserva el nombre hablado', () => {
    const markup = draw(fab({ compact: true }));
    expect(markup).toContain('aria-label="Nuevo pedido"');
    expect(markup).toContain('"width":56');
    expect(markup).not.toContain('>Nuevo pedido</span>');
  });

  it('lote 5 (P-54): el texto visible es corto y el nombre hablado dice la acción entera, también compacto', () => {
    const markup = draw(fab({ label: 'Ramo', accessibilityLabel: 'Agregar un ramo' }));
    expect(markup).toContain('aria-label="Agregar un ramo"');
    expect(markup).toContain('>Ramo</span>');
    expect(draw(fab({ label: 'Ramo', accessibilityLabel: 'Agregar un ramo', compact: true }))).toContain('aria-label="Agregar un ramo"');
    // Sin el nombre hablado se oye el visible.
    expect(draw(fab({ label: 'Ramo' }))).toContain('aria-label="Ramo"');
  });

  it('al 200 % se compacta solo; caso negativo: al 100 % no', () => {
    expect(fabCompacts(1)).toBe(false);
    expect(fabCompacts(2)).toBe(true);
    textScale.value = 2;
    expect(draw(fab())).not.toContain('>Nuevo pedido</span>');
    textScale.value = 1;
    expect(draw(fab())).toContain('>Nuevo pedido</span>');
  });

  it('en Noche se invierte (marfil con texto oscuro), sin sombra y con un filete claro de 1 px', () => {
    const markup = draw(fab(), 'noche');
    expect(markup).toContain('"backgroundColor":"#F2ECE1"');
    expect(markup).not.toContain('boxShadow');
    expect(fabShadow('noche')).toEqual({ borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.14)' });
  });

  it('el texto contrasta 4.5:1 en Día y Noche', () => {
    for (const scheme of ['dia', 'noche'] as const) {
      const c = palettes[scheme];
      expect(contrast(c.onPrimary, c.primary), scheme).toBeGreaterThanOrEqual(4.5);
    }
  });
});
