// Campo del sistema base (lote 2, E6, E9): etiqueta, borde de campo, foco con halo, error en su sitio e importe.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('../kit', () => ({ useReducedMotion: () => false }));

import { fieldLook, haloOf, SystemField, type SystemFieldProps } from './TextField';
import { SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';
import { contrast, DISABLED_OPACITY, palettes } from './tokens';

function draw(props: Partial<SystemFieldProps>, scheme: 'dia' | 'noche' = 'dia') {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: false },
    createElement(SystemField, { label: 'Importe', value: '480.00', onChangeText: () => undefined, ...props }))));
}

describe('SystemField', () => {
  it('reposo: etiqueta de 13 en meta, caja de superficie, borde 1 de campo y 52 de alto', () => {
    const markup = draw({});
    expect(markup).toContain('>Importe</span>');
    expect(markup).toContain('"fontSize":13');
    expect(markup).toContain('"color":"#56616C"');
    expect(markup).toContain('"minHeight":52');
    expect(markup).toContain('"backgroundColor":"#FFFFFF","borderColor":"#868B90","borderWidth":1');
    expect(markup).toContain('"borderRadius":12');
  });

  it('foco: borde 2 tinta y halo de la tinta al 15 %, en Día y en Noche', () => {
    expect(fieldLook(palettes.dia, { focused: true, error: false, disabled: false })).toMatchObject({ border: '#31597D', borderWidth: 2, halo: 'rgba(49, 89, 125, 0.15)' });
    expect(fieldLook(palettes.noche, { focused: true, error: false, disabled: false })).toMatchObject({ border: '#9DB8D0', borderWidth: 2, halo: haloOf('#9DB8D0') });
  });

  it('sin foco no hay halo', () => {
    expect(fieldLook(palettes.dia, { focused: false, error: false, disabled: false }).halo).toBeNull();
  });

  it('error: borde terracota, mensaje de 13 debajo, anunciado y en el nombre del campo', () => {
    const markup = draw({ error: 'Escribe un importe mayor que cero' });
    expect(markup).toContain('"borderColor":"#9B2C2C","borderWidth":2');
    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain('aria-label="Importe. Escribe un importe mayor que cero"');
    expect(markup).toContain('aria-invalid="true"');
  });

  it('sin error, el input no se marca inválido ni se escribe mensaje', () => {
    const markup = draw({ hint: 'Lo que falta del pedido' });
    expect(markup).not.toContain('aria-invalid');
    expect(markup).not.toContain('aria-live');
    expect(markup).toContain('>Lo que falta del pedido</span>');
  });

  it('importe: «$» fijo, sin «MXN», teclado decimal; la unidad solo cuando hace falta', () => {
    const markup = draw({ prefix: '$' });
    expect(markup).toContain('>$</span>');
    expect(markup).not.toContain('MXN');
    expect(draw({ prefix: '$', suffix: 'c/tallo' })).toContain('>c/tallo</span>');
    expect(markup).toContain('inputMode="decimal"');
  });

  it('deshabilitado: la misma caja al 38 %', () => {
    expect(fieldLook(palettes.dia, { focused: false, error: false, disabled: true }).opacity).toBe(DISABLED_OPACITY);
    expect(draw({ editable: false })).toContain(`"opacity":${DISABLED_OPACITY}`);
  });

  it('solo lectura (un folio) es un dato en tinta, sin caja y sin el 38 %', () => {
    const markup = draw({ label: 'Folio', value: 'D1-0002', readOnly: true });
    expect(markup).toContain('aria-label="Folio: D1-0002"');
    expect(markup).toContain('"color":"#1F2933"');
    expect(markup).not.toContain(`"opacity":${DISABLED_OPACITY}`);
    expect(markup).not.toContain('"borderWidth"');
    expect(markup).not.toContain('<input');
    expect(contrast(palettes.dia.ink, palettes.dia.bg)).toBeGreaterThanOrEqual(4.5);
  });

  it('el borde de campo y el de error se ven a 3:1 sobre la superficie en ambos modos', () => {
    for (const c of [palettes.dia, palettes.noche]) {
      expect(contrast(c.fieldBorder, c.surface)).toBeGreaterThanOrEqual(3);
      expect(contrast(c.terracota, c.surface)).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('SystemField · showFocus', () => {
  it('dibuja el foco para la vitrina sin foco real', () => {
    expect(draw({ showFocus: true })).toContain('"borderColor":"#31597D","borderWidth":2');
    expect(draw({})).not.toContain('"borderColor":"#31597D","borderWidth":2');
  });
});
