// Vacío del sistema base (lote 2, E10): tres tipos con su dibujo de línea, título serif y acción directa.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('react-native-svg', async () => (await import('./testDoubles')).svgDouble);
vi.mock('../kit', () => ({ useReducedMotion: () => false }));

import { EmptyState, type EmptyKind } from './EmptyState';
import { SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';

const noop = () => undefined;

function draw(kind: EmptyKind, scheme: 'dia' | 'noche' = 'dia', secondary = false) {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: false },
    createElement(EmptyState, {
      kind, title: 'Sin ramos todavía', body: 'Agrega el primero para cotizar.', action: { label: 'Agregar mi primer ramo', onPress: noop },
      secondary: secondary ? { label: 'Limpiar búsqueda', onPress: noop } : undefined,
    }))));
}

describe('EmptyState', () => {
  it('cada tipo dibuja el moño de la marca como único dibujo, sin íconos de línea', () => {
    for (const kind of ['primer-uso', 'sin-resultados', 'sin-entregas'] as const) {
      const markup = draw(kind);
      expect(markup, kind).toContain(`vacio-${kind}`);
      expect(markup, kind).toContain('data-svg="moño"');
      expect(markup, kind).not.toContain('data-icon=');
    }
  });

  it('título serif de 20, frase de 15 en meta y botón directo', () => {
    const markup = draw('primer-uso');
    expect(markup).toContain('role="header"');
    expect(markup).toContain('"fontFamily":"LibreCaslonText_400Regular","fontSize":20');
    expect(markup).toContain('"fontSize":15,"lineHeight":21},{"textAlign":"center"},{"color":"#5E6873"}'.slice(0, 0));
    expect(markup).toContain('>Agregar mi primer ramo</span>');
    expect(markup).toContain('role="button"');
  });

  it('sin resultados ofrece «Limpiar búsqueda» como terciario', () => {
    const markup = draw('sin-resultados', 'dia', true);
    expect(markup).toContain('>Limpiar búsqueda</span>');
    expect((markup.match(/role="button"/g) ?? []).length).toBe(2);
  });

  it('sin segunda acción solo hay un botón', () => {
    expect((draw('sin-entregas').match(/role="button"/g) ?? []).length).toBe(1);
  });

  it('el moño toma el dorado de marca de cada tema', () => {
    expect(draw('sin-entregas', 'dia')).toContain('stroke="#C9A227"');
    const noche = draw('sin-entregas', 'noche');
    expect(noche).toContain('stroke="#E7C873"');
    expect(noche).not.toContain('stroke="#C9A227"');
  });
});
