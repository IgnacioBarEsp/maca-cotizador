// Pestañas de Pedidos (#425): en fila al 100 %; en columna desde LARGE_TEXT para que los tres nombres quepan a 360 px.
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('../kit', () => ({ useReducedMotion: () => false }));

import { Tabs } from './Tabs';
import { SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';

function draw(node: ReactElement, scheme: 'dia' | 'noche' = 'dia') {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: false }, node)));
}

afterEach(() => { vi.restoreAllMocks(); });

const ITEMS = [
  { id: 'entregar', label: 'Por entregar' },
  { id: 'cotizaciones', label: 'Cotizaciones' },
  { id: 'entregados', label: 'Entregados' },
] as const;

const pedidosTabs = (stack?: boolean) => createElement(Tabs<'entregar' | 'cotizaciones' | 'entregados'>, {
  items: ITEMS, value: 'entregar', onChange: () => undefined, label: 'Vistas de Pedidos', stack,
});

function expectIntact(markup: string) {
  expect(markup).toContain('role="tablist" aria-label="Vistas de Pedidos"');
  expect(markup.match(/role="tab"/g)).toHaveLength(3);
  expect(markup.match(/"minHeight":48/g)).toHaveLength(3);
  for (const label of ['Por entregar', 'Cotizaciones', 'Entregados']) expect(markup).toContain(label);
  expect(markup.match(/aria-selected="true"/g)).toHaveLength(1);
  expect(markup).toMatch(/aria-label="Por entregar"[^>]*aria-selected="true"/);
  expect(markup).not.toMatch(/numberOfLines/);
}

describe('Tabs', () => {
  it('en fila al 100 %, con los tres nombres completos, 48 de alto, tablist/tab y selección intactos', () => {
    const markup = draw(pedidosTabs());
    expectIntact(markup);
    expect(markup).toContain('"flexDirection":"row"');
  });

  it('en columna desde LARGE_TEXT, conservando los tres nombres completos, 48 de alto, tablist/tab y selección', () => {
    const markup = draw(pedidosTabs(true));
    expectIntact(markup);
    expect(markup).toContain('"flexDirection":"column"');
    expect(markup).toContain('"alignSelf":"stretch"');
  });
});
