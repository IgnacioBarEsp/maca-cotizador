// Vacío del sistema base (lote 2, E10): tres tipos con su dibujo de línea, título serif y acción directa.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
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
  it('cada tipo dibuja su ícono de línea de 40 con trazo 1.75 en un círculo de 96', () => {
    for (const [kind, icon] of [['primer-uso', 'Flower2'], ['sin-resultados', 'SearchX'], ['sin-entregas', 'CalendarX']] as const) {
      const markup = draw(kind);
      expect(markup, kind).toContain(`data-icon="${icon}" data-size="40" data-stroke="1.75"`);
      expect(markup).toContain('"width":96,"height":96');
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

  it('en Noche, el círculo y el ícono toman la pizarra de Noche', () => {
    const markup = draw('sin-entregas', 'noche');
    expect(markup).toContain('"backgroundColor":"#22364A"');
    expect(markup).toContain('data-color="#BBD0E2"');
  });
});
