// P-53, ronda 9 (5A + 5B): el papel con luz y la profundidad solo en lo que flota (Día con sombras teñidas de tinta;
// Noche sin sombras, con su superficie y filete). Lo dibujado se lee como HTML con su estilo aplanado.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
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
import { grainOn, Paper } from './Paper';
import { SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';
import { buttonShadow, contrast, floatShadow, palettes, SHADOWS, shadowTransition } from './tokens';

function draw(node: ReactElement, scheme: 'dia' | 'noche' = 'dia', reduced = false) {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: reduced }, node)));
}

/** El papel con el píxel más oscuro del grano encima: gris #808080 con alfa 13/255. */
function overGrain(hex: string): string {
  const alpha = 13 / 255;
  const mix = (at: number) => Math.round(parseInt(hex.slice(at, at + 2), 16) * (1 - alpha) + 128 * alpha);
  return '#' + [1, 3, 5].map((at) => mix(at).toString(16).padStart(2, '0')).join('');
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
    // QA #412, m5 (P4): la capa del papel no atrapa los toques.
    expect(markup).toMatch(/<div aria-hidden="true"[^>]*data-pointer-events="none"/);
    expect(markup).toContain('contenido');
  });

  it('el grano solo en la web: Android lleva el degradado hasta medirlo en un teléfono (QA #412, m4)', () => {
    expect(grainOn('web')).toBe(true);
    expect(grainOn('android')).toBe(false);
    expect(grainOn('ios')).toBe(false);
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
      // QA #412, m2: meta también sobre el relleno tonal y sobre el píxel más oscuro del grano (gris 128 al 13/255).
      expect(contrast(c.meta, c.tonal), `${scheme} meta sobre tonal`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(c.meta, overGrain(c.paperBottom)), `${scheme} meta sobre el grano`).toBeGreaterThanOrEqual(4.5);
    }
    // Caso negativo: el meta anterior no llegaba sobre el tonal.
    expect(contrast('#5E6873', palettes.dia.tonal)).toBeLessThan(4.5);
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

/**
 * QA #412, m5: lo que la vista estática no alcanza (el estado presionado vive en `useState`) se fija en la fuente, con un
 * caso negativo por regla. Q1 y C1: el editor, la tarjeta y «Apartar» van sobre el papel. B1 y B3: el botón presionado
 * pasa su estado a la sombra, y la caja de la sombra lleva el radio del botón. A2: el flotante también.
 */
describe('Papel y profundidad en su uso (QA #412, m5)', () => {
  const source = (name: string) => readFileSync(join(__dirname, name), 'utf8');
  function depthViolations(read: (name: string) => string): string[] {
    const found: string[] = [];
    for (const file of ['../QuoteFlow.tsx', '../QuoteShareScreen.tsx', '../OrderWizard.tsx']) {
      if (!/<Paper style=\{styles\.page\}>/.test(read(file))) found.push(`sin papel en ${file}`);
    }
    const button = read('Button.tsx');
    if (!button.includes('buttonShadow(scheme, level, disabled, pressed && !off)')) found.push('botón presionado sin su sombra');
    if (!/shadowBox: \{ borderRadius: radii\.button \}/.test(button)) found.push('sombra del botón sin radio');
    const fab = read('Fab.tsx');
    if (!fab.includes('fabShadow(scheme, pressed)') || !fab.includes('onPressIn={() => setPressed(true)}')) found.push('flotante sin presionado');
    return found;
  }

  it('el editor, la tarjeta y «Apartar» van sobre el papel; botón y flotante pasan su presionado a la sombra', () => {
    expect(depthViolations(source)).toEqual([]);
  });

  it('casos negativos: cada regla ve su regresión', () => {
    const mutated = (file: string, before: string, after: string) => (name: string) => {
      const text = source(name);
      if (name !== file) return text;
      expect(text).toContain(before);
      return text.replace(before, after);
    };
    for (const [file, before, after, rule] of [
      ['../QuoteFlow.tsx', '<Paper style={styles.page}>', '<View style={styles.page}>', 'sin papel en ../QuoteFlow.tsx'],
      ['../QuoteShareScreen.tsx', '<Paper style={styles.page}>', '<View style={styles.page}>', 'sin papel en ../QuoteShareScreen.tsx'],
      ['../OrderWizard.tsx', '<Paper style={styles.page}>', '<View style={styles.page}>', 'sin papel en ../OrderWizard.tsx'],
      ['Button.tsx', 'pressed && !off)', 'false)', 'botón presionado sin su sombra'],
      ['Button.tsx', 'shadowBox: { borderRadius: radii.button }', 'shadowBox: {}', 'sombra del botón sin radio'],
      ['Fab.tsx', 'fabShadow(scheme, pressed)', 'fabShadow(scheme)', 'flotante sin presionado'],
    ] as const) {
      expect(depthViolations(mutated(file, before, after))).toContain(rule);
    }
  });
});
