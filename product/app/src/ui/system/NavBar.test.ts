// Barra inferior de navegación (lote 2, tokens.css §19): 64 + área segura, cinco raíces, cápsula activa y punto de aviso.
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => {
  const d = await import('./testDoubles');
  const { cloneElement } = await import('react');
  const base = d.reactNativeDouble.Pressable as (props: Record<string, unknown>) => ReactElement<Record<string, unknown>>;
  return {
    ...d.reactNativeDouble,
    // En la web, `aria-selected` sale de la prop explícita, nunca de accessibilityState.
    Pressable: (props: Record<string, unknown>) => {
      const webSelected = props['aria-selected'];
      return cloneElement(base(props), {
        'aria-selected': typeof webSelected === 'boolean' ? String(webSelected) : undefined,
      });
    },
  };
});
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 24, left: 0, right: 0 }) }));
vi.mock('../kit', () => ({ useReducedMotion: () => false }));
const capped = vi.hoisted(() => vi.fn((size: number, _max: number) => size));
vi.mock('../textScale', () => ({ cappedSize: capped }));

import { Check, Flower2, Inbox, Plus, Search } from 'lucide-react-native';
import { dotColor, NAV_LABEL_MAX_SCALE, NavBar, navItemLook, navSpoken, type NavItem } from './NavBar';
import { SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';
import { contrast, palettes } from './tokens';

const ITEMS: NavItem[] = [
  { key: 'hoy', label: 'Hoy', icon: Inbox },
  { key: 'pedidos', label: 'Pedidos', icon: Check, dot: 'ocre' },
  { key: 'catalogo', label: 'Catálogo', icon: Flower2 },
  { key: 'clientes', label: 'Clientes', icon: Search, dot: 'terracota' },
  { key: 'mas', label: 'Más', icon: Plus },
];

function draw(node: ReactElement, scheme: 'dia' | 'noche' = 'dia') {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: false }, node)));
}

const bar = (active = 'pedidos') => createElement(NavBar, { items: ITEMS, active, onSelect: () => undefined });

describe('NavBar', () => {
  it('mide 64 más el área segura, con línea superior y sin contorno', () => {
    const markup = draw(bar());
    expect(markup).toContain('"minHeight":88');
    expect(markup).toContain('"paddingBottom":28');
    expect(markup).toContain('"borderTopWidth":1');
    expect(markup).not.toMatch(/"borderWidth"/);
  });

  it('es una lista de pestañas: cinco con rol tab y solo la activa seleccionada', () => {
    const markup = draw(bar());
    expect(markup).toContain('role="tablist"');
    expect(markup.match(/role="tab"/g)).toHaveLength(5);
    expect(markup.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(markup).toMatch(/aria-label="Pedidos, con aviso" aria-selected="true"/);
  });

  it('rol, activa e inactiva: pestañas con aria-selected true solo en la activa y false en las demás', () => {
    const markup = draw(bar());
    expect(markup.match(/role="tab"/g)).toHaveLength(5);
    expect(markup).toMatch(/aria-label="Pedidos, con aviso" aria-selected="true"/);
    expect(markup).toMatch(/aria-label="Hoy" aria-selected="false"/);
  });

  it('íconos Lucide de 24 con trazo 1.75 y etiquetas de 13', () => {
    const markup = draw(bar());
    expect(markup.match(/data-size="24" data-stroke="1.75"/g)).toHaveLength(5);
    expect(markup).toContain('"fontSize":13');
    expect(markup).not.toMatch(/"fontSize":(1[0-2]|[0-9])[,}]/);
  });

  it('la activa pone el ícono en una cápsula pizarra tenue y la etiqueta en tinta seminegrita', () => {
    expect(navItemLook(palettes.dia, true)).toEqual({ capsule: '#E6EDF3', icon: '#1F2933', label: '#1F2933', weight: 'semibold' });
    const markup = draw(bar());
    expect(markup.match(/"backgroundColor":"#E6EDF3"/g)).toHaveLength(1);
    expect(markup).toContain('>Pedidos</span>');
  });

  it('caso negativo: las inactivas no llevan cápsula ni seminegrita', () => {
    expect(navItemLook(palettes.dia, false)).toEqual({ capsule: 'transparent', icon: '#56616C', label: '#56616C', weight: 'regular' });
  });

  it('punto de aviso ocre o terracota, y el lector lo dice', () => {
    const markup = draw(bar());
    expect(markup).toContain('data-testid="aviso-ocre"');
    expect(markup).toContain('data-testid="aviso-terracota"');
    expect(dotColor(palettes.dia, 'ocre')).toBe('#755B00');
    expect(dotColor(palettes.dia, 'terracota')).toBe('#9B2C2C');
    expect(navSpoken(ITEMS[3]!)).toBe('Clientes, con un problema');
    expect(navSpoken(ITEMS[0]!)).toBe('Hoy');
  });

  it('etiquetas a 4.5:1 sobre la superficie en Día y en Noche (también sobre la cápsula)', () => {
    for (const scheme of ['dia', 'noche'] as const) {
      const c = palettes[scheme];
      for (const active of [true, false]) {
        expect(contrast(navItemLook(c, active).label, c.surface), `${scheme} ${active}`).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrast(c.ink, c.pizarraSoft), `${scheme} ícono en cápsula`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('las etiquetas no tienen límite de líneas: al 200 % parten en lugar de salirse', () => {
    const markup = draw(bar());
    expect(markup).not.toMatch(/numberOfLines/);
    expect(markup).toContain('"flexShrink":1');
    expect(markup).toContain('"flexBasis":0');
  });

  it('la etiqueta tiene tope (no crece) y cada raíz deja 2 px por lado: al 200 % no se tocan (Fable R2, ajuste 3)', () => {
    capped.mockClear();
    const markup = draw(bar());
    expect(NAV_LABEL_MAX_SCALE).toBe(1);
    expect(capped).toHaveBeenCalledWith(13, NAV_LABEL_MAX_SCALE);
    expect(capped.mock.calls.every(([, max]) => max === NAV_LABEL_MAX_SCALE)).toBe(true);
    expect(markup).toContain('"paddingHorizontal":2');
  });
});
