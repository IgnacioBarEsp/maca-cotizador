import { PREFERENCES_KEY, WEB_DEFAULT_PREFERENCES } from './preferences-store';
import type { SoundCue } from './sound-cues';

export { paymentCue, type SoundCue } from './sound-cues';

/** La web reproduce los mismos archivos de `assets/sounds` con HTMLAudioElement. */
export const soundsSupported = typeof Audio !== 'undefined';

const players = new Map<SoundCue, HTMLAudioElement>();
let filesPromise: Promise<typeof import('./sound-files')> | null = null;

function loadSoundFiles(): Promise<typeof import('./sound-files')> {
  filesPromise ??= import('./sound-files').catch((error: unknown) => {
    filesPromise = null;
    throw error;
  });
  return filesPromise;
}

function webSoundsOn(): boolean {
  try {
    if (typeof localStorage === 'undefined') return WEB_DEFAULT_PREFERENCES.sounds;
    const raw = localStorage.getItem(PREFERENCES_KEY);
    if (raw === null) return WEB_DEFAULT_PREFERENCES.sounds;
    const value = JSON.parse(raw) as Record<string, unknown> | null;
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return WEB_DEFAULT_PREFERENCES.sounds;
    if (typeof value.audio === 'boolean') return value.audio;
    if (typeof value.sounds === 'boolean') return value.sounds;
    return WEB_DEFAULT_PREFERENCES.sounds;
  } catch {
    return WEB_DEFAULT_PREFERENCES.sounds;
  }
}

function soundUri(source: unknown): string | null {
  if (typeof source === 'string' && source.length > 0) return source;
  if (source !== null && typeof source === 'object' && 'uri' in (source as Record<string, unknown>)) {
    const uri = (source as { uri?: unknown }).uri;
    return typeof uri === 'string' && uri.length > 0 ? uri : null;
  }
  if (typeof source === 'number') {
    try {
      const mod = require('expo-asset') as typeof import('expo-asset');
      const uri = mod.Asset.fromModule(source).uri;
      return typeof uri === 'string' && uri.length > 0 ? uri : null;
    } catch {
      return null;
    }
  }
  return null;
}

/** Plays one short take once, if «Sonidos» is on. A repeat starts the take over instead of overlapping it. */
export function playSound(cue: SoundCue): void {
  if (!webSoundsOn() || typeof Audio === 'undefined') return;
  void (async () => {
    try {
      const { SOUND_FILES } = await loadSoundFiles();
      const uri = soundUri(SOUND_FILES[cue]);
      if (uri === null) return;
      let audio = players.get(cue);
      if (!audio) {
        audio = new Audio(uri);
        audio.preload = 'auto';
        audio.volume = 0.35;
        players.set(cue, audio);
      }
      try {
        audio.currentTime = 0;
      } catch {
        // Un elemento recién creado puede rechazar currentTime hasta cargar; play sigue funcionando.
      }
      const started = audio.play();
      if (started && typeof started.catch === 'function') started.catch(() => undefined);
    } catch {
      // Un navegador sin reproducción de audio deja la app en silencio.
    }
  })();
}
