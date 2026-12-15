// Tema del sistema base: Día o Noche, «Reducir movimiento» y las variantes que Fable elige en la vitrina. Por defecto sigue
// al sistema (selector «Sistema · Día · Noche», E13). Fuera de la vitrina nadie lo monta todavía: el lote 2 no migra
// pantallas, para no chocar con el lote 1.
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { useReducedMotion } from '../kit';
import { palettes, typeScale, type Palette, type Scheme, type SerifWeight } from './tokens';

export type SchemeChoice = 'sistema' | Scheme;

import { DEFAULT_VARIANTS, type Variants } from './variants';

export { DEFAULT_VARIANTS, type Variants };

export interface SystemTheme {
  scheme: Scheme;
  c: Palette;
  t: ReturnType<typeof typeScale>;
  reduced: boolean;
  variants: Variants;
}

export function resolveScheme(choice: SchemeChoice, system: string | null | undefined): Scheme {
  if (choice !== 'sistema') return choice;
  return system === 'dark' ? 'noche' : 'dia';
}

export function makeTheme(scheme: Scheme, reduced: boolean, variants: Variants = DEFAULT_VARIANTS): SystemTheme {
  return { scheme, c: palettes[scheme], t: typeScale(variants.serif), reduced, variants };
}

const Theme = createContext<SystemTheme>(makeTheme('dia', false));

export function SystemProvider({ scheme = 'sistema', variants = DEFAULT_VARIANTS, reducedMotion, children }: {
  scheme?: SchemeChoice;
  variants?: Variants;
  /** Para pruebas y la vitrina; sin él manda la preferencia del sistema y de MACA. */
  reducedMotion?: boolean;
  children?: ReactNode;
}) {
  const system = useColorScheme();
  const preferred = useReducedMotion();
  const reduced = reducedMotion ?? preferred;
  const resolved = resolveScheme(scheme, system);
  const value = useMemo(() => makeTheme(resolved, reduced, variants), [resolved, reduced, variants]);
  return <Theme.Provider value={value}>{children}</Theme.Provider>;
}

export function useSystem(): SystemTheme {
  return useContext(Theme);
}
