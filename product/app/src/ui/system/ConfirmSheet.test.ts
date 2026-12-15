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

import { ConfirmFooter, ConfirmPanel, ConfirmSheet, createConfirmLock, DELETE_FAILED, useConfirmLock, type ConfirmProps } from './ConfirmSheet';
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

  describe('el bloqueo, sin React (Reemplazo Astra R3, F y X)', () => {
    const settle = () => new Promise((done) => setTimeout(done, 0));

    it('un borrado que salió bien no se repite mientras la hoja sale ni después, hasta reabrirla (F1, F4)', async () => {
      const lock = createConfirmLock(() => undefined);
      lock.openChanged(true);
      const onConfirm = vi.fn(() => Promise.resolve({ ok: true }));
      await expect(lock.confirm(true, onConfirm, false)).resolves.toBe(true);
      expect(lock.confirm(true, onConfirm, false)).toBeNull();
      lock.openChanged(false);
      expect(lock.confirm(false, onConfirm, false)).toBeNull();
      expect(onConfirm).toHaveBeenCalledTimes(1);
      // Al abrirse otra vez acepta de nuevo.
      lock.openChanged(true);
      await expect(lock.confirm(true, onConfirm, false)).resolves.toBe(true);
      expect(onConfirm).toHaveBeenCalledTimes(2);
    });

    it('con la hoja cerrándose no acepta nada y queda bloqueada (F3)', () => {
      const lock = createConfirmLock(() => undefined);
      const onConfirm = vi.fn(() => Promise.resolve(true));
      expect(lock.confirm(false, onConfirm, false)).toBeNull();
      expect(onConfirm).not.toHaveBeenCalled();
      expect(lock.locked(false, false, false)).toBe(true);
      expect(lock.locked(false, false, true)).toBe(false);
    });

    it.each([['null', null], ['false', false], ['rechazo', 'rechazo']])('si falla con %s se libera: la hoja no queda sin salida', async (_name, outcome) => {
      const states: boolean[] = [];
      const lock = createConfirmLock((pending) => states.push(pending));
      lock.openChanged(true);
      const onConfirm = vi.fn(() => (outcome === 'rechazo' ? Promise.reject(new Error('sin red')) : Promise.resolve(outcome)));
      await expect(lock.confirm(true, onConfirm, false)).resolves.toBe(false);
      await settle();
      // «Borrando…» y luego libre: Cancelar, ×, velo, Escape y atrás vuelven.
      expect(states).toEqual([true, false]);
      expect(lock.locked(false, false, true)).toBe(false);
      // Y se puede reintentar.
      expect(lock.confirm(true, onConfirm, false)).not.toBeNull();
      expect(onConfirm).toHaveBeenCalledTimes(2);
    });
  });

  describe('un borrado que falla lo dice (QA PR R4, Z)', () => {
    it('al fallar enciende el error; al reintentar se quita; si vuelve a fallar, vuelve; al salir bien, no', async () => {
      const failed: boolean[] = [];
      const lock = createConfirmLock(() => undefined, (value) => failed.push(value));
      lock.openChanged(true);
      let outcome: unknown = null;
      const onConfirm = () => Promise.resolve(outcome);
      await lock.confirm(true, onConfirm, false);
      expect(failed.at(-1)).toBe(true);
      // El reintento la quita en cuanto empieza.
      const retry = lock.confirm(true, onConfirm, false);
      expect(failed.at(-1)).toBe(false);
      await retry;
      expect(failed.at(-1)).toBe(true);
      outcome = { ok: true };
      await lock.confirm(true, onConfirm, false);
      expect(failed.at(-1)).toBe(false);
    });

    it('al abrirse otra vez, la hoja empieza sin el error de antes', async () => {
      const failed: boolean[] = [];
      const lock = createConfirmLock(() => undefined, (value) => failed.push(value));
      lock.openChanged(true);
      await lock.confirm(true, () => Promise.reject(new Error('sin red')), false);
      expect(failed.at(-1)).toBe(true);
      lock.openChanged(false);
      lock.openChanged(true);
      expect(failed.at(-1)).toBe(false);
    });

    it('la línea va debajo del botón, en terracota y anunciada; no se ve mientras borra', () => {
      const footer = (failed: boolean, locked: boolean) => draw(createElement(ConfirmFooter, { confirmLabel: 'Borrar Ramo Luna', confirm: () => undefined, onCancel: () => undefined, locked, failed }));
      const shown = footer(true, false);
      expect(DELETE_FAILED).toBe('No se pudo borrar. Revisa la conexión e inténtalo otra vez.');
      expect(shown).toContain(DELETE_FAILED);
      expect(shown.indexOf('Borrar Ramo Luna')).toBeLessThan(shown.indexOf(DELETE_FAILED));
      expect(shown.indexOf(DELETE_FAILED)).toBeLessThan(shown.indexOf('Cancelar'));
      expect(shown).toMatch(/data-testid="borrado-fallido"[^>]*aria-live="polite"|aria-live="polite"[^>]*data-testid="borrado-fallido"/);
      expect(footer(true, true)).not.toContain(DELETE_FAILED);
      expect(footer(false, false)).not.toContain(DELETE_FAILED);
    });
  });

  it('cerrada no dibuja nada', () => {
    expect(draw(createElement(ConfirmSheet, { ...props, open: false }))).toBe('');
  });
});
