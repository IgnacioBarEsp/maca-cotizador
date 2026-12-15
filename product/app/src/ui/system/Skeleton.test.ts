// Esqueleto del sistema base (lote 2, E10): espera 300 ms, filas de 72 y tarjetas 4:5, brillo o pulso, quieto al reducir.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('../kit', () => ({ useReducedMotion: () => false }));

import { SkeletonBody, SkeletonRows, skeletonMotion, startSkeletonGate } from './Skeleton';
import { DEFAULT_VARIANTS, SystemProvider } from './SystemProvider';
import { readable } from './testDoubles';

function draw(node: ReturnType<typeof createElement>, { scheme = 'dia' as 'dia' | 'noche', reduced = false, skeleton = 'A' as 'A' | 'B' } = {}) {
  return readable(renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: reduced, variants: { ...DEFAULT_VARIANTS, skeleton } }, node)));
}

afterEach(() => { vi.useRealTimers(); });

describe('Skeleton', () => {
  it('no aparece antes de 300 ms y sí después', () => {
    vi.useFakeTimers();
    const show = vi.fn();
    startSkeletonGate(true, 300, show);
    vi.advanceTimersByTime(299);
    expect(show).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(show).toHaveBeenCalledOnce();
  });

  it('una carga que termina antes no lo enseña nunca', () => {
    vi.useFakeTimers();
    const show = vi.fn();
    const cancel = startSkeletonGate(true, 300, show);
    vi.advanceTimersByTime(200);
    cancel();
    vi.advanceTimersByTime(500);
    expect(show).not.toHaveBeenCalled();
    startSkeletonGate(false, 300, show);
    vi.advanceTimersByTime(500);
    expect(show).not.toHaveBeenCalled();
  });

  it('en el primer cuadro SkeletonRows no dibuja nada', () => {
    expect(draw(createElement(SkeletonRows, { count: 3, kind: 'fila', active: true }))).toBe('');
  });

  it('filas de pedido de 72 con hora de 52, decorativas, bajo un «Cargando»', () => {
    const markup = draw(createElement(SkeletonBody, { count: 4, kind: 'fila' }));
    expect((markup.match(/data-testid="esqueleto-fila"/g) ?? []).length).toBe(4);
    expect(markup).toContain('"height":72');
    expect(markup).toContain('"width":52');
    expect(markup).toContain('role="progressbar" aria-label="Cargando"');
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toContain('"backgroundColor":"#EAE4D8"');
  });

  it('tarjetas con foto 4:5 y el tono de esqueleto de Noche', () => {
    const markup = draw(createElement(SkeletonBody, { count: 2, kind: 'tarjeta' }), { scheme: 'noche' });
    expect((markup.match(/data-testid="esqueleto-tarjeta"/g) ?? []).length).toBe(2);
    expect(markup).toContain(`"aspectRatio":${4 / 5}`);
    expect(markup).toContain('"backgroundColor":"#27323E"');
  });

  it('A brilla, B pulsa y con «Reducir movimiento» se queda quieto', () => {
    expect(skeletonMotion('A', false)).toBe('brillo');
    expect(skeletonMotion('B', false)).toBe('pulso');
    expect(skeletonMotion('A', true)).toBe('quieto');
    expect(skeletonMotion('B', true)).toBe('quieto');
    expect(draw(createElement(SkeletonBody, { count: 1, kind: 'fila' }))).toContain('"position":"absolute"');
    expect(draw(createElement(SkeletonBody, { count: 1, kind: 'fila' }), { reduced: true })).not.toContain('"position":"absolute"');
  });
});
