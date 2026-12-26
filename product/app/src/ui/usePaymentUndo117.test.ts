import { act, createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { settle, webScreen } from '../test/webDom';
import {
  deferredPaymentScope117,
  deferredPaymentStorageKey117,
  readDeferredPaymentIntents117,
} from '../order/deferredPayment117';
import { usePaymentUndo117 } from './usePaymentUndo117';

let latest: ReturnType<typeof usePaymentUndo117> | null = null;
function Harness() {
  latest = usePaymentUndo117();
  return null;
}

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    key: (index: number) => [...values.keys()][index] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, String(value)); },
    removeItem: (key: string) => { values.delete(key); },
    clear: () => { values.clear(); },
  };
}

const globals = globalThis as Record<string, unknown>;
const previousStorage = globals.localStorage;
const scope = deferredPaymentScope117('u1', 'taller');
const intent = {
  paymentId: 'p1', orderId: 'o1', folio: 'D1-0001', kind: 'void' as const, reason: 'duplicado', at: '2026-12-18T18:00:00Z',
};

const screen = webScreen();

describe('usePaymentUndo117', () => {
  beforeEach(() => {
    latest = null;
    // La intención guardada caduca a los 7 días: el reloj se queda en la fecha de los datos.
    vi.useFakeTimers({ now: new Date(intent.at) });
    globals.localStorage = memoryStorage();
  });
  afterEach(() => {
    vi.useRealTimers();
    globals.localStorage = previousStorage;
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

  it('programar guarda la intención síncrona en localStorage y «Deshacer» la borra', async () => {
    await screen.mount(() => createElement(Harness));
    const work = vi.fn(async () => undefined);
    await act(async () => { latest!.schedule(work, { scope, intent }); });
    expect(readDeferredPaymentIntents117(scope)).toEqual([intent]);
    expect(globalThis.localStorage.getItem(deferredPaymentStorageKey117(scope))).toContain('D1-0001');

    await act(async () => { latest!.undo(); });
    expect(readDeferredPaymentIntents117(scope)).toEqual([]);
    expect(globalThis.localStorage.getItem(deferredPaymentStorageKey117(scope))).toBeNull();
    await act(async () => { vi.advanceTimersByTime(20000); });
    await settle();
    expect(work).not.toHaveBeenCalled();
  });
});
