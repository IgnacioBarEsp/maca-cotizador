import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** Re-evaluate displayed dates in an open list and when the app returns to the foreground. */
export function useQuoteClock(enabled = true): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!enabled) return;
    const update = () => setNow(new Date());
    update();
    const timer = setInterval(update, 30_000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [enabled]);
  return now;
}
