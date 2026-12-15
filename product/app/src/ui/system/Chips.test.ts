// Chips elegibles, chips de acción y control segmentado (lote 2, tokens.css §14 y `.proto-seg`).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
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
import { ActionChip, Chip, chipLook, isAmount, Segmented, segmentedStacks, segmentLook } from './Chips';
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

describe('Chip · variantes del lote 4 (P-50)', () => {
  it('«radio» con detalle: nombre en Libre Franklin 600 y precio en Caslon y `figure` (P-53, 3A y §2.10), 52 de alto, el lector oye nombre y precio', () => {
    const markup = draw(createElement(Chip, { role: 'radio', label: 'Al 69 %', detail: '$720.00', selected: true, onPress: () => undefined }));
    expect(markup).toContain('role="radio" aria-label="Al 69 %, $720.00" aria-checked="true"');
    expect(markup).toContain('"minHeight":52');
    expect(markup).toMatch(/"fontFamily":"LibreFranklin_600SemiBold"[^>]*>Al 69 %</);
    expect(markup).toMatch(new RegExp(`"fontFamily":"LibreCaslonText_400Regular"[^>]*"fontVariant":\\["tabular-nums"\\][^>]*"color":"${palettes.dia.figure}"\\}">\\$720\\.00<`));
    expect(markup).toContain('data-icon="Check"');
    // Un detalle que no es importe (las horas de un turno) sigue en la letra del chip.
    const shift = draw(createElement(Chip, { role: 'radio', label: 'Mañana', detail: '9:00 a 13:00', selected: false, onPress: () => undefined }));
    expect(shift).not.toContain('LibreCaslon');
    expect(isAmount('$720.00')).toBe(true);
    expect(isAmount('-$40.00')).toBe(true);
    expect(isAmount('$1,040')).toBe(true);
    expect(isAmount('9:00 a 13:00')).toBe(false);
    expect(isAmount('Al 69 %')).toBe(false);
    expect(isAmount('Falta $480.00')).toBe(false);
  });

  it('«switch» con ícono propio en lugar de la palomita, y apagado con la opacidad del sistema', () => {
    const on = draw(createElement(Chip, { role: 'switch', icon: Search, label: 'Mostrador activo', selected: true, onPress: () => undefined }));
    expect(on).toContain('role="switch" aria-label="Mostrador activo" aria-checked="true"');
    expect(on).toContain('data-icon="Search"');
    expect(on).not.toContain('data-icon="Check"');
    const off = draw(createElement(Chip, { label: 'Hoy', selected: false, disabled: true, onPress: () => undefined }));
    expect(off).toContain('"opacity":0.38');
    expect(off).toContain('aria-disabled="true"');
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
    // F2 (QA #410, n4): la etiqueta del segmento va en 500, no en 600.
    // Tres segmentos y el nombre del grupo («Tamaño»), todos en 500.
    expect(markup.match(/"fontFamily":"LibreFranklin_500Medium"/g)).toHaveLength(4);
    expect(markup).not.toContain('LibreFranklin_600SemiBold');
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

describe('estado en la web', () => {
  // react-native-web 0.21 no traduce accessibilityState a aria-* (solo lee aria-*); el doble de pruebas sí lo traduce,
  // así que esto se revisa en la fuente: sin aria-checked, un radio o un interruptor no dicen en la web si están marcados.
  it.each([
    ['Chips.tsx', /'aria-checked': selected/],
    ['Chips.tsx', /accessibilityRole="radio"[^>]*aria-checked=\{selected\}/],
    ['Switch.tsx', /aria-checked=\{value\}/],
  ])('%s pasa aria-checked junto a accessibilityState', (file, pattern) => {
    expect(readFileSync(join(__dirname, file), 'utf8')).toMatch(pattern);
  });
});
