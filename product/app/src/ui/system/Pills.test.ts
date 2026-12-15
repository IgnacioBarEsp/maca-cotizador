// Píldoras de estado y de dinero, indicador de guardado y pie de acción (lote 2: E3, E4, E5, E13).
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const textScale = vi.hoisted(() => ({ value: 1 }));
vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 24, left: 0, right: 0 }) }));
vi.mock('../kit', () => ({ useReducedMotion: () => false }));
vi.mock('../textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => textScale.value }));

import { ActionFooter, footerStacks } from './ActionFooter';
import { MoneyPill, moneyPill, ORDER_STATES, StatusPill, statusTone, toneColors } from './Pills';
import { SaveIndicator, saveIndicatorLook } from './SaveIndicator';
import { DEFAULT_VARIANTS, SystemProvider, type Variants } from './SystemProvider';
import { readable } from './testDoubles';
import { contrast, palettes } from './tokens';

function draw(node: ReactElement, scheme: 'dia' | 'noche' = 'dia', variants: Variants = DEFAULT_VARIANTS) {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, variants, reducedMotion: false }, node)));
}

describe('píldoras', () => {
  it('los seis estados del vocabulario de Fable, con su nombre hablado', () => {
    expect(ORDER_STATES).toEqual(['Apartado', 'En preparación', 'Listo', 'En camino', 'Entregado', 'Cancelado']);
    expect(draw(createElement(StatusPill, { state: 'En camino' }))).toContain('aria-label="Estado: En camino"');
  });

  it('variante A colorea por familia; B deja todo en pizarra salvo Cancelado', () => {
    expect(['Listo', 'Entregado'].map((s) => statusTone(s as never, 'A'))).toEqual(['salvia', 'salvia']);
    expect(statusTone('Apartado', 'A')).toBe('pizarra');
    expect(statusTone('Entregado', 'B')).toBe('pizarra');
    expect(statusTone('Cancelado', 'B')).toBe('terracota');
  });

  it('el dinero va aparte y con formato $1,040.00', () => {
    expect(moneyPill({ kind: 'falta', cents: 48000 })).toEqual({ text: 'Falta $480.00', tone: 'ocre' });
    expect(moneyPill({ kind: 'falta', cents: 104000 }).text).toBe('Falta $1,040.00');
    expect(moneyPill({ kind: 'pagado' })).toEqual({ text: 'Pagado', tone: 'salvia' });
    expect(moneyPill({ kind: 'sin-anticipo' })).toEqual({ text: 'Sin anticipo', tone: 'ocre' });
    expect(draw(createElement(MoneyPill, { money: { kind: 'falta', cents: 48000 } }))).toContain('>Falta $480.00</span>');
  });

  it('ningún estado es dinero: «Falta anticipo» no es un estado', () => {
    expect(ORDER_STATES as readonly string[]).not.toContain('Falta anticipo');
    expect(ORDER_STATES as readonly string[]).not.toContain('Pagado');
  });

  it('cada tono lee a 4.5:1 en Día y en Noche', () => {
    for (const scheme of ['dia', 'noche'] as const) {
      for (const tone of ['pizarra', 'salvia', 'ocre', 'terracota', 'neutro'] as const) {
        const { text, back } = toneColors(palettes[scheme], tone);
        expect(contrast(text, back), `${scheme} ${tone}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('en Noche usa los semánticos de Noche', () => {
    expect(draw(createElement(MoneyPill, { money: { kind: 'pagado' } }), 'noche')).toContain('"backgroundColor":"#1C3A2C"');
  });
});

describe('indicador de guardado', () => {
  it('tres estados, cada uno con su tono', () => {
    expect(saveIndicatorLook({ kind: 'guardado' })).toMatchObject({ text: 'Guardado', tone: 'salvia' });
    expect(saveIndicatorLook({ kind: 'sin-conexion', local: 2 })).toMatchObject({ text: 'Sin conexión · 2 solo aquí', tone: 'ocre' });
    expect(saveIndicatorLook({ kind: 'por-resolver', count: 3 })).toMatchObject({ text: '3 por resolver', tone: 'terracota' });
  });

  it('sin red nunca dice «Guardado»', () => {
    expect(saveIndicatorLook({ kind: 'sin-conexion', local: 0 }).text).not.toContain('Guardado');
    expect(saveIndicatorLook({ kind: 'sin-conexion', local: 0 }).text).toBe('Sin conexión');
  });

  it('es un botón de 48 que dice a dónde lleva; A con punto, B con ícono', () => {
    const a = draw(createElement(SaveIndicator, { state: { kind: 'por-resolver', count: 3 }, onPress: () => undefined }));
    expect(a).toContain('aria-label="3 por resolver. Abrir Guardado y avisos"');
    expect(a).toContain('"minHeight":48');
    expect(a).toContain('"backgroundColor":"#F6E3E0"');
    expect(a).not.toContain('data-icon');
    const b = draw(createElement(SaveIndicator, { state: { kind: 'sin-conexion', local: 2 }, onPress: () => undefined }), 'dia', { ...DEFAULT_VARIANTS, saveIndicator: 'B' });
    expect(b).toContain('data-icon="CloudOff"');
    expect(b).not.toContain('"backgroundColor":"#FBF0D0"');
  });
});

describe('pie de acción', () => {
  const footer = () => createElement(ActionFooter, { label: 'Falta', figure: '$480.00', action: { label: 'Cobrar', onPress: () => undefined } });

  it('superficie con línea superior, 72 de alto más el área segura y un solo botón lleno', () => {
    textScale.value = 1;
    const markup = draw(footer());
    expect(markup).toContain('"minHeight":72');
    expect(markup).toContain('"borderTopWidth":1');
    expect(markup).toContain('"paddingBottom":36');
    expect(markup).toContain('aria-label="Falta $480.00"');
    expect(markup.match(/role="button"/g)).toHaveLength(1);
    expect(markup).toContain('"flexDirection":"row"');
  });

  it('al 200 % apila la cifra arriba del botón', () => {
    expect(footerStacks(1)).toBe(false);
    expect(footerStacks(2)).toBe(true);
    textScale.value = 2;
    const markup = draw(footer());
    expect(markup).toContain('"flexDirection":"column"');
    textScale.value = 1;
  });

  it('el botón del pie siempre es primario, aunque se pida otro nivel', () => {
    const markup = draw(createElement(ActionFooter, { action: { label: 'Cobrar', level: 'terciario', onPress: () => undefined } }));
    expect(markup).toContain('"backgroundColor":"#2E4A63"');
  });
});
