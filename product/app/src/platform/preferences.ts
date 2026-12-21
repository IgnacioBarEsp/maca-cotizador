import { PREFERENCES_KEY, WEB_DEFAULT_PREFERENCES, createPreferenceStore, type DevicePreferences } from './preferences-store';

/** Lectura síncrona de las preferencias web guardadas (misma clave y alias que los módulos de plataforma). */
export function readWebPreferences(): DevicePreferences {
  try {
    if (typeof localStorage === 'undefined') return { ...WEB_DEFAULT_PREFERENCES };
    const raw = localStorage.getItem(PREFERENCES_KEY);
    if (raw === null) return { ...WEB_DEFAULT_PREFERENCES };
    const value = JSON.parse(raw) as Record<string, unknown> | null;
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      return { ...WEB_DEFAULT_PREFERENCES };
    }
    const sounds =
      typeof value.audio === 'boolean'
        ? value.audio
        : typeof value.sounds === 'boolean'
          ? value.sounds
          : WEB_DEFAULT_PREFERENCES.sounds;
    const vibration = typeof value.vibration === 'boolean' ? value.vibration : WEB_DEFAULT_PREFERENCES.vibration;
    const reminders = typeof value.reminders === 'boolean' ? value.reminders : WEB_DEFAULT_PREFERENCES.reminders;
    const motion =
      value.motion === 'reducido' || value.reduceMotion === true
        ? 'reducido'
        : value.motion === 'sistema' || value.reduceMotion === false
          ? 'sistema'
          : WEB_DEFAULT_PREFERENCES.motion;
    return { vibration, sounds, reminders, motion };
  } catch {
    return { ...WEB_DEFAULT_PREFERENCES };
  }
}

export function readWebSoundsEnabled(): boolean {
  return readWebPreferences().sounds;
}

export function readWebVibrationEnabled(): boolean {
  return readWebPreferences().vibration;
}

export const phonePreferences = createPreferenceStore({
  async read(key) {
    return localStorage.getItem(key);
  },
  async write(key, json) {
    localStorage.setItem(key, json);
  },
}, WEB_DEFAULT_PREFERENCES);
