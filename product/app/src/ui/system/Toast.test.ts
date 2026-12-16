// Aviso con «Deshacer» del sistema base (lote 2, E7): 5 s de vida, un aviso a la vez, tinta llena (A).
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }) }));
vi.mock('../kit', () => ({ useReducedMotion: () => false }));
const textScale = vi.hoisted(() => ({ value: 1 }));
vi.mock('../textScale', () => ({ LARGE_TEXT: 1.5, useTextScale: () => textScale.value }));

import { SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';
import { TOAST_ROOM } from '../catalogView';
import { TOAST_LIFE_MS, TOAST_MAX_CHARS, toastBottom, toastCopyFits, toastLook, toastQueue, UndoToast } from './Toast';
import { contrast, palettes, SHADOWS } from './tokens';

const TEXT = 'Pago de $480.00 anotado · Saldo $0.00';

function draw(props: { text?: string; onUndo?: () => void }, scheme: 'dia' | 'noche' = 'dia', reducedMotion = false) {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion,
    children: createElement(UndoToast, { text: TEXT, onUndo: () => undefined, ...props }) })));
}

describe('UndoToast', () => {
  it('dice qué pasó y ofrece «Deshacer» con zona de 48 y nombre completo', () => {
    const markup = draw({});
    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain(`>${TEXT}</span>`);
    expect(markup).toContain(`aria-label="Deshacer: ${TEXT}"`);
    expect(markup).toMatch(/"minHeight":48,"minWidth":48/);
  });

  it('tinta llena, sin contorno ni superficie blanca', () => {
    const markup = draw({});
    expect(markup).toContain('"backgroundColor":"#1F2933"');
    expect(markup).not.toContain('"backgroundColor":"#FFFFFF"');
    expect(markup).not.toContain('"borderWidth":1');
  });

  it('QA #412, m1: sombra media teñida de tinta en Día, ninguna en Noche, nunca negra', () => {
    const day = draw({});
    expect(day).toContain(`"boxShadow":"${SHADOWS.media}"`);
    const night = draw({}, 'noche');
    expect(night).not.toContain('boxShadow');
    for (const markup of [day, night]) expect(markup).not.toMatch(/shadowColor|"elevation"|rgba\(0, 0, 0/);
  });

  it('mensaje largo: el texto parte en dos renglones y «Deshacer» se queda a la derecha, sin renglón propio', () => {
    const markup = draw({ text: 'Ramo Luna archivado con sus 2 cotizaciones enviadas y la nota de entrega' });
    expect(markup).not.toContain('"flexWrap":"wrap"');
    expect(markup).toMatch(/"flex":1,"minWidth":0/);
    expect(markup).toMatch(/"flexShrink":0,"minHeight":48/);
  });

  it('nunca trunca: sin límite de líneas ni «…», y el texto se escribe para dos renglones (Fable R2, ajuste 2)', () => {
    const markup = draw({ text: 'Ramo Luna archivado con 2 cotizaciones' });
    expect(markup).not.toMatch(/data-number-of-lines|numberOfLines|-webkit-line-clamp|text-overflow|"overflow":"hidden"/);
    // También con el texto largo que Fable vio cortado, y al 200 %.
    for (const scale of [1, 2]) {
      textScale.value = scale;
      expect(draw({ text: 'Ramo Luna archivado con sus 2 cotizaciones enviadas' }), String(scale)).not.toMatch(/data-number-of-lines/);
    }
    textScale.value = 1;
    expect(toastCopyFits('Ramo Luna archivado con 2 cotizaciones')).toBe(true);
    expect(toastCopyFits('Pago de $480.00 anotado · Saldo $0.00')).toBe(true);
    // El que Fable vio cortado con «…» y una tercera línea asomando.
    expect(toastCopyFits('Ramo Luna archivado con sus 2 cotizaciones enviadas')).toBe(false);
    expect(TOAST_MAX_CHARS).toBe(44);
    // Catálogo usa su propia copia para decidir entre aviso breve y línea en la lista.
    expect(TOAST_ROOM).toBe(TOAST_MAX_CHARS);
  });

  it('en Día y en Noche, texto y «Deshacer» leen a 4.5:1', () => {
    for (const scheme of ['dia', 'noche'] as const) {
      const look = toastLook(palettes[scheme]);
      expect(contrast(look.text, look.background), scheme).toBeGreaterThanOrEqual(4.5);
      expect(contrast(look.action, look.background), `${scheme} acción`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('sin «Deshacer» posible no dibuja el botón', () => {
    const markup = readable(renderToStaticMarkup(createElement(SystemProvider, { reducedMotion: false, children: createElement(UndoToast, { text: 'Ramo Luna archivado' }) })));
    expect(markup).not.toContain('Deshacer');
  });
});

describe('toastQueue', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('dura 5 s y luego desaparece', () => {
    const seen: (string | null)[] = [];
    const queue = toastQueue((toast) => seen.push(toast?.text ?? null));
    queue.show({ text: TEXT });
    vi.advanceTimersByTime(TOAST_LIFE_MS - 1);
    expect(seen).toEqual([TEXT]);
    vi.advanceTimersByTime(1);
    expect(seen).toEqual([TEXT, null]);
    expect(TOAST_LIFE_MS).toBe(5000);
  });

  it('«Deshacer» llama a onUndo una vez y lo quita', () => {
    const undo = vi.fn();
    const seen: (string | null)[] = [];
    const queue = toastQueue((toast) => seen.push(toast?.text ?? null));
    const id = queue.show({ text: TEXT, onUndo: undo });
    queue.undo(id);
    queue.undo(id);
    expect(undo).toHaveBeenCalledTimes(1);
    expect(seen).toEqual([TEXT, null]);
    vi.advanceTimersByTime(TOAST_LIFE_MS);
    expect(seen).toEqual([TEXT, null]);
  });

  it('un aviso nuevo reemplaza al anterior y reinicia los 5 s; el viejo ya no se puede deshacer', () => {
    const undo = vi.fn();
    const seen: (string | null)[] = [];
    const queue = toastQueue((toast) => seen.push(toast?.text ?? null));
    const first = queue.show({ text: 'Ramo Luna archivado', onUndo: undo });
    vi.advanceTimersByTime(4000);
    queue.show({ text: TEXT });
    queue.undo(first);
    expect(undo).not.toHaveBeenCalled();
    vi.advanceTimersByTime(4000);
    expect(seen).toEqual(['Ramo Luna archivado', TEXT]);
    vi.advanceTimersByTime(1000);
    expect(seen).toEqual(['Ramo Luna archivado', TEXT, null]);
  });
});

describe('el aviso no tapa lo fijo abajo (Astra #401, Major 3)', () => {
  it('sin pie ni barra flota 16 sobre el área segura', () => {
    expect(toastBottom(24, {})).toBe(40);
  });

  it('con pie de acción flota 8 por encima de su alto medido, área segura incluida', () => {
    // Pie de 72 + 24 de área segura = 96 → el aviso empieza en 104.
    expect(toastBottom(24, { pie: 96 })).toBe(104);
    // Al 200 % el pie apilado mide más y el aviso sube con él.
    expect(toastBottom(24, { pie: 180 })).toBe(188);
  });

  it('con pie y barra a la vez manda el más alto; al liberar su lugar vuelve a bajar', () => {
    expect(toastBottom(24, { pie: 96, barra: 88 })).toBe(104);
    expect(toastBottom(0, { barra: 64 })).toBe(72);
  });
});
