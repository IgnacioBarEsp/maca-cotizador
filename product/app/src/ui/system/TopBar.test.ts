// Barra superior del sistema (lote 4): una sola para el editor, la tarjeta y apartar, con sus piezas al mismo centro.
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

const textScale = vi.hoisted(() => ({ value: 1 }));
vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble([...d.LUCIDE_NAMES, 'ChevronLeft']); });
vi.mock('../kit', () => ({ useReducedMotion: () => false }));
vi.mock('../textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => textScale.value }));

import { SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';
import { TopBar } from './TopBar';

function draw(node: ReactElement) {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme: 'dia', reducedMotion: false }, node)));
}

afterEach(() => { textScale.value = 1; });

describe('TopBar', () => {
  const bar = (props: Record<string, unknown> = {}) => createElement(TopBar, {
    testID: 'barra', backLabel: 'Cotización', onBack: () => undefined, title: 'Por responder',
    trailing: createElement('button', { 'aria-label': 'Acciones' }), ...props,
  });

  it('«‹» va al centro de la barra, como el título y la acción (QA y Fable, 8 a 9 px de desfase)', () => {
    const markup = draw(bar());
    expect(markup).toContain('aria-label="Regresar a Cotización"');
    expect(markup).toMatch(/<h\d[^>]*>Por responder<|role="header"[^>]*>Por responder</);
    // El botón en línea se pega arriba por sí solo; en la barra, su envoltura pide el centro.
    expect(markup).toMatch(/"alignSelf":"center"[^>]*>[\s\S]*?Regresar a Cotización/);
    expect(markup).not.toMatch(/"alignSelf":"flex-start"[^>]*>[\s\S]*?Regresar a Cotización/);
    expect(markup).toContain('"minHeight":64');
  });

  it('sin acción a la derecha guarda su hueco de 48, para que el título no se corra', () => {
    expect(draw(bar({ trailing: undefined }))).toContain('"width":48');
  });

  it('al 200 % puede bajar de renglón; a 100 % se queda en uno', () => {
    expect(draw(bar())).toContain('"flexWrap":"nowrap"');
    textScale.value = 2;
    expect(draw(bar())).toContain('"flexWrap":"wrap"');
  });
});
