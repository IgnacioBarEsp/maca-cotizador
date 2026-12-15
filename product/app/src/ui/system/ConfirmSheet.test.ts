// Confirmación destructiva del sistema base (lote 2, E7): pregunta, consecuencia y exactamente dos salidas.
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', async () => (await import('./testDoubles')).reactNativeDouble);
vi.mock('react-native-reanimated', async () => (await import('./testDoubles')).reanimatedDouble);
vi.mock('lucide-react-native', async () => { const d = await import('./testDoubles'); return d.lucideDouble(d.LUCIDE_NAMES); });
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }) }));
vi.mock('../kit', () => ({ useReducedMotion: () => false }));
vi.mock('../sheet', () => ({
  Modal: ({ visible, children }: { visible: boolean; children: ReactNode }) => visible ? createElement('section', { role: 'dialog' }, children) : null,
  KeyboardRoom: ({ children }: { children: ReactNode }) => children,
}));

import { ConfirmPanel, ConfirmSheet, useConfirmLock, type ConfirmProps } from './ConfirmSheet';
import { SystemProvider } from './SystemProvider';
import { readable, styleOf } from './testDoubles';

const props: ConfirmProps = {
  question: '¿Borrar Ramo Luna?',
  consequence: 'Se borra el ramo. Sus 2 cotizaciones enviadas conservan el precio.',
  confirmLabel: 'Borrar Ramo Luna',
  onConfirm: () => undefined,
  onCancel: () => undefined,
};

function raw(node: ReturnType<typeof createElement>, scheme: 'dia' | 'noche' = 'dia') {
  return renderToStaticMarkup(createElement(SystemProvider, { scheme, reducedMotion: false, children: node }));
}

function draw(node: ReturnType<typeof createElement>, scheme: 'dia' | 'noche' = 'dia') {
  return readable(raw(node, scheme));
}

/** Los botones de salida: todo botón menos la × y el velo, que solo cierran. */
function exits(markup: string): string[] {
  return [...markup.matchAll(/<button role="button" aria-label="([^"]+)"/g)].map((m) => m[1]!).filter((name) => name !== 'Cerrar');
}

describe('ConfirmSheet', () => {
  it('la pregunta es el título y la consecuencia va debajo', () => {
    const markup = draw(createElement(ConfirmSheet, { ...props, open: true }));
    expect(markup).toContain('<section role="dialog">');
    expect(markup).toContain('>¿Borrar Ramo Luna?</span>');
    expect(markup).toContain('Sus 2 cotizaciones enviadas conservan el precio.');
  });

  it('exactamente dos salidas: verbo y objeto en terracota lleno, y «Cancelar»', () => {
    const markup = raw(createElement(ConfirmPanel, props));
    expect(exits(markup)).toEqual(['Borrar Ramo Luna', 'Cancelar']);
    expect(styleOf(markup, 'Borrar Ramo Luna')).toMatchObject({ backgroundColor: '#9B2C2C' });
    expect(styleOf(markup, 'Cancelar')).toMatchObject({ backgroundColor: 'transparent', minHeight: 48 });
  });

  it('en Noche el destructivo lleno es #F0988E con texto oscuro', () => {
    const markup = raw(createElement(ConfirmPanel, props), 'noche');
    expect(styleOf(markup, 'Borrar Ramo Luna')).toMatchObject({ backgroundColor: '#F0988E' });
    expect(readable(markup)).toContain('"color":"#141A21"');
  });

  it('mientras borra, el botón dice «Borrando…» y «Cancelar» queda apagado', () => {
    const markup = draw(createElement(ConfirmPanel, { ...props, busy: true }));
    expect(markup).toContain('aria-label="Borrando…"');
    expect(markup).toMatch(/aria-label="Cancelar" aria-disabled="true"/);
  });

  it('mientras borra, tampoco cierran la × ni el velo: un solo bloqueo para todas las salidas (Astra #401, Major 2)', () => {
    const markup = draw(createElement(ConfirmPanel, { ...props, busy: true }));
    const closes = markup.match(/aria-label="Cerrar"[^>]*/g) ?? [];
    expect(closes.length).toBeGreaterThan(0);
    for (const close of closes) expect(close).toContain('aria-disabled="true"');
    const idle = draw(createElement(ConfirmPanel, props));
    expect(idle.match(/aria-label="Cerrar"[^>]*/)?.[0]).not.toContain('aria-disabled="true"');
  });

  it('mientras la hoja sale (open falso) el botón sigue bloqueado: «Borrando…» y sin salidas (Astra R2, F)', () => {
    const Probe = ({ open }: { open: boolean }) => {
      const { locked } = useConfirmLock(props.onConfirm, false, open);
      return createElement('i', null, locked ? 'bloqueada' : 'libre');
    };
    expect(renderToStaticMarkup(createElement(Probe, { open: false }))).toContain('bloqueada');
    expect(renderToStaticMarkup(createElement(Probe, { open: true }))).toContain('libre');
  });

  it('cerrada no dibuja nada', () => {
    expect(draw(createElement(ConfirmSheet, { ...props, open: false }))).toBe('');
  });
});
