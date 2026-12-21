// Servicio web de feedback del taller v1.18 (#643): entrada única del kit para sonido y vibración,
// con movimiento reducido del sistema o guardado, preferencias independientes y Web Audio sin media.
import { readWebPreferences } from './preferences';
import { playSound } from './sounds';
import type { SoundCue } from './sound-cues';
import { KIT_TIMES } from '../ui/kit118Tokens';

export { KIT_TIMES };

export const KIT_HAPTICS = {
  sel: [8],
  paso: [12],
  exito: [16, 70, 28],
  error: [34, 46, 34],
} as const;

export type KitHapticEvent = keyof typeof KIT_HAPTICS;
export type KitVictoryLevel = 'cierre' | 'deuda';
export type KitCue = SoundCue | 'agua-ola';

type KitAudioScope = typeof globalThis & {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
};

type ScheduledSource = { stop?: (when?: number) => void; disconnect?: () => void };

let kitAudio: AudioContext | null = null;
let kitNoise: { context: AudioContext; buffer: AudioBuffer } | null = null;
let lastPencil = Number.NEGATIVE_INFINITY;
let activeVictory: { context: AudioContext; cancel: () => void } | null = null;

function systemPrefersReducedMotion(): boolean {
  try {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    const scope = globalThis as typeof globalThis & { matchMedia?: typeof window.matchMedia };
    if (typeof scope.matchMedia === 'function') {
      return scope.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  } catch {
    return false;
  }
}

/** Regla del sistema o `motion: 'reducido'` guardado (incluido el alias viejo `reduceMotion`). */
export function kitReducedMotion(): boolean {
  return systemPrefersReducedMotion() || readWebPreferences().motion === 'reducido';
}

export function kitSoundEnabled(): boolean {
  return readWebPreferences().sounds;
}

export function kitVibrationEnabled(): boolean {
  return readWebPreferences().vibration;
}

function nowMs(): number {
  try {
    return typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now();
  } catch {
    return Date.now();
  }
}

function disconnectSafely(node: { disconnect?: () => void } | null | undefined): void {
  try {
    node?.disconnect?.();
  } catch {
    // Un nodo ya desconectado no debe romper la recuperación.
  }
}

function stopVictory(): void {
  const voice = activeVictory;
  if (!voice) return;
  activeVictory = null;
  voice.cancel();
}

function releaseAudio(context: AudioContext): void {
  if (activeVictory?.context === context) stopVictory();
  if (kitAudio === context) kitAudio = null;
  if (kitNoise?.context === context) kitNoise = null;
}

function ensureAudio(): AudioContext | null {
  try {
    let context = kitAudio;
    if (context && context.state === 'closed') {
      releaseAudio(context);
      context = null;
    }
    if (!context) {
      const scope = globalThis as KitAudioScope;
      const Ctor = scope.AudioContext ?? scope.webkitAudioContext;
      if (typeof Ctor !== 'function') return null;
      try {
        const session = typeof navigator === 'undefined' ? null : (navigator as Navigator & { audioSession?: { type?: string } }).audioSession;
        if (session) session.type = 'ambient';
      } catch {
        // Sin audioSession se sigue con el contexto normal.
      }
      try {
        context = new Ctor();
      } catch {
        return null;
      }
      kitAudio = context;
    }
    if (context.state === 'suspended' && typeof context.resume === 'function') {
      let pending: Promise<void> | undefined;
      try {
        pending = context.resume() as Promise<void>;
      } catch {
        releaseAudio(context);
        return null;
      }
      if (pending && typeof pending.catch === 'function') {
        pending.catch(() => {
          releaseAudio(context);
        });
      }
    }
    return context;
  } catch {
    if (kitAudio) releaseAudio(kitAudio);
    return null;
  }
}

function playPencil(ms: number): void {
  if (kitReducedMotion() || !readWebPreferences().sounds) return;
  if (!Number.isFinite(ms) || ms <= 0) return;
  const durationMs = Math.min(ms, KIT_TIMES.fiesta);
  const now = nowMs();
  if (now - lastPencil < KIT_TIMES.tap) return;
  const context = ensureAudio();
  if (!context) return;
  let source: AudioBufferSourceNode | null = null;
  let bandpass: BiquadFilterNode | null = null;
  let gain: GainNode | null = null;
  try {
    const start = context.currentTime + 0.005;
    const duration = durationMs / 1000;
    const peak = Math.pow(10, (-30 + 3.4) / 20);
    if (!kitNoise || kitNoise.context !== context) {
      const sampleRate = context.sampleRate || 44100;
      const buffer = context.createBuffer(1, Math.round(sampleRate), sampleRate);
      const data = buffer.getChannelData(0);
      for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
      kitNoise = { context, buffer };
    }
    source = context.createBufferSource();
    bandpass = context.createBiquadFilter();
    gain = context.createGain();
    const steps = Math.max(1, Math.round(duration / 0.018));
    source.buffer = kitNoise.buffer;
    bandpass.type = 'bandpass';
    bandpass.Q.value = 1.1;
    bandpass.frequency.setValueAtTime(2600, start);
    bandpass.frequency.linearRampToValueAtTime(4200, start + duration);
    gain.gain.setValueAtTime(0, start);
    for (let step = 1; step <= steps; step += 1) {
      const progress = step / steps;
      const fade = progress > 0.8 ? (1 - progress) * 5 : 1;
      gain.gain.linearRampToValueAtTime(peak * (0.55 + Math.random() * 0.45) * fade, start + step * 0.018);
    }
    gain.gain.linearRampToValueAtTime(0, start + duration + 0.02);
    source.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(context.destination);
    source.onended = () => {
      disconnectSafely(source);
      disconnectSafely(bandpass);
      disconnectSafely(gain);
    };
    source.start(start);
    source.stop(start + duration + 0.05);
    lastPencil = now;
  } catch {
    disconnectSafely(source);
    disconnectSafely(bandpass);
    disconnectSafely(gain);
    releaseAudio(context);
  }
}

function playVictory(level: KitVictoryLevel, force: boolean): void {
  if (kitReducedMotion()) return;
  if (!force && !readWebPreferences().sounds) return;
  const context = ensureAudio();
  if (!context) return;
  stopVictory();
  const notes: Array<{ oscillator: OscillatorNode; gain: GainNode }> = [];
  let output: GainNode | null = null;
  let compressor: DynamicsCompressorNode | null = null;
  let cancelled = false;
  let ended = 0;
  const disconnectAll = (): void => {
    for (const note of notes) {
      disconnectSafely(note.oscillator);
      disconnectSafely(note.gain);
    }
    disconnectSafely(output);
    disconnectSafely(compressor);
  };
  const cancel = (): void => {
    if (cancelled) return;
    cancelled = true;
    for (const note of notes) {
      try {
        note.oscillator.stop();
      } catch {
        // Un oscilador todavía no iniciado o ya detenido no impide desconectar.
      }
    }
    disconnectAll();
  };
  try {
    const start = context.currentTime + 0.02;
    output = context.createGain();
    compressor = context.createDynamicsCompressor();
    const master = output;
    output.gain.value = level === 'deuda' ? 0.55 : 1;
    master.connect(compressor);
    compressor.connect(context.destination);
    const note = (frequency: number, at: number, duration: number, levelGain: number, type?: OscillatorType): void => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      notes.push({ oscillator, gain });
      oscillator.type = type ?? 'triangle';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, start + at);
      gain.gain.linearRampToValueAtTime(levelGain, start + at + 0.012);
      gain.gain.exponentialRampToValueAtTime(levelGain * 0.45, start + at + duration * 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + at + duration);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start(start + at);
      oscillator.stop(start + at + duration + 0.05);
    };
    ([
      [659.25, 0],
      [830.61, 0.09],
      [987.77, 0.18],
    ] as const).forEach(([frequency, at]) => {
      note(frequency, at, 0.34, 0.07);
      note(frequency * 2, at, 0.2, 0.012, 'sine');
    });
    ([
      [1318.51, 0.3, 1.15, 0.07],
      [987.77, 0.3, 1.05, 0.04],
      [830.61, 0.3, 1, 0.035],
      [659.25, 0.3, 1.1, 0.03],
    ] as const).forEach(([frequency, at, duration, levelGain]) => note(frequency, at, duration, levelGain));
    if (level !== 'deuda') {
      ([
        [2637.02, 0.42],
        [3135.96, 0.5],
        [3951.07, 0.58],
      ] as const).forEach(([frequency, at]) => note(frequency, at, 0.28, 0.012, 'sine'));
    }
    for (const item of notes) {
      item.oscillator.onended = () => {
        if (cancelled) return;
        disconnectSafely(item.oscillator);
        disconnectSafely(item.gain);
        ended += 1;
        if (ended >= notes.length) {
          disconnectSafely(output);
          disconnectSafely(compressor);
          if (activeVictory?.context === context) activeVictory = null;
        }
      };
    }
    activeVictory = { context, cancel };
  } catch {
    cancel();
    activeVictory = null;
    disconnectAll();
    releaseAudio(context);
  }
}

/** Lápiz del kit: respeta movimiento reducido, el interruptor de sonido y `--t-tap`. */
export function kitPencil(ms: number = KIT_TIMES.capa): void {
  playPencil(ms);
}

/** Háptico del kit: respeta movimiento reducido y el interruptor de vibración. */
export function kitHaptic(event: KitHapticEvent): void {
  if (kitReducedMotion() || !readWebPreferences().vibration) return;
  const pattern = KIT_HAPTICS[event];
  if (!pattern) return;
  try {
    const target = typeof navigator === 'undefined' ? null : (navigator as Navigator & { vibrate?: (value: number | number[]) => unknown });
    if (!target || typeof target.vibrate !== 'function') return;
    const result: unknown = target.vibrate([...pattern]);
    if (typeof result === 'object' && result !== null && typeof (result as { catch?: unknown }).catch === 'function') {
      (result as Promise<unknown>).catch(() => undefined);
    }
  } catch {
    // Sin API de vibración o con rechazo se queda el feedback visual.
  }
}

/** Fanfarria de victoria del kit: Web Audio puro, sin solapes y con nodos finitos desconectados. */
export function kitVictory(level: KitVictoryLevel = 'cierre'): void {
  playVictory(level, false);
}

/** Muestra explícita de la fanfarria (botón Probar): suena aunque «Sonidos» esté apagado, pero respeta reducido. */
export function kitPreview(level: KitVictoryLevel = 'cierre'): void {
  playVictory(level, true);
}

/** Cue de sonido existente; el agua del v1.17 pasa a la fanfarria del kit y todo respeta movimiento reducido. */
export function kitCue(cue: KitCue): void {
  if (kitReducedMotion()) return;
  if (cue === 'agua-ola') {
    playVictory('cierre', false);
    return;
  }
  playSound(cue);
}
