import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { BackHandler } from 'react-native';

const BackActive = createContext(true);

export function BackScope({ active, children }: { active: boolean; children: ReactNode }) {
  return <BackActive.Provider value={active}>{children}</BackActive.Provider>;
}

/** Android Back closes the visible view. Hidden screens and the locked app do not subscribe. */
export function useBack(onBack: () => void, enabled = true): void {
  const active = useContext(BackActive) && enabled;
  const latest = useRef(onBack);
  latest.current = onBack;
  useEffect(() => {
    if (!active) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      latest.current();
      return true;
    });
    return () => subscription.remove();
  }, [active]);
}

export function TabRootBack({ tab, active, onSelect }: {
  tab: string; active: boolean; onSelect: (tab: 'cotizar') => void;
}) {
  useBack(() => onSelect('cotizar'), active && tab !== 'cotizar');
  return null;
}
