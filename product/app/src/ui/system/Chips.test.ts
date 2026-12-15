// Chips elegibles, chips de acción y control segmentado (lote 2, tokens.css §14 y `.proto-seg`).
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

const textScale = vi.hoisted(() => ({ value: 1 }));
vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('../kit', () => ({ useReducedMotion: () => false }));
vi.mock('../textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => textScale.value }));

import { Search } from 'lucide-react-native';
import { ActionChip, Chip, chipLook, Segmented, segmentedStacks, segmentLook } from './Chips';
import { SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';
import { contrast, palettes } from './tokens';

function draw(node: ReactElement, scheme: 'dia' | 'noche' = 'dia') {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: false }, node)));
}

afterEach(() => { textScale.value = 1; });

const SIZES = [{ value: 'chico', label: 'Chico' }, { value: 'mediano', label: 'Mediano' }, { value: 'grande', label: 'Grande' }] as const;
const segmented = () => createElement(Segmented<'chico' | 'mediano' | 'grande'>, { options: SIZES, value: 'mediano', onChange: () => undefined, label: 'Tamaño' });

describe('Chip', () => {
  it('48 de alto, radio 4 de control (P-53, ya no cápsula), relleno tonal con texto tinta de 13 y sin contorno', () => {
    const markup = draw(createElement(Chip, { label: 'Hoy', selected: false, onPress: () => undefined }));
    expect(markup).toContain('"minHeight":48');
    expect(markup).toContain('"borderRadius":4');
    expect(markup).toContain('"backgroundColor":"#EAE3D6"');
    expect(markup).toContain('"color":"#2E4A63"');
    expect(markup).toContain('"fontSize":13');
    expect(markup).not.toMatch(/"border(Width|Color)"/);
  });

  it('elegido: pizarra tenue con palomita y texto pizarra, y el lector oye «seleccionado»', () => {
    const markup = draw(createElement(Chip, { label: 'Hoy', selected: true, onPress: () => undefined }));
    expect(markup).toContain('data-icon="Check"');
    expect(markup).toContain('"backgroundColor":"#E6EDF3"');
    expect(markup).toContain('"color":"#3B5B78"');
    expect(markup).toContain('aria-selected="true"');
    expect(markup).toContain('role="button"');
  });

  it('caso negativo: no elegido no lleva palomita ni estado seleccionado', () => {
    const markup = draw(createElement(Chip, { label: 'Hoy', selected: false, onPress: () => undefined }));
    expect(markup).not.toContain('data-icon="Check"');
    expect(markup).not.toContain('aria-selected');
  });

  it('texto a 4.5:1 elegido y sin elegir, en Día y Noche', () => {
    for (const scheme of ['dia', 'noche'] as const) {
      for (const selected of [true, false]) {
        const look = chipLook(palettes[scheme], selected);
        expect(contrast(look.text, look.background), `${scheme} ${selected}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('no corta su texto', () => {
    expect(draw(createElement(Chip, { label: 'Entregas de mañana por la tarde', selected: true, onPress: () => undefined }))).not.toMatch(/numberOfLines/);
  });
});

describe('ActionChip', () => {
  it('tonal con ícono y nombre, 48 de alto, sin contorno ni color de dinero', () => {
    const markup = draw(createElement(ActionChip, { label: 'Llamar', icon: Search, onPress: () => undefined }));
    expect(markup).toContain('aria-label="Llamar"');
    expect(markup).toContain('data-icon="Search"');
    expect(markup).toContain('"minHeight":48');
    expect(markup).toContain('"backgroundColor":"#EAE3D6"');
    expect(markup).not.toMatch(/"border(Width|Color)"|#755B00|#2F6B4F|#9B2C2C/);
  });
});

describe('Segmented', () => {
  it('grupo de radios con nombre; tres opciones de 48 sobre tonal y sin contorno', () => {
    const markup = draw(segmented());
    expect(markup).toContain('role="radiogroup" aria-label="Tamaño"');
    expect(markup.match(/role="radio"/g)).toHaveLength(3);
    expect(markup.match(/"minHeight":48/g)).toHaveLength(3);
    expect(markup).toContain('"backgroundColor":"#EAE3D6"');
    expect(markup).not.toMatch(/"border(Width|Color)"/);
  });

  it('la elegida va en superficie con palomita y texto pizarra; solo una marcada', () => {
    const markup = draw(segmented());
    expect(markup).toMatch(/aria-label="Mediano" aria-selected="true" aria-checked="true"/);
    expect(markup.match(/aria-checked="true"/g)).toHaveLength(1);
    expect(markup.match(/aria-checked="false"/g)).toHaveLength(2);
    expect(markup.match(/data-icon="Check"/g)).toHaveLength(1);
    expect(markup).toContain('"backgroundColor":"#FFFDF9"');
  });

  it('texto a 4.5:1 elegido y sin elegir, en Día y Noche', () => {
    for (const scheme of ['dia', 'noche'] as const) {
      for (const selected of [true, false]) {
        const look = segmentLook(palettes[scheme], selected);
        expect(contrast(look.text, look.behind), `${scheme} ${selected}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('en fila al 100 %; al 200 % se apila en columna', () => {
    expect(segmentedStacks(1)).toBe(false);
    expect(segmentedStacks(2)).toBe(true);
    expect(draw(segmented())).toContain('"flexDirection":"row"');
    textScale.value = 2;
    const markup = draw(segmented());
    expect(markup).toContain('"flexDirection":"column"');
    expect(markup).toContain('"alignSelf":"stretch"');
  });
});
