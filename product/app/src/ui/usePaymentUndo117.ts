import { useCallback, useEffect, useRef, useState } from 'react';
import { deferPayment117, PAYMENT_UNDO_MS, type DeferredPayment117 } from '../order/deferredPayment117';

/** ux/08: payments never lose «Deshacer»; the write waits 8 s or until the screen or the page is left. */
export { PAYMENT_UNDO_MS };
export const PAYMENT_VOID_NOTICE = 'Pago anulado.';
export const PAYMENT_CORRECT_NOTICE = 'Fecha corregida.';

/**
 * Defers one payment write (void or corrected date) for 8 s through deferPayment117, which keeps the wait outside the
 * component. «Deshacer» cancels it without writing; when the timer ends, when the page is hidden or left, when the screen
 * flushes it or when the component unmounts, the work runs once. `leaving` tells the work its screen is gone (it must not
 * touch component state and must not rely on the mounted Pedidos hook).
 */
export function usePaymentUndo117() {
  const entryRef = useRef<DeferredPayment117 | null>(null);
  const aliveRef = useRef(true);
  const [pending, setPending] = useState(false);

  const schedule = useCallback((work: (leaving: boolean) => Promise<void>) => {
    if (entryRef.current && !entryRef.current.done) return;
    const entry = deferPayment117(async (why) => {
      if (entryRef.current === entry) entryRef.current = null;
      const leaving = why === 'flush' || !aliveRef.current;
      if (aliveRef.current) setPending(false);
      await work(leaving);
    });
    entryRef.current = entry;
    setPending(true);
  }, []);

  const undo = useCallback(() => {
    entryRef.current?.cancel();
    entryRef.current = null;
    setPending(false);
  }, []);

  const flush = useCallback(() => {
    entryRef.current?.flush();
  }, []);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      const entry = entryRef.current;
      entryRef.current = null;
      entry?.flush();
    };
  }, []);

  return { pending, schedule, undo, flush };
}
