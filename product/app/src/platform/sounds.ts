import type { SoundCue } from './sound-cues';

export { paymentCue, type SoundCue } from './sound-cues';

/** The web app plays no sounds; «Sonidos» is a phone preference (#116). */
export const soundsSupported = false;

export function playSound(_cue: SoundCue): void {}
