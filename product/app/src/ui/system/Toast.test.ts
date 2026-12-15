// Aviso con «Deshacer» del sistema base (lote 2, E7): 5 s de vida, un aviso a la vez y dos variantes.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }) }));
vi.mock('../kit', () => ({ useReducedMotion: () => false }));

import { DEFAULT_VARIANTS, SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';
import { TOAST_LIFE_MS, toastLook, toastQueue, UndoToast } from './Toast';
import { contrast, palettes } from './tokens';

const TEXT = 'Pago de $480.00 anotado · Saldo $0.00';

function draw(props: { variant?: 'A' | 'B'; onUndo?: () => void }, scheme: 'dia' | 'noche' = 'dia', reducedMotion = false) {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion, variants: DEFAULT_VARIANTS,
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

  it('variante A: tinta llena; variante B: superficie alta con línea', () => {
    expect(draw({ variant: 'A' })).toContain('"backgroundColor":"#2E4A63"');
    const b = draw({ variant: 'B' });
    expect(b).toContain('"backgroundColor":"#FFFDF9"');
    expect(b).toContain('"borderColor":"#E3DCD0","borderWidth":1');
  });

  it('en Día y en Noche, texto y «Deshacer» leen a 4.5:1 en ambas variantes', () => {
    for (const scheme of ['dia', 'noche'] as const) {
      for (const variant of ['A', 'B'] as const) {
        const look = toastLook(palettes[scheme], variant);
        expect(contrast(look.text, look.background), `${scheme} ${variant}`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(look.action, look.background), `${scheme} ${variant} acción`).toBeGreaterThanOrEqual(4.5);
      }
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
