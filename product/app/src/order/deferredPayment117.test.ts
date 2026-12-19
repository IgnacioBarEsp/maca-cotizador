import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deferPayment117,
  PAYMENT_UNDO_MS,
  reportDeferredFailure117,
  subscribeDeferredFailures117,
  waitingPayments117,
} from './deferredPayment117';

type Listener = () => void;
function fakeTarget() {
  const listeners: Record<string, Listener[]> = {};
  return {
    listeners,
    visibilityState: 'visible',
    addEventListener(type: string, listener: Listener) { (listeners[type] ??= []).push(listener); },
    removeEventListener(type: string, listener: Listener) { listeners[type] = (listeners[type] ?? []).filter((entry) => entry !== listener); },
    fire(type: string) { for (const listener of [...(listeners[type] ?? [])]) listener(); },
  };
}

const globals = globalThis as Record<string, unknown>;
const previous = { window: globals.window, document: globals.document };
let win = fakeTarget();
let doc = fakeTarget();

describe('deferPayment117 (#550, M2)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    win = fakeTarget();
    doc = fakeTarget();
    globals.window = win;
    globals.document = doc;
  });
  afterEach(() => {
    vi.useRealTimers();
    globals.window = previous.window;
    globals.document = previous.document;
  });

  it('vencer los 8 s escribe una sola vez y deja de escuchar la página', async () => {
    const work = vi.fn(async () => undefined);
    deferPayment117(work);
    expect(waitingPayments117()).toBe(1);
    expect(win.listeners.pagehide).toHaveLength(1);
    expect(doc.listeners.visibilitychange).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(PAYMENT_UNDO_MS - 1);
    expect(work).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(work).toHaveBeenCalledTimes(1);
    expect(work).toHaveBeenCalledWith('timer');
    expect(waitingPayments117()).toBe(0);
    expect(win.listeners.pagehide).toHaveLength(0);
    expect(doc.listeners.visibilitychange).toHaveLength(0);
  });

  it('pagehide encola de inmediato todo lo que espera, una sola vez', async () => {
    const first = vi.fn(async () => undefined);
    const second = vi.fn(async () => undefined);
    deferPayment117(first);
    deferPayment117(second);
    win.fire('pagehide');
    expect(first).toHaveBeenCalledWith('page');
    expect(second).toHaveBeenCalledWith('page');
    await vi.advanceTimersByTimeAsync(PAYMENT_UNDO_MS * 2);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('ocultar la pestaña (visibilitychange hidden) encola; volver a verla antes no hace nada', async () => {
    const work = vi.fn(async () => undefined);
    deferPayment117(work);
    doc.fire('visibilitychange');
    expect(work).not.toHaveBeenCalled();
    doc.visibilityState = 'hidden';
    doc.fire('visibilitychange');
    expect(work).toHaveBeenCalledTimes(1);
    expect(work).toHaveBeenCalledWith('page');
  });

  it('«Deshacer» no escribe nunca, ni al vencer ni al salir de la página', async () => {
    const work = vi.fn(async () => undefined);
    const entry = deferPayment117(work);
    expect(entry.cancel()).toBe(true);
    win.fire('pagehide');
    await vi.advanceTimersByTimeAsync(PAYMENT_UNDO_MS * 2);
    expect(work).not.toHaveBeenCalled();
    expect(entry.cancel()).toBe(false);
    expect(win.listeners.pagehide).toHaveLength(0);
  });

  it('un error de la escritura no rompe la cola y flush la corre una sola vez', async () => {
    const failing = vi.fn(async () => { throw new Error('sin guardar'); });
    const entry = deferPayment117(failing);
    entry.flush();
    entry.flush();
    await vi.advanceTimersByTimeAsync(PAYMENT_UNDO_MS);
    expect(failing).toHaveBeenCalledTimes(1);
    expect(failing).toHaveBeenCalledWith('flush');
    expect(entry.done).toBe(true);
  });

  it('lo no guardado espera a la próxima pantalla de la misma cuenta y taller', () => {
    reportDeferredFailure117('No se anuló el pago de $4.', 'u1\u0002taller');
    const other = vi.fn();
    subscribeDeferredFailures117('u2\u0002taller', other)();
    expect(other).not.toHaveBeenCalled();
    const same = vi.fn();
    const stop = subscribeDeferredFailures117('u1\u0002taller', same);
    expect(same).toHaveBeenCalledWith('No se anuló el pago de $4.');
    reportDeferredFailure117('No se corrigió la fecha del pago de $4.', 'u1\u0002taller');
    expect(same).toHaveBeenCalledTimes(2);
    stop();
    const again = vi.fn();
    subscribeDeferredFailures117('u1\u0002taller', again)();
    expect(again).not.toHaveBeenCalled();
  });
});
