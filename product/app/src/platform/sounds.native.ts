import { requireOptionalNativeModule } from 'expo';
import type { AudioPlayer } from 'expo-audio';
import { phonePreferences } from './preferences';
import type { SoundCue } from './sound-cues';
import { SOUND_FILES } from './sound-files';

export { paymentCue, type SoundCue } from './sound-cues';

export const soundsSupported = true;

type Audio = typeof import('expo-audio');

let ready: Promise<Audio | null> | undefined;
const players = new Map<SoundCue, AudioPlayer>();

/**
 * Loads expo-audio on the first sound. An older APK without the native module, or an audio mode that cannot be set,
 * leaves the app silent instead of failing. The mode never plays in silent or vibrate mode and never pauses other apps.
 * The native check comes first: on native, Metro reports a module that throws while loading as a fatal error instead of
 * rejecting the import, so a missing ExpoAudio would crash the app (#116 review C1).
 */
function loadAudio(): Promise<Audio | null> {
  ready ??= (async () => {
    if (!requireOptionalNativeModule('ExpoAudio')) return null;
    const audio: Audio = await import('expo-audio');
    await audio.setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false });
    return audio;
  })().catch(() => null);
  return ready;
}

async function play(cue: SoundCue): Promise<void> {
  const audio = await loadAudio();
  if (!audio || !phonePreferences.getSnapshot().sounds) return;
  let player = players.get(cue);
  if (player) {
    await player.seekTo(0);
  } else {
    player = audio.createAudioPlayer(SOUND_FILES[cue]);
    players.set(cue, player);
  }
  player.play();
}

/** Plays one short take once, if «Sonidos» is on. A repeat starts the take over instead of overlapping it. */
export function playSound(cue: SoundCue): void {
  if (!phonePreferences.getSnapshot().sounds) return;
  void play(cue).catch(() => undefined);
}
