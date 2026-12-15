// P-53, ronda 9 (5A + 5B): el papel con luz y la profundidad solo en lo que flota (Día con sombras teñidas de tinta;
// Noche sin sombras, con su superficie y filete). Lo dibujado se lee como HTML con su estilo aplanado.
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('react-native-svg', async () => (await import('./testDoubles')).svgDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
vi.mock('../kit', () => ({ useReducedMotion: () => false }));
vi.mock('../textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => 1, cappedSize: (size: number) => size }));
vi.mock('./paperGrain', () => ({ PAPER_GRAIN: 7 }));

import { Inbox } from 'lucide-react-native';
import { ActionFooter } from './ActionFooter';
import { SystemButton } from './Button';
import { NavBar } from './NavBar';
import { Paper } from './Paper';
import { SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';
import { buttonShadow, contrast, floatShadow, palettes, SHADOWS, shadowTransition } from './tokens';

function draw(node: ReactElement, scheme: 'dia' | 'noche' = 'dia', reduced = false) {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: reduced }, node)));
}

describe('Paper (5A)', () => {
  it('degradado vertical de paperTop a paperBottom, grano fijo que se repite, todo oculto al lector', () => {
    const markup = draw(createElement(Paper, { testID: 'pagina' }, 'contenido'));
    expect(markup).toContain('"backgroundColor":"#F0EADF"');
    expect(markup).toMatch(/<stop offset="0" stop-color="#F9F6F0"><\/stop><stop offset="1" stop-color="#F0EADF">/);
    expect(markup).toMatch(/<linearGradient id="(papel-[^"]+)" x1="0" y1="0" x2="0" y2="1">[\s\S]*fill="url\(#\1\)"/);
    expect(markup).toMatch(/<img[^>]*data-testid="papel-grano"[^>]*data-resize="repeat"/);
    // Caso negativo medido en Edge: sin ancho y alto explícitos, react-native-web dejaba el grano en un solo cuadro de 128.
    expect(markup).toMatch(/data-testid="papel-grano" data-style="\{[^>]*"width":"100%","height":"100%"\}"/);
    expect(markup).toMatch(/aria-hidden="true"[^>]*>[\s\S]*papel-grano/);
    expect(markup).toContain('contenido');
  });

  it('en Noche, el mismo papel en sus tonos oscuros', () => {
    const markup = draw(createElement(Paper, null), 'noche');
    expect(markup).toContain('"backgroundColor":"#12171D"');
    expect(markup).toMatch(/stop-color="#161D25"[\s\S]*stop-color="#12171D"/);
  });

  it('todo texto se lee a 4.5:1 sobre los dos extremos del papel, en Día y en Noche', () => {
    for (const scheme of ['dia', 'noche'] as const) {
      const c = palettes[scheme];
      for (const paper of [c.paperTop, c.paperBottom]) {
        for (const [name, ink] of Object.entries({ ink: c.ink, meta: c.meta, figure: c.figure, ocre: c.ocre, salvia: c.salvia, terracota: c.terracota, link: c.link })) {
          expect(contrast(ink, paper), `${scheme} ${name} sobre ${paper}`).toBeGreaterThanOrEqual(4.5);
        }
        // El filete con significado (4B) se ve a 3:1.
        expect(contrast(c.rule, paper), `${scheme} filete`).toBeGreaterThanOrEqual(3);
      }
    }
  });
});

describe('Profundidad (5B): solo en lo que flota, solo de Día', () => {
  it('una sola luz desde arriba: sombras teñidas de tinta, nunca negras; en Noche, ninguna', () => {
    for (const shadow of Object.values(SHADOWS)) expect(shadow).not.toMatch(/rgba\(0, 0, 0/);
    expect(floatShadow('dia', 'media')).toEqual({ boxShadow: '0 -4px 12px rgba(46, 74, 99, 0.06)' });
    expect(floatShadow('noche', 'alta')).toEqual({});
  });

  it('botón lleno: brillo y sombra baja; presionado, solo brillo; apagado, secundario, terciario y Noche, sin sombra', () => {
    expect(buttonShadow('dia', 'primario', false, false)).toEqual({ boxShadow: SHADOWS.boton });
    expect(buttonShadow('dia', 'primario', false, true)).toEqual({ boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.14)' });
    expect(buttonShadow('dia', 'primario', true, false)).toEqual({});
    expect(buttonShadow('dia', 'secundario', false, false)).toEqual({});
    expect(buttonShadow('dia', 'terciario', false, false)).toEqual({});
    expect(buttonShadow('noche', 'primario', false, false)).toEqual({});
    const markup = draw(createElement(SystemButton, { label: 'Cobrar', onPress: () => undefined }));
    expect(markup).toContain(`"boxShadow":"${SHADOWS.boton}"`);
    expect(markup).toContain('"transitionProperty":"box-shadow","transitionDuration":"120ms"');
    const off = draw(createElement(SystemButton, { label: 'Cobrar', onPress: () => undefined, disabled: true, reason: 'Falta la fecha' }));
    expect(off).not.toContain('boxShadow');
  });

  it('con «Reducir movimiento», la sombra cambia sin transición', () => {
    expect(shadowTransition(true, true)).toEqual({});
    // En Android no existe la transición de estilos: la sombra cambia de golpe, como la escala de 90 ms la acompaña.
    expect(shadowTransition(false, false)).toEqual({});
    const markup = draw(createElement(SystemButton, { label: 'Cobrar', onPress: () => undefined }), 'dia', true);
    expect(markup).not.toContain('transitionDuration');
  });

  it('la barra y el pie llevan la sombra media en Día y solo su superficie con filete en Noche', () => {
    const nav = (scheme: 'dia' | 'noche') => draw(createElement(NavBar, { items: [{ key: 'hoy', label: 'Hoy', icon: Inbox }], active: 'hoy', onSelect: () => undefined }), scheme);
    const footer = (scheme: 'dia' | 'noche') => draw(createElement(ActionFooter, { label: 'Falta', figure: '$480.00', action: { label: 'Cobrar', onPress: () => undefined } }), scheme);
    for (const markup of [nav('dia'), footer('dia')]) expect(markup).toContain(`"boxShadow":"${SHADOWS.media}"`);
    for (const markup of [nav('noche'), footer('noche')]) {
      expect(markup).not.toContain(SHADOWS.media);
      expect(markup).toContain('"borderTopColor":"#33404D"');
    }
    // El pie dibujado en línea (vitrina) no flota: sin sombra.
    const inline = draw(createElement(ActionFooter, { figure: '$1.00', inline: true, action: { label: 'Ver', onPress: () => undefined } }));
    expect(inline).not.toContain(SHADOWS.media);
  });
});
