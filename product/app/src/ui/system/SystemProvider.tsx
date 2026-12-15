// Tema del sistema base: Día o Noche, y «Reducir movimiento». Por defecto sigue
// al sistema (selector «Sistema · Día · Noche», E13). Fuera de la vitrina nadie lo monta todavía: el lote 2 no migra
// pantallas, para no chocar con el lote 1.
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { useReducedMotion } from '../kit';
import { palettes, typeScale, type Palette, type Scheme } from './tokens';

export type SchemeChoice = 'sistema' | Scheme;

export interface SystemTheme {
  scheme: Scheme;
  c: Palette;
  t: ReturnType<typeof typeScale>;
  reduced: boolean;
}

export function resolveScheme(choice: SchemeChoice, system: string | null | undefined): Scheme {
  if (choice !== 'sistema') return choice;
  return system === 'dark' ? 'noche' : 'dia';
}

export function makeTheme(scheme: Scheme, reduced: boolean): SystemTheme {
  return { scheme, c: palettes[scheme], t: typeScale(), reduced };
}

const Theme = createContext<SystemTheme>(makeTheme('dia', false));

export function SystemProvider({ scheme = 'sistema', reducedMotion, children }: {
  scheme?: SchemeChoice;
  /** Para pruebas y la vitrina; sin él manda la preferencia del sistema y de MACA. */
  reducedMotion?: boolean;
  children?: ReactNode;
}) {
  const system = useColorScheme();
  const preferred = useReducedMotion();
  const reduced = reducedMotion ?? preferred;
  const resolved = resolveScheme(scheme, system);
  const value = useMemo(() => makeTheme(resolved, reduced), [resolved, reduced]);
  return <Theme.Provider value={value}>{children}</Theme.Provider>;
}

export function useSystem(): SystemTheme {
  return useContext(Theme);
}
