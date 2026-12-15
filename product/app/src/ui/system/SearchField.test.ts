// Buscador del sistema base (lote 2, E6): 48 de alto, lupa y × de 48 que borra, solo con texto.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const pressables = vi.hoisted(() => [] as { accessibilityLabel?: string; onPress?: () => void }[]);
vi.mock('react-native', async () => {
  const d = (await import('./testDoubles')).reactNativeDouble;
  return { ...d, Pressable: (props: { accessibilityLabel?: string; onPress?: () => void }) => { pressables.push(props); return d.Pressable(props); } };
});
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('../kit', () => ({ useReducedMotion: () => false }));

import { createLabel, SearchCreateRow, showsClear, SystemSearch } from './SearchField';
import { SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';

function draw(value: string, onChangeText: (text: string) => void = () => undefined, scheme: 'dia' | 'noche' = 'dia') {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: false },
    createElement(SystemSearch, { value, onChangeText, placeholder: 'Buscar ramo' }))));
}

beforeEach(() => { pressables.length = 0; });

describe('SystemSearch', () => {
  it('48 de alto, radio 4 (P-53), borde de campo y lupa', () => {
    const markup = draw('');
    expect(markup).toContain('"minHeight":48');
    expect(markup).toContain('"borderRadius":12');
    expect(markup).toContain('"borderColor":"#868B90"');
    expect(markup).toContain('data-icon="Search"');
    expect(markup).toContain('aria-label="Buscar ramo"');
  });

  it('sin texto no hay ×', () => {
    expect(showsClear('')).toBe(false);
    const markup = draw('');
    expect(markup).not.toContain('Borrar búsqueda');
    expect(markup).not.toContain('data-icon="X"');
  });

  it('con texto, la × de 48 borra la búsqueda', () => {
    const calls: string[] = [];
    const markup = draw('Luna', (text) => calls.push(text));
    expect(markup).toContain('aria-label="Borrar búsqueda"');
    expect(markup).toContain('"width":48,"height":48');
    const clear = pressables.find((p) => p.accessibilityLabel === 'Borrar búsqueda');
    clear?.onPress?.();
    expect(calls).toEqual(['']);
  });

  it('en Noche toma el borde de campo y la superficie de Noche', () => {
    const markup = draw('Luna', undefined, 'noche');
    expect(markup).toContain('"backgroundColor":"#1D2630","borderColor":"#6F7E8C","borderWidth":1');
  });

  it('showFocus dibuja borde 2 tinta', () => {
    const markup = readable(renderToStaticMarkup(createElement(SystemProvider, { scheme: 'dia', reducedMotion: false },
      createElement(SystemSearch, { value: '', onChangeText: () => undefined, placeholder: 'Buscar ramo', showFocus: true }))));
    expect(markup).toContain('"borderColor":"#31597D","borderWidth":2');
    expect(draw('')).not.toContain('"borderColor":"#31597D","borderWidth":2');
  });
});

describe('SearchCreateRow · sin resultados', () => {
  it('fila «+ Crear «zzzz»» de 56 con línea inferior, con comillas angulares, no un bloque centrado', () => {
    expect(createLabel(' zzzz ')).toBe('Crear «zzzz»');
    const markup = readable(renderToStaticMarkup(createElement(SystemProvider, { scheme: 'dia', reducedMotion: false },
      createElement(SearchCreateRow, { query: 'zzzz', onPress: () => undefined }))));
    expect(markup).toContain('aria-label="Crear «zzzz»"');
    expect(markup).toContain('data-icon="Plus"');
    expect(markup).toContain('"minHeight":56');
    expect(markup).toContain('"borderBottomWidth":1');
    expect(markup).not.toMatch(/[“”]/);
    expect(markup).not.toContain('"textAlign":"center"');
  });

  it('al 200 % la lupa y la × no se encogen y el texto se queda dentro del campo', () => {
    const markup = readable(renderToStaticMarkup(createElement(SystemProvider, { scheme: 'dia', reducedMotion: false },
      createElement(SystemSearch, { value: 'Luna', onChangeText: () => undefined, placeholder: 'Buscar ramo o insumo' }))));
    expect(markup).toContain('"overflow":"hidden"');
    expect(markup).toContain('"flexShrink":0,"width":48,"height":48');
    expect(markup).toContain('"flex":1,"flexBasis":0,"minWidth":0');
  });
});
