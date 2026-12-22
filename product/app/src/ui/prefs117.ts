// Preferencias v1.17 (#117, #548): lógica pura, tolerante a datos viejos o basura.
// El almacenamiento vive aquí y reutiliza la misma clave local que PreferencesScreen.
import { PREFERENCES_KEY, WEB_DEFAULT_PREFERENCES } from '../platform/preferences-store';

export type PresentationView117 = 'grouped' | 'separate';

export type Prefs117 = {
  appearance: 'day' | 'night' | 'device';
  audio: boolean;
  vibration: boolean;
  reduceMotion: boolean;
  large: boolean;
  pin: boolean;
  presentationView: PresentationView117;
};

// Una sola fuente para los valores por plataforma (web apagada, nativo como hoy).
export const DEFAULT_PREFS117: Prefs117 = {
  appearance: 'day',
  audio: WEB_DEFAULT_PREFERENCES.sounds,
  vibration: WEB_DEFAULT_PREFERENCES.vibration,
  reduceMotion: WEB_DEFAULT_PREFERENCES.motion === 'reducido',
  large: false,
  pin: false,
  presentationView: 'grouped',
};

/** Alias conservado para consumidores existentes (prefs117.test). */
export const defaultPrefs117 = DEFAULT_PREFS117;

const subscribers = new Set<() => void>();

function asRecord(raw: unknown): Record<string, unknown> | null {
  if (typeof raw === 'string') {
    try {
      return asRecord(JSON.parse(raw) as unknown);
    } catch {
      return null;
    }
  }
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null;
  return raw as Record<string, unknown>;
}

function booleanOr(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

export function readPrefs117(raw: unknown): Prefs117 {
  const value = asRecord(raw);
  if (value === null) return { ...DEFAULT_PREFS117 };

  const appearance =
    value.appearance === 'day' || value.appearance === 'night' || value.appearance === 'device'
      ? value.appearance
      : DEFAULT_PREFS117.appearance;

  const audio = booleanOr(
    value.audio,
    booleanOr(value.sounds, DEFAULT_PREFS117.audio),
  );
  const vibration = booleanOr(value.vibration, DEFAULT_PREFS117.vibration);
  const reduceMotion = booleanOr(
    value.reduceMotion,
    value.motion === 'reducido' ? true : DEFAULT_PREFS117.reduceMotion,
  );
  const large = booleanOr(value.large, DEFAULT_PREFS117.large);
  const pin = booleanOr(value.pin, DEFAULT_PREFS117.pin);
  const presentationView: PresentationView117 =
    value.presentationView === 'separate' ? 'separate' : 'grouped';

  return { appearance, audio, vibration, reduceMotion, large, pin, presentationView };
}

export function resolveTheme117(
  appearance: Prefs117['appearance'],
  systemDark: boolean,
): 'day' | 'night' {
  if (appearance === 'device') return systemDark ? 'night' : 'day';
  return appearance === 'night' ? 'night' : 'day';
}

/** Lee las preferencias del dispositivo (localStorage), con valores por defecto sanos. */
export function loadPrefs117(): Prefs117 {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_PREFS117 };
    const raw = localStorage.getItem(PREFERENCES_KEY);
    if (raw === null) return { ...DEFAULT_PREFS117 };
    return readPrefs117(raw);
  } catch {
    return { ...DEFAULT_PREFS117 };
  }
}

export function notifyPrefs117(): void {
  for (const listener of Array.from(subscribers)) {
    try {
      listener();
    } catch {
      // Un suscriptor roto no impide guardar ni aplicar las preferencias.
    }
  }
}

/** Guarda en la clave compartida y avisa al shell para aplicar el cambio al momento. */
export function savePrefs117(prefs: Prefs117): void {
  try {
    if (typeof localStorage !== 'undefined') {
      let existing: Record<string, unknown> = {};
      const previous = localStorage.getItem(PREFERENCES_KEY);
      if (previous !== null) {
        try {
          const parsed = JSON.parse(previous) as unknown;
          if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
            existing = parsed as Record<string, unknown>;
          }
        } catch {
          existing = {};
        }
      }
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify({
        ...existing,
        appearance: prefs.appearance,
        audio: prefs.audio,
        vibration: prefs.vibration,
        reduceMotion: prefs.reduceMotion,
        large: prefs.large,
        pin: prefs.pin,
        presentationView: prefs.presentationView === 'separate' ? 'separate' : 'grouped',
        // Misma forma que DevicePreferences para que PreferencesScreen lea lo compartido.
        sounds: prefs.audio,
        motion: prefs.reduceMotion ? 'reducido' : 'sistema',
      }));
    }
  } catch {
    // Sin almacenamiento local (modo privado o cuota): la pantalla sigue funcionando en memoria.
  }
  notifyPrefs117();
}

/** Escucha cambios guardados desde esta u otra pestaña. */
export function subscribePrefs117(listener: () => void): () => void {
  subscribers.add(listener);
  const onStorage = (event: StorageEvent): void => {
    if (event.key !== null && event.key !== PREFERENCES_KEY) return;
    listener();
  };
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', onStorage);
  }
  return () => {
    subscribers.delete(listener);
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('storage', onStorage);
    }
  };
}

type ClassTarget = {
  classList?: {
    toggle(name: string, force?: boolean): unknown;
    remove?(...names: string[]): unknown;
  };
} | null;

/** v1.17: `still` si la preferencia guardada lo pide o si el sistema pide menos movimiento. */
export function resolveStill117(prefs: Pick<Prefs117, 'reduceMotion'>, systemStill: boolean): boolean {
  return prefs.reduceMotion || systemStill;
}

/** Aplica las clases globales de v1.17 al elemento raíz (html). */
export function applyPrefs117Classes(
  root: ClassTarget,
  prefs: Prefs117,
  systemDark: boolean,
  systemStill = false,
): { night: boolean; still: boolean; amplio: boolean } {
  const night = resolveTheme117(prefs.appearance, systemDark) === 'night';
  const still = resolveStill117(prefs, systemStill);
  const amplio = prefs.large;
  const list = root?.classList;
  if (list && typeof list.toggle === 'function') {
    list.toggle('night', night);
    list.toggle('still', still);
    list.toggle('amplio', amplio);
  }
  return { night, still, amplio };
}

/** Quita las clases globales al desmontar el shell para que la entrada no herede tema ni texto grande. */
export function clearPrefs117Classes(root: ClassTarget): void {
  const list = root?.classList;
  if (!list) return;
  if (typeof list.remove === 'function') {
    list.remove('night', 'still', 'amplio');
    return;
  }
  if (typeof list.toggle === 'function') {
    list.toggle('night', false);
    list.toggle('still', false);
    list.toggle('amplio', false);
  }
}
