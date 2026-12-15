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
      secondary: secondary ? { label: 'Cargar desde Excel', onPress: noop } : undefined,
    }))));
}

describe('EmptyState', () => {
  it('el moño de la marca va solo en el primer uso; ningún vacío lleva íconos de línea', () => {
    const first = draw('primer-uso');
    expect(first).toContain('vacio-primer-uso');
    expect(first).toContain('data-svg="moño"');
    const day = draw('sin-entregas');
    expect(day).toContain('vacio-sin-entregas');
    expect(day).not.toContain('data-svg="moño"');
    for (const markup of [first, day]) expect(markup).not.toContain('data-icon=');
  });

  it('título serif de 20, frase de 15 en meta y botón directo', () => {
    const markup = draw('primer-uso');
    expect(markup).toContain('role="header"');
    expect(markup).toContain('"fontFamily":"LibreCaslonText_400Regular","fontSize":20');
    expect(markup).toContain('>Agregar mi primer ramo</span>');
    expect(markup).toContain('role="button"');
  });

  it('primer uso con segunda salida: «Cargar desde Excel» como terciario', () => {
    const markup = draw('primer-uso', 'dia', true);
    expect(markup).toContain('>Cargar desde Excel</span>');
    expect((markup.match(/role="button"/g) ?? []).length).toBe(2);
  });

  it('sin segunda acción solo hay un botón', () => {
    expect((draw('sin-entregas').match(/role="button"/g) ?? []).length).toBe(1);
  });

  it('el moño toma el dorado de marca de cada tema', () => {
    expect(draw('primer-uso', 'dia')).toContain('stroke="#C9A227"');
    const noche = draw('primer-uso', 'noche');
    expect(noche).toContain('stroke="#E7C873"');
    expect(noche).not.toContain('stroke="#C9A227"');
  });
});
