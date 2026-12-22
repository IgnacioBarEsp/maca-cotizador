// Hooks locales de la pared F7 v1.18 (#656): ancho, estilo raíz de #651 y movimiento reducido.
// No crean preferencias ni listeners globales de gestos; escuchan solo atributos raíz y resize.
import { useEffect, useState } from 'react';
import {
  postItMechanism118,
  readWorkshopStyle118,
  type AgendaStyle118,
  type PostItChange118,
} from './workshopStyle118';
import { subscribePrefs117 } from './prefs117';

export type WallStyleInfo118 = {
  style: AgendaStyle118;
  postItChange: PostItChange118;
  mechanism: PostItChange118 | 'gis';
};

type RootLike118 = {
  getAttribute?: (name: string) => string | null;
  classList?: { contains?: (name: string) => boolean };
};

function root118(): RootLike118 | null {
  try {
    if (typeof document === 'undefined') return null;
    return (document.documentElement as unknown as RootLike118 | null) ?? null;
  } catch {
    return null;
  }
}

export function readWallStyleInfo118(): WallStyleInfo118 {
  const saved = readWorkshopStyle118();
  const root = root118();
  let style: AgendaStyle118 = saved.agendaStyle;
  let change: PostItChange118 = saved.postItChange;
  try {
    const rawStyle = root?.getAttribute?.('data-agenda-style');
    if (rawStyle === 'corcho' || rawStyle === 'pizarra' || rawStyle === 'kraft'
      || rawStyle === 'libreta' || rawStyle === 'casillas' || rawStyle === 'foto') style = rawStyle;
    const rawChange = root?.getAttribute?.('data-postit-change');
    if (rawChange === 'arranca' || rawChange === 'colorea' || rawChange === 'encima') change = rawChange;
  } catch {
    // Sin DOM manda la preferencia guardada.
  }
  return { style, postItChange: change, mechanism: postItMechanism118(style, change) };
}

export function useWallStyleInfo118(): WallStyleInfo118 {
  const [info, setInfo] = useState<WallStyleInfo118>(() => readWallStyleInfo118());
  useEffect(() => {
    const sync = (): void => setInfo(readWallStyleInfo118());
    sync();
    const unsubscribe = subscribePrefs117(sync);
    const root = root118() as unknown as Node | null;
    const Observer = (globalThis as { MutationObserver?: typeof MutationObserver }).MutationObserver;
    let observer: MutationObserver | null = null;
    try {
      if (root && typeof Observer === 'function') {
        observer = new Observer(sync);
        observer.observe(root, { attributes: true, attributeFilter: ['data-agenda-style', 'data-postit-change', 'data-postit-mechanism'] });
      }
    } catch {
      observer = null;
    }
    return () => {
      unsubscribe();
      observer?.disconnect();
    };
  }, []);
  return info;
}

export function useWallViewportWidth118(): number {
  const read = (): number => {
    try {
      if (typeof window === 'undefined') return 0;
      return Number.isFinite(window.innerWidth) ? Number(window.innerWidth) : 0;
    } catch {
      return 0;
    }
  };
  const [width, setWidth] = useState<number>(read);
  useEffect(() => {
    const sync = (): void => setWidth(read());
    sync();
    try {
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('resize', sync);
        return () => window.removeEventListener('resize', sync);
      }
    } catch {
      // Sin ventana el ancho se queda en el inicial.
    }
    return undefined;
  }, []);
  return width;
}

export function wallPrefersReducedMotion118(): boolean {
  const root = root118();
  try {
    if (root?.classList?.contains?.('still')) return true;
  } catch {
    // Sigue con la media query.
  }
  try {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  } catch {
    // Sin media query se usan solo señales estáticas.
  }
  return false;
}

export function useWallReducedMotion118(): boolean {
  const [still, setStill] = useState<boolean>(() => wallPrefersReducedMotion118());
  useEffect(() => {
    const sync = (): void => setStill(wallPrefersReducedMotion118());
    sync();
    const unsubscribe = subscribePrefs117(sync);
    let media: MediaQueryList | null = null;
    const onChange = (): void => sync();
    try {
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        media = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (typeof media.addEventListener === 'function') media.addEventListener('change', onChange);
        else media.addListener?.(onChange);
      }
    } catch {
      media = null;
    }
    const root = root118() as unknown as Node | null;
    const Observer = (globalThis as { MutationObserver?: typeof MutationObserver }).MutationObserver;
    let observer: MutationObserver | null = null;
    try {
      if (root && typeof Observer === 'function') {
        observer = new Observer(sync);
        observer.observe(root, { attributes: true, attributeFilter: ['class'] });
      }
    } catch {
      observer = null;
    }
    return () => {
      unsubscribe();
      observer?.disconnect();
      if (media) {
        if (typeof media.removeEventListener === 'function') media.removeEventListener('change', onChange);
        else media.removeListener?.(onChange);
      }
    };
  }, []);
  return still;
}
