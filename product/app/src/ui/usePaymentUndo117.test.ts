import { act, createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { settle, webScreen } from '../test/webDom';
import { usePaymentUndo117 } from './usePaymentUndo117';

let latest: ReturnType<typeof usePaymentUndo117> | null = null;
function Harness() {
  latest = usePaymentUndo117();
  return null;
}

const screen = webScreen();

describe('usePaymentUndo117', () => {
  beforeEach(() => {
    latest = null;
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('Deshacer cancela el pago sin escribir nada', async () => {
    await screen.mount(() => createElement(Harness));
    const work = vi.fn(async () => undefined);
    await act(async () => { latest!.schedule(work); });
    expect(latest!.pending).toBe(true);
    expect(work).not.toHaveBeenCalled();

    await act(async () => { latest!.undo(); });
    expect(latest!.pending).toBe(false);
    await act(async () => { vi.advanceTimersByTime(8000); });
    await settle();
    expect(work).not.toHaveBeenCalled();
  });

  it('vencer el plazo encola una sola vez', async () => {
    await screen.mount(() => createElement(Harness));
    const work = vi.fn(async () => undefined);
    await act(async () => { latest!.schedule(work); });
    await act(async () => { vi.advanceTimersByTime(7999); });
    expect(work).not.toHaveBeenCalled();

    await act(async () => { vi.advanceTimersByTime(1); });
    await settle();
    expect(work).toHaveBeenCalledTimes(1);
    expect(work).toHaveBeenCalledWith(false);
    expect(latest!.pending).toBe(false);

    await act(async () => { vi.advanceTimersByTime(20000); });
    await settle();
    expect(work).toHaveBeenCalledTimes(1);
  });

  it('desmontar con el aviso abierto encola una sola vez', async () => {
    await screen.mount(() => createElement(Harness));
    const work = vi.fn(async () => undefined);
    await act(async () => { latest!.schedule(work); });
    await screen.unmount();
    await settle();
    expect(work).toHaveBeenCalledTimes(1);
    expect(work).toHaveBeenCalledWith(true);
  });

  it('salir de la pantalla (flush) encola una sola vez y cancela el temporizador', async () => {
    await screen.mount(() => createElement(Harness));
    const work = vi.fn(async () => undefined);
    await act(async () => { latest!.schedule(work); });
    await act(async () => { latest!.flush(); });
    await settle();
    expect(work).toHaveBeenCalledTimes(1);
    expect(work).toHaveBeenCalledWith(true);
    await act(async () => { vi.advanceTimersByTime(20000); });
    await settle();
    expect(work).toHaveBeenCalledTimes(1);
  });
});
