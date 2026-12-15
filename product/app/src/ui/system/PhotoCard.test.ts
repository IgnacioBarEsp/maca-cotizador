// Tarjeta con foto y pestañas (lote 5, P-54): las dos piezas nuevas del sistema para Catálogo.
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('../kit', () => ({ useReducedMotion: () => false }));
vi.mock('../textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => 1 }));

import { PhotoCard, photoView, PHOTO_ASPECT } from './PhotoCard';
import { SystemProvider } from './SystemProvider';
import { tabLook, Tabs } from './Tabs';
import { readable } from './testDoubles';
import { contrast, families, palettes } from './tokens';
import { tonalOf } from './tonal';

function draw(node: ReactElement, scheme: 'dia' | 'noche' = 'dia') {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: false }, node)));
}

describe('PhotoCard', () => {
  const card = (props: Record<string, unknown> = {}) => createElement(PhotoCard, { title: 'Ramo ficticio', figure: 'Desde $520.00', onPress: () => undefined, ...props });

  it('foto 4:5 en la superficie con radio de tarjeta; «Desde» en la letra del texto y el importe en Caslon y figure (P-53)', () => {
    const markup = draw(card({ uri: 'data:image/png;base64,AAAA' }));
    expect(PHOTO_ASPECT).toBe(0.8);
    expect(markup).toContain('src="data:image/png;base64,AAAA"');
    expect(markup).toContain('"aspectRatio":0.8');
    expect(markup).toContain(`"backgroundColor":"${palettes.dia.surface}"`);
    expect(markup).toContain('"borderRadius":16');
    expect(markup).toMatch(/>Desde <span/);
    expect(markup).toMatch(new RegExp(`"fontFamily":"${families.sans}"[^>]*>Desde <`));
    expect(markup).toMatch(new RegExp(`<span[^>]*"fontFamily":"${families.serif}"[^>]*"tabular-nums"[^>]*"color":"${palettes.dia.figure}"[^>]*>\\$520\\.00<`));
    expect(markup).toContain('aria-label="Ramo ficticio, Desde $520.00"');
    expect(markup).not.toMatch(/data-number-of-lines/);
  });

  it('sin foto, «Sin foto» en el mismo 4:5 sobre el tonal y sin dibujo; esperando, el color de esqueleto', () => {
    expect(photoView(null, false)).toBe('sin-foto');
    expect(photoView(null, true)).toBe('esperando');
    expect(photoView('x', true)).toBe('foto');
    const none = draw(card({ uri: null }));
    expect(none).toMatch(new RegExp(`data-testid="sin-foto" data-style="[^>]*"aspectRatio":0.8[^>]*"backgroundColor":"${tonalOf(palettes.dia)}"`));
    expect(none).toContain('>Sin foto<');
    expect(none).not.toMatch(/<svg|<img/);
    const waiting = draw(card({ uri: null, pending: true }));
    expect(waiting).toContain(`"backgroundColor":"${palettes.dia.skeleton}"`);
    expect(waiting).not.toContain('>Sin foto<');
  });

  it('sin cifra dice lo que falta en terracota; en Noche cambia con el tema', () => {
    const markup = draw(card({ figure: null, warning: 'Revisa la receta' }));
    expect(markup).toMatch(new RegExp(`"color":"${palettes.dia.terracota}"[^>]*>Revisa la receta<`));
    expect(draw(card(), 'noche')).toContain(`"backgroundColor":"${palettes.noche.surface}"`);
  });
});

describe('Tabs', () => {
  const tabs = (value: 'ramos' | 'insumos') => createElement(Tabs<'ramos' | 'insumos'>, {
    items: [{ id: 'ramos', label: 'Ramos' }, { id: 'insumos', label: 'Insumos' }], value, onChange: () => undefined, label: 'Vistas del catálogo', barTestID: 'barra',
  });

  it('tablist con tabs de 48; solo la elegida dice aria-selected y lleva la barra en tinta', () => {
    const markup = draw(tabs('insumos'));
    expect(markup).toContain('role="tablist" aria-label="Vistas del catálogo"');
    expect(markup.match(/role="tab"/g)).toHaveLength(2);
    expect(markup).toMatch(/aria-label="Insumos" aria-selected="true"/);
    expect(markup).not.toMatch(/aria-label="Ramos" aria-selected="true"/);
    expect(markup).toContain('"minHeight":48');
    expect(markup).toMatch(new RegExp(`aria-hidden="true" data-testid="barra-insumos" data-style="[^>]*"backgroundColor":"${palettes.dia.ink}"`));
    expect(markup).toMatch(/aria-hidden="true" data-testid="barra-ramos" data-style="[^>]*"backgroundColor":"transparent"/);
  });

  it('solo la elegida entra en el orden de Tab; las demás se alcanzan con las flechas (QA R1 del #414, m3)', () => {
    const markup = draw(tabs('insumos'));
    expect(markup).toMatch(/aria-label="Insumos" aria-selected="true"[^>]*tabindex="0"/i);
    expect(markup).toMatch(/aria-label="Ramos"[^>]*tabindex="-1"/i);
    expect(markup.match(/tabindex="0"/gi)).toHaveLength(1);
  });

  it('la no elegida en meta contrasta 4.5:1 sobre el fondo en Día y Noche', () => {
    for (const scheme of ['dia', 'noche'] as const) {
      const c = palettes[scheme];
      expect(tabLook(c, false).text).toBe(c.meta);
      expect(contrast(c.meta, c.bg), scheme).toBeGreaterThanOrEqual(4.5);
      expect(tabLook(c, true)).toEqual({ text: c.ink, bar: c.ink, strong: true });
    }
  });
});
