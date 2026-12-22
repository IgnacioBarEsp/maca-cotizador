// Hook del shell (#548): aplica las preferencias de v1.17 a toda la web y las mantiene al día.
import { useEffect, useState } from 'react';
import {
  applyPrefs117Classes,
  clearPrefs117Classes,
  loadPrefs117,
  resolveStill117,
  resolveTheme117,
  subscribePrefs117,
  type Prefs117,
} from './prefs117';
import { ensureThemeStyle117 } from './themeStyle117';
import {
  applyWorkshopStyle118,
  clearWorkshopStyle118,
  readWorkshopStyle118,
  type WorkshopStylePrefs118,
} from './workshopStyle118';

export type AppliedPrefs117 = {
  prefs: Prefs117;
  style: WorkshopStylePrefs118;
  night: boolean;
  still: boolean;
  amplio: boolean;
};

function prefersDark(): boolean {
  try {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
}

function prefersReducedMotion(): boolean {
  try {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function usePrefs117Effect(): AppliedPrefs117 {
  const [prefs, setPrefs] = useState<Prefs117>(() => loadPrefs117());
  const [style, setStyle] = useState<WorkshopStylePrefs118>(() => readWorkshopStyle118());
  const [systemDark, setSystemDark] = useState<boolean>(() => prefersDark());
  const [systemStill, setSystemStill] = useState<boolean>(() => prefersReducedMotion());

  useEffect(() => {
    ensureThemeStyle117();
    let media: MediaQueryList | null = null;
    let motion: MediaQueryList | null = null;
    const syncMedia = (): void => {
      setSystemDark(Boolean(media?.matches));
    };
    const syncMotion = (): void => {
      setSystemStill(Boolean(motion?.matches));
    };
    try {
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        media = window.matchMedia('(prefers-color-scheme: dark)');
        syncMedia();
        if (typeof media.addEventListener === 'function') media.addEventListener('change', syncMedia);
        else media.addListener?.(syncMedia);
      }
    } catch {
      // Sin matchMedia se queda en Día.
    }
    try {
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        syncMotion();
        if (typeof motion.addEventListener === 'function') motion.addEventListener('change', syncMotion);
        else motion.addListener?.(syncMotion);
      }
    } catch {
      // Sin matchMedia manda solo la preferencia guardada.
    }
    const unsubscribe = subscribePrefs117(() => {
      setPrefs(loadPrefs117());
      setStyle(readWorkshopStyle118());
    });
    return () => {
      unsubscribe();
      if (media) {
        if (typeof media.removeEventListener === 'function') media.removeEventListener('change', syncMedia);
        else media.removeListener?.(syncMedia);
      }
      if (motion) {
        if (typeof motion.removeEventListener === 'function') motion.removeEventListener('change', syncMotion);
        else motion.removeListener?.(syncMotion);
      }
    };
  }, []);

  const night = resolveTheme117(prefs.appearance, systemDark) === 'night';
  const still = resolveStill117(prefs, systemStill);
  useEffect(() => {
    const root = typeof document !== 'undefined' ? document.documentElement : null;
    applyPrefs117Classes(root, prefs, systemDark, systemStill);
    applyWorkshopStyle118(root, style);
    return () => {
      clearPrefs117Classes(root);
      clearWorkshopStyle118(root);
    };
  }, [prefs, style, systemDark, systemStill]);

  return { prefs, style, night, still, amplio: prefs.large };
}
