// Interruptor del sistema base (lote 4, P-50; tokens.css `.switch-btn`): pista de 52 × 32 con bola de 26 en una zona de
// 48, nombre visible a la izquierda y estado hablado. Lo usa «Precios de temporada» en el editor de cotización.
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('../kit', () => ({ useReducedMotion: () => false }));

import { SystemProvider } from './SystemProvider';
import { SystemSwitch, switchLook } from './Switch';
import { readable } from './testDoubles';
import { contrast, DISABLED_OPACITY, heights, palettes } from './tokens';

function draw(node: ReactElement, scheme: 'dia' | 'noche' = 'dia') {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: false }, node)));
}

const toggle = (props: Record<string, unknown> = {}) => createElement(SystemSwitch, {
  label: 'Precios de temporada', value: false, onChange: () => undefined, ...props,
});

describe('SystemSwitch', () => {
  it('es un interruptor con su nombre y su estado, en una zona de 48', () => {
    const off = draw(toggle());
    expect(off).toContain('role="switch"');
    expect(off).toContain('aria-label="Precios de temporada"');
    expect(off).toContain('aria-checked="false"');
    expect(off).toContain(`"minHeight":${heights.touch}`);
    expect(draw(toggle({ value: true }))).toContain('aria-checked="true"');
  });

  it('con divider lleva el divisor fino de ListRow y alto de fila; sin él, ninguno (P-54)', () => {
    const divided = draw(toggle({ divider: true }));
    expect(divided).toContain('"borderBottomWidth":1');
    expect(divided).toContain(`"borderBottomColor":"${palettes.dia.line}"`);
    expect(divided).toContain(`"minHeight":${heights.row}`);
    expect(draw(toggle())).not.toContain('borderBottomWidth');
  });

  it('pista de 52 × 32 y bola de 26; encendido, la bola pasa 20 a la derecha', () => {
    const off = draw(toggle());
    expect(off).toContain('"width":52,"height":32');
    expect(off).toContain('"width":26,"height":26');
    expect(off).toContain('"translateX":0');
    expect(draw(toggle({ value: true }))).toContain('"translateX":20');
  });

  it('apagado: pista en el borde de campo; encendido: en el primario, también en Noche', () => {
    expect(switchLook(palettes.dia, false)).toEqual({ track: palettes.dia.fieldBorder, knob: palettes.dia.surface });
    expect(switchLook(palettes.dia, true)).toEqual({ track: palettes.dia.primary, knob: palettes.dia.onPrimary });
    expect(switchLook(palettes.noche, false)).toEqual({ track: palettes.noche.fieldBorder, knob: palettes.noche.ink });
    expect(switchLook(palettes.noche, true)).toEqual({ track: palettes.noche.primary, knob: palettes.noche.onPrimary });
  });

  it('la pista y la bola se distinguen a 3:1 sobre la superficie en Día y Noche', () => {
    for (const scheme of ['dia', 'noche'] as const) {
      const c = palettes[scheme];
      for (const on of [false, true]) {
        const look = switchLook(c, on);
        expect(contrast(look.track, c.surface), `${scheme} ${on} pista`).toBeGreaterThanOrEqual(3);
        expect(contrast(look.knob, look.track), `${scheme} ${on} bola`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('caso negativo: apagado del todo queda al 38 % y no responde', () => {
    const markup = draw(toggle({ disabled: true }));
    expect(markup).toContain('aria-disabled="true"');
    expect(markup).toContain(`"opacity":${DISABLED_OPACITY}`);
    expect(draw(toggle())).not.toContain('aria-disabled="true"');
  });
});
