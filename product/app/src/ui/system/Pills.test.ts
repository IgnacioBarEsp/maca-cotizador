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

import { ActionFooter, footerFigureColor, footerMoney, footerStacks } from './ActionFooter';
import { MoneyLabel, moneyLook, ORDER_STATES, StatusPill, StatusRow, statusTone, toneColors } from './Pills';
import { SaveIndicator, saveIndicatorLook } from './SaveIndicator';
import { SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';
import { contrast, palettes } from './tokens';

function draw(node: ReactElement, scheme: 'dia' | 'noche' = 'dia') {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: false }, node)));
}

describe('estado y dinero (veredicto §3, regla 1)', () => {
  it('los seis estados del vocabulario de Fable, con su nombre hablado', () => {
    expect(ORDER_STATES).toEqual(['Apartado', 'En preparación', 'Listo', 'En camino', 'Entregado', 'Cancelado']);
    expect(draw(createElement(StatusPill, { state: 'En camino' }))).toContain('aria-label="Estado: En camino"');
  });

  it('el estado va siempre en pizarra; solo Cancelado, que es excepción, en terracota', () => {
    for (const state of ORDER_STATES.filter((s) => s !== 'Cancelado')) expect(statusTone(state), state).toBe('pizarra');
    expect(statusTone('Cancelado')).toBe('terracota');
    const listo = draw(createElement(StatusPill, { state: 'Listo' }));
    expect(listo).toContain('"backgroundColor":"#E6EDF3"');
    expect(listo).not.toContain('#E3EFE6');
  });

  it('el dinero es texto con color, con formato $1,040.00; «Sin anticipo» es la única píldora', () => {
    expect(moneyLook({ kind: 'falta', cents: 48000 })).toEqual({ text: 'Falta $480.00', tone: 'ocre', pill: false });
    expect(moneyLook({ kind: 'falta', cents: 104000 }).text).toBe('Falta $1,040.00');
    expect(moneyLook({ kind: 'pagado' })).toEqual({ text: 'Pagado', tone: 'salvia', pill: false });
    expect(moneyLook({ kind: 'sin-anticipo' })).toEqual({ text: 'Sin anticipo', tone: 'ocre', pill: true });
    const falta = draw(createElement(MoneyLabel, { money: { kind: 'falta', cents: 48000 } }));
    expect(falta).toContain('>Falta $480.00</span>');
    expect(falta).toContain('"color":"#755B00"');
    expect(falta).not.toContain('backgroundColor');
    expect(draw(createElement(MoneyLabel, { money: { kind: 'sin-anticipo' } }))).toContain('"backgroundColor":"#FBF0D0"');
  });

  it('ningún estado es dinero: «Falta anticipo» y «Pagado» no son estados', () => {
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
    expect(draw(createElement(StatusPill, { state: 'En camino' }), 'noche')).toContain('"backgroundColor":"#22364A"');
  });

  it('la fila de estado sustituye al riel: «Estado», la píldora y un chevrón, 56 de alto con línea inferior', () => {
    const row = draw(createElement(StatusRow, { state: 'En camino', onPress: () => undefined }));
    expect(row).toContain('aria-label="Estado: En camino. Cambiar estado"');
    expect(row).toContain('"minHeight":56');
    expect(row).toContain('"borderBottomWidth":1');
    expect(row).toContain('data-icon="ChevronRight"');
    expect(row).not.toMatch(/"borderWidth"/);
  });
});

describe('indicador de guardado (veredicto §3, regla 3)', () => {
  it('cuatro estados, cada uno con su tono', () => {
    expect(saveIndicatorLook({ kind: 'guardado' })).toMatchObject({ text: 'Guardado', tone: 'salvia', filled: false });
    expect(saveIndicatorLook({ kind: 'sin-conexion', local: 2 })).toMatchObject({ text: 'Sin conexión · 2 solo aquí', tone: 'ocre', filled: true });
    expect(saveIndicatorLook({ kind: 'por-resolver', count: 3 })).toMatchObject({ text: '3 por resolver', tone: 'terracota', filled: true });
  });

  it('con red y registros sin enviar: «Por guardar · N solo aquí» en ocre, nunca «Guardado»', () => {
    expect(saveIndicatorLook({ kind: 'por-guardar', local: 2 })).toMatchObject({ text: 'Por guardar · 2 solo aquí', tone: 'ocre', filled: true });
    const markup = draw(createElement(SaveIndicator, { state: { kind: 'por-guardar', local: 2 }, onPress: () => undefined }));
    expect(markup).toContain('"backgroundColor":"#FBF0D0"');
    expect(markup).not.toContain('>Guardado<');
  });

  it('píldora de 32 con zona táctil de 48 × 48; el texto puede partir en dos renglones', () => {
    const markup = draw(createElement(SaveIndicator, { state: { kind: 'sin-conexion', local: 2 }, onPress: () => undefined }));
    expect(markup).toContain('"minHeight":48,"minWidth":48');
    expect(markup).toContain('"minHeight":32');
    expect(markup).toContain('"flexShrink":1,"minWidth":0');
  });

  it('sin red nunca dice «Guardado»', () => {
    expect(saveIndicatorLook({ kind: 'sin-conexion', local: 0 }).text).toBe('Sin conexión');
  });

  it('«Guardado» es palomita salvia y texto meta, sin relleno', () => {
    const ok = draw(createElement(SaveIndicator, { state: { kind: 'guardado' }, onPress: () => undefined }));
    expect(ok).toContain('data-icon="Check"');
    expect(ok).toContain('data-color="#2F6B4F"');
    expect(ok).toContain('"color":"#5E6873"');
    expect(ok).not.toContain('backgroundColor');
  });

  it('ocre y terracota llevan relleno; es un botón de 48 que dice a dónde lleva', () => {
    const bad = draw(createElement(SaveIndicator, { state: { kind: 'por-resolver', count: 3 }, onPress: () => undefined }));
    expect(bad).toContain('aria-label="3 por resolver. Abrir Guardado y avisos"');
    expect(bad).toContain('"minHeight":48');
    expect(bad).toContain('"backgroundColor":"#F6E3E0"');
    expect(draw(createElement(SaveIndicator, { state: { kind: 'sin-conexion', local: 2 }, onPress: () => undefined }))).toContain('"backgroundColor":"#FBF0D0"');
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

  it('la cifra toma el color del dinero: «Falta» ocre, «Pagado» salvia, «Total» en tinta', () => {
    textScale.value = 1;
    expect(footerMoney('Falta')).toBe('falta');
    expect(footerMoney('Pagado')).toBe('pagado');
    expect(footerMoney('Total')).toBe('total');
    expect(footerMoney('Total', 'falta')).toBe('falta');
    expect(draw(footer())).toContain('"color":"#755B00"');
    const pagado = draw(createElement(ActionFooter, { label: 'Pagado', figure: '$520.00', action: { label: 'Marcar entregado', onPress: () => undefined } }));
    expect(pagado).toContain('"color":"#2F6B4F"');
    for (const scheme of ['dia', 'noche'] as const) {
      const c = palettes[scheme];
      expect(contrast(footerFigureColor(c, 'falta'), c.surface), scheme).toBeGreaterThanOrEqual(4.5);
      expect(contrast(footerFigureColor(c, 'pagado'), c.surface), scheme).toBeGreaterThanOrEqual(4.5);
      expect(footerFigureColor(c, 'total')).toBe(c.ink);
    }
  });

  it('se apila si la etiqueta del botón no cabe en un renglón junto a la cifra', () => {
    // 360 de pie: quedan 320; resumen 84 + 16 + botón 150 + 40 = 290 cabe; con botón de 190 ya no.
    expect(footerStacks(1, { bar: 360, button: 150, summary: 84 })).toBe(false);
    expect(footerStacks(1, { bar: 360, button: 190, summary: 84 })).toBe(true);
    expect(footerStacks(1, { bar: 360, button: 260, summary: 0 })).toBe(false);
    expect(footerStacks(1, null)).toBe(false);
  });

  it('el botón del pie siempre es primario, aunque se pida otro nivel', () => {
    const markup = draw(createElement(ActionFooter, { action: { label: 'Cobrar', level: 'terciario', onPress: () => undefined } }));
    expect(markup).toContain('"backgroundColor":"#2E4A63"');
  });
});
