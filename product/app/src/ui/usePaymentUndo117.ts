import { useCallback, useEffect, useRef, useState } from 'react';

/** ux/08: payments never lose «Deshacer»; the write waits 8 s or until the screen is left. */
export const PAYMENT_UNDO_MS = 8000;
export const PAYMENT_VOID_NOTICE = 'Pago anulado.';
export const PAYMENT_CORRECT_NOTICE = 'Fecha corregida.';

/**
 * Defers one payment write (void or corrected date) for 8 s. «Deshacer» cancels it without writing; when the
 * timer ends, when the screen leaves, or when the component unmounts, the work runs once. `leaving` tells the
 * work it must not touch component state because the screen is going away.
 */
export function usePaymentUndo117() {
  const workRef = useRef<((leaving: boolean) => Promise<void>) | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pending, setPending] = useState(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const execute = useCallback((leaving: boolean) => {
    const work = workRef.current;
    if (!work) return;
    workRef.current = null;
    clearTimer();
    if (!leaving) setPending(false);
    void work(leaving).catch(() => undefined);
  }, [clearTimer]);

  const schedule = useCallback((work: (leaving: boolean) => Promise<void>) => {
    if (workRef.current) return;
    workRef.current = work;
    setPending(true);
    clearTimer();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      execute(false);
    }, PAYMENT_UNDO_MS);
  }, [clearTimer, execute]);

  const undo = useCallback(() => {
    clearTimer();
    workRef.current = null;
    setPending(false);
  }, [clearTimer]);

  const flush = useCallback(() => {
    if (!workRef.current) return;
    execute(true);
  }, [execute]);

  useEffect(() => () => {
    const work = workRef.current;
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = null;
    workRef.current = null;
    if (work) void work(true).catch(() => undefined);
  }, []);

  return { pending, schedule, undo, flush };
}
