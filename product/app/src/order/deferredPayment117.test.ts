import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearDeferredPaymentIntents117,
  deferPayment117,
  DEFERRED_PAYMENT_TTL_MS,
  deferredPaymentScope117,
  deferredPaymentStorageKey117,
  PAYMENT_UNDO_MS,
  readDeferredPaymentIntents117,
  removeDeferredPaymentIntent117,
  saveDeferredPaymentIntent117,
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
const previous = { window: globals.window, document: globals.document, localStorage: globals.localStorage };
let win = fakeTarget();
let doc = fakeTarget();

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

describe('deferPayment117 (#550, M2)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T18:00:00Z'));
    win = fakeTarget();
    doc = fakeTarget();
    globals.window = win;
    globals.document = doc;
    globals.localStorage = memoryStorage();
  });
  afterEach(() => {
    vi.useRealTimers();
    globals.window = previous.window;
    globals.document = previous.document;
    globals.localStorage = previous.localStorage;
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

  it('la intención guarda solo ids y datos no personales en una llave por cuenta y taller', () => {
    const scope = deferredPaymentScope117('u1', 'taller');
    const other = deferredPaymentScope117('u2', 'taller');
    const raw = {
      paymentId: 'p1', orderId: 'o1', folio: 'D1-0001', kind: 'void' as const, reason: 'duplicado', at: '2026-12-18T18:00:00Z',
      buyer: 'Rosa Ficticia', phone: '5550000000', amountCents: 400,
    };
    saveDeferredPaymentIntent117(scope, raw as never);
    expect(readDeferredPaymentIntents117(scope)).toEqual([
      { paymentId: 'p1', orderId: 'o1', folio: 'D1-0001', kind: 'void', reason: 'duplicado', at: '2026-12-18T18:00:00Z' },
    ]);
    const stored = globalThis.localStorage.getItem(deferredPaymentStorageKey117(scope)) ?? '';
    expect(stored).toContain('D1-0001');
    expect(stored).not.toContain('Rosa Ficticia');
    expect(stored).not.toContain('5550000000');
    expect(stored).not.toContain('400');
    expect(globalThis.localStorage.length).toBe(1);
    expect(readDeferredPaymentIntents117(other)).toEqual([]);

    saveDeferredPaymentIntent117(scope, {
      paymentId: 'p2', orderId: 'o2', folio: 'D1-0002', kind: 'correct', reason: 'fecha_incorrecta',
      date: '2026-12-09T10:00', at: '2026-12-18T18:01:00Z',
    });
    expect(readDeferredPaymentIntents117(scope)).toHaveLength(2);
    expect(globalThis.localStorage.length).toBe(1);
    removeDeferredPaymentIntent117(scope, { orderId: 'o1', paymentId: 'p1', kind: 'void' });
    expect(readDeferredPaymentIntents117(scope)).toEqual([
      {
        paymentId: 'p2', orderId: 'o2', folio: 'D1-0002', kind: 'correct', reason: 'fecha_incorrecta',
        date: '2026-12-09T10:00', at: '2026-12-18T18:01:00Z',
      },
    ]);
    removeDeferredPaymentIntent117(scope, { orderId: 'o2', paymentId: 'p2', kind: 'correct' });
    expect(globalThis.localStorage.getItem(deferredPaymentStorageKey117(scope))).toBeNull();
  });

  it('Minor 3: una intención de 7 días o más caduca al leer y se borra; la reciente queda', () => {
    const scope = deferredPaymentScope117('u1', 'taller');
    const oldAt = new Date(Date.now() - DEFERRED_PAYMENT_TTL_MS).toISOString();
    const freshAt = new Date(Date.now() - 60_000).toISOString();
    saveDeferredPaymentIntent117(scope, {
      paymentId: 'p-fresh', orderId: 'o-fresh', folio: 'D1-0002', kind: 'correct', reason: 'fecha_incorrecta',
      date: '2026-12-09', at: freshAt,
    });
    saveDeferredPaymentIntent117(scope, {
      paymentId: 'p-old', orderId: 'o-old', folio: 'D1-0001', kind: 'void', reason: 'duplicado',
      at: oldAt,
    });

    expect(readDeferredPaymentIntents117(scope)).toEqual([
      { paymentId: 'p-fresh', orderId: 'o-fresh', folio: 'D1-0002', kind: 'correct', reason: 'fecha_incorrecta', date: '2026-12-09', at: freshAt },
    ]);
    const stored = globalThis.localStorage.getItem(deferredPaymentStorageKey117(scope)) ?? '';
    expect(stored).not.toContain('p-old');
    expect(stored).toContain('p-fresh');

    const other = deferredPaymentScope117('u2', 'taller');
    saveDeferredPaymentIntent117(other, {
      paymentId: 'p-old', orderId: 'o-old', folio: 'D1-0001', kind: 'void', at: oldAt,
    });
    expect(readDeferredPaymentIntents117(other)).toEqual([]);
    expect(globalThis.localStorage.getItem(deferredPaymentStorageKey117(other))).toBeNull();
  });

  it('Minor 3: cerrar sesión borra todas las intenciones guardadas y no toca otras llaves', () => {
    const a = deferredPaymentScope117('u1', 'taller');
    const b = deferredPaymentScope117('u2', 'otro');
    saveDeferredPaymentIntent117(a, {
      paymentId: 'p1', orderId: 'o1', folio: 'D1-0001', kind: 'void', reason: 'duplicado', at: '2026-12-18T18:00:00Z',
    });
    saveDeferredPaymentIntent117(b, {
      paymentId: 'p2', orderId: 'o2', folio: 'D1-0002', kind: 'correct', reason: 'fecha_incorrecta', date: '2026-12-09',
      at: '2026-12-18T18:00:00Z',
    });
    globalThis.localStorage.setItem('otra-llave', 'se queda');

    clearDeferredPaymentIntents117();

    expect(globalThis.localStorage.getItem(deferredPaymentStorageKey117(a))).toBeNull();
    expect(globalThis.localStorage.getItem(deferredPaymentStorageKey117(b))).toBeNull();
    expect(globalThis.localStorage.getItem('otra-llave')).toBe('se queda');
  });
});
