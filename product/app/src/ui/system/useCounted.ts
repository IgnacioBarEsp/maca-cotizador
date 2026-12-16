// El precio que cambia se ve contar 200 ms (#416, 5.4). Con «Reducir movimiento» salta directo.
import { useEffect, useRef, useState } from 'react';
import { motionTokens } from './tokens';

/** La cifra a la vista en el momento `elapsed`: empieza rápido y frena al llegar. Siempre centavos enteros. */
export function countedAt(from: number, to: number, elapsed: number, duration: number = motionTokens.figure): number {
  if (elapsed >= duration) return to;
  const rest = 1 - Math.max(0, elapsed) / duration;
  return Math.round(to - (to - from) * rest * rest);
}

export function useCounted(target: number | null, reduced: boolean): number | null {
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const from = current.current;
    const show = (value: number | null) => { current.current = value; setShown(value); };
    if (reduced || from === null || target === null || from === target) { show(target); return undefined; }
    const start = Date.now();
    let frame = requestAnimationFrame(function tick() {
      const value = countedAt(from, target, Date.now() - start);
      show(value);
      if (value !== target) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, reduced]);
  return reduced ? target : shown;
}
