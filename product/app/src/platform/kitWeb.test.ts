import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PREFERENCES_KEY } from './preferences-store';
import { KIT_DAY_TOKENS, KIT_NIGHT_TOKENS, KIT_SPACE, KIT_TIMES, KIT_TYPE, kit118Layer } from '../ui/kit118Tokens';
import { themeStyle117 } from '../ui/themeStyle117';
import { motion } from '../ui/theme';
import { motionTokens, radii, SIZES, spacing } from '../ui/system/tokens';

class Param {
  value = 0;
  setValueAtTime = vi.fn();
  linearRampToValueAtTime = vi.fn();
  exponentialRampToValueAtTime = vi.fn();
}

class Node {
  disconnected = false;
  connect(next: unknown): unknown { return next; }
  disconnect(): void { this.disconnected = true; }
}

class Source extends Node {
  buffer: unknown = null;
  onended: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn();
}

class Gain extends Node { gain = new Param(); }
class Oscillator extends Node {
  type = 'sine';
  frequency = new Param();
  onended: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn();
}
class Biquad extends Node {
  type = 'lowpass';
  Q = { value: 1 };
  frequency = new Param();
}
class Compressor extends Node {}

class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  static resumeImpl: () => Promise<void> = () => Promise.resolve();
  static failOscillator = false;
  static initialState = 'running';
  state: string;
  currentTime = 0;
  sampleRate = 8000;
  destination = new Node();
  oscillators: Oscillator[] = [];
  sources: Source[] = [];
  gains: Gain[] = [];
  compressors: Compressor[] = [];
  resume = vi.fn(() => FakeAudioContext.resumeImpl());

  constructor() {
    this.state = FakeAudioContext.initialState;
    FakeAudioContext.instances.push(this);
  }
  createGain(): Gain { const node = new Gain(); this.gains.push(node); return node; }
  createOscillator(): Oscillator {
    if (FakeAudioContext.failOscillator) throw new Error('falla');
    const node = new Oscillator();
    this.oscillators.push(node);
    return node;
  }
  createDynamicsCompressor(): Compressor { const node = new Compressor(); this.compressors.push(node); return node; }
  createBuffer(_channels: number, length: number): { getChannelData: () => Float32Array } {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  }
  createBufferSource(): Source { const node = new Source(); this.sources.push(node); return node; }
  createBiquadFilter(): Biquad { return new Biquad(); }
}

function memoryStorage(initial?: unknown) {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(PREFERENCES_KEY, JSON.stringify(initial));
  return {
    getItem: (key: string) => (data.has(key) ? data.get(key) ?? null : null),
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); },
    clear: () => data.clear(),
  } as Storage;
}

function setPrefs(value: unknown): void {
  localStorage.setItem(PREFERENCES_KEY, JSON.stringify(value));
}

beforeEach(() => {
  FakeAudioContext.instances = [];
  FakeAudioContext.resumeImpl = () => Promise.resolve();
  FakeAudioContext.failOscillator = false;
  FakeAudioContext.initialState = 'running';
  vi.stubGlobal('AudioContext', FakeAudioContext);
  vi.stubGlobal('navigator', {});
  vi.stubGlobal('localStorage', memoryStorage());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('tokens del taller v1.18 (#643)', () => {
  it('declara tokens exactos de día/noche y conserva intactos los valores vigentes', () => {
    expect(KIT_TIMES).toEqual({ tap: 120, ui: 180, nav: 220, capa: 260, largo: 400, fiesta: 800 });
    expect(KIT_DAY_TOKENS).toMatchObject({
      '--k-bg': '#fbf8f1', '--k-ink': '#183551', '--k-dim': '#516173', '--k-rule': '#e1d9ca',
      '--k-rule2': '#8e8474', '--k-edge': '#778692', '--k-field': '#fffdf7', '--k-fillInk': '#fffef9',
      '--k-link': '#204766', '--k-gold': '#805110', '--k-green': '#286048', '--k-red': '#972e31',
      '--k-dangerInk': '#fffef9', '--k-selBg': '#f5ebd5', '--k-sel': '#95652a', '--k-hover': '#f3ede2',
      '--k-raised': '#fffdf8', '--k-scrim': '#18283a6b', '--k-toast': '#183551', '--k-toastInk': '#fffef9',
      '--k-toastLink': '#f6dca8', '--k-vR': '#e07f98', '--k-vG': '#6f9d72', '--k-vK': '#d6a35f',
      '--k-vO': '#f0a23a', '--k-vB': '#7fa3c9', '--k-vC': '#a9c7dd',
      '--t-tap': '120ms', '--t-ui': '180ms', '--t-nav': '220ms', '--t-capa': '260ms',
      '--t-largo': '400ms', '--t-fiesta': '800ms', '--ease-out': 'cubic-bezier(.2,.8,.2,1)',
      '--ease-io': 'cubic-bezier(.4,0,.6,1)', '--k-rCtl': '10px', '--k-rBtn': '14px',
      '--k-rCard': '18px', '--k-rSheet': '24px', '--k-serif': '"Serif","MCaslon",Georgia,serif',
      '--k-sans': '"Sans","MFranklin","Segoe UI",system-ui,sans-serif',
    });
    expect(KIT_NIGHT_TOKENS).toMatchObject({
      '--k-bg': '#16232d', '--k-ink': '#f2e6d2', '--k-dim': '#cdc6b8', '--k-rule': '#3b4f5c',
      '--k-rule2': '#8e8474', '--k-edge': '#90a2aa', '--k-field': '#1c2c38', '--k-fillInk': '#16232d',
      '--k-fillShadow': 'none', '--k-link': '#c8dfee', '--k-gold': '#efc17b', '--k-green': '#a9d8b7',
      '--k-red': '#ffb5a8', '--k-dangerInk': '#351c1c', '--k-selBg': '#38302b', '--k-sel': '#efc17b',
      '--k-hover': '#20323f', '--k-raised': '#263946', '--k-scrim': '#05090dcc', '--k-toast': '#0b141b',
      '--k-toastInk': '#f2e6d2', '--k-toastLink': '#c8dfee', '--k-vR': '#f0a3b6', '--k-vG': '#9cc79e',
      '--k-vK': '#e8c08a', '--k-vO': '#f6bf6b', '--k-vB': '#a9c3e0', '--k-vC': '#8fb3cf',
    });
    expect(KIT_SPACE).toEqual({
      '--s1': '4px', '--s2': '8px', '--s3': '12px', '--s4': '16px',
      '--s5': '20px', '--s6': '24px', '--s7': '32px', '--s8': '40px',
    });
    expect(KIT_TYPE).toEqual({
      '--fs-title': '32px', '--fs-money': '28px', '--fs-sect': '22px', '--fs-t3': '20px',
      '--fs-head': '17px', '--fs-body': '16px', '--fs-sub': '15px', '--fs-foot': '13px', '--fs-cap': '12px',
    });
    expect(kit118Layer.startsWith('@layer kit118{')).toBe(true);
    expect(kit118Layer).toContain('html.kit{');
    expect(kit118Layer).toContain('html.kit.night{');
    expect(kit118Layer).toContain('--s1:4px;--s2:8px;');
    expect(kit118Layer).toContain('--s7:32px;--s8:40px;');
    expect(kit118Layer).toContain('--fs-title:32px;--fs-money:28px;');
    expect(kit118Layer).toContain('--fs-foot:13px;--fs-cap:12px;');
    expect(themeStyle117).toContain(kit118Layer);
    expect(themeStyle117).toContain('--ink:#f2e6d2');
    expect(motion).toMatchObject({ press: 120, release: 100, noticeEnter: 200, noticeExit: 150, noticeReducedEnter: 150 });
    expect(motionTokens).toMatchObject({ state: 120, press: 100, sheetWeb: 260, toastEnter: 220, reduced: 120 });
    expect(spacing).toEqual({ s4: 4, s8: 8, s12: 12, s16: 16, page: 20, s24: 24, s32: 32 });
    expect(radii).toEqual({ control: 12, field: 12, button: 12, thumb: 12, card: 12, sheet: 12, pill: 9999 });
    expect(SIZES).toEqual({ titulo: 30, cifra: 22, fuerte: 17, texto: 15, nota: 13 });
  });
});

describe('servicio web del taller v1.18 (#643)', () => {
  it('mantiene ambos interruptores apagados por defecto, independientes y con alias guardados', async () => {
    const vibrate = vi.fn(() => true);
    vi.stubGlobal('navigator', { vibrate });
    const defaults = await import('./kitWeb');
    defaults.kitVictory();
    defaults.kitPencil();
    defaults.kitHaptic('exito');
    expect(FakeAudioContext.instances).toHaveLength(0);
    expect(vibrate).not.toHaveBeenCalled();

    vi.resetModules();
    setPrefs({ sounds: true, vibration: false });
    const soundOnly = await import('./kitWeb');
    soundOnly.kitVictory();
    soundOnly.kitPencil();
    soundOnly.kitHaptic('exito');
    expect(FakeAudioContext.instances[0]!.oscillators).toHaveLength(13);
    expect(FakeAudioContext.instances[0]!.sources).toHaveLength(1);
    expect(vibrate).not.toHaveBeenCalled();

    vi.resetModules();
    FakeAudioContext.instances = [];
    setPrefs({ audio: false, vibration: true });
    const vibrationOnly = await import('./kitWeb');
    vibrationOnly.kitVictory();
    vibrationOnly.kitPencil();
    vibrationOnly.kitCue('agua-ola');
    vibrationOnly.kitHaptic('sel');
    vibrationOnly.kitHaptic('paso');
    vibrationOnly.kitHaptic('exito');
    vibrationOnly.kitHaptic('error');
    expect(FakeAudioContext.instances).toHaveLength(0);
    expect(vibrate.mock.calls).toEqual([[[8]], [[12]], [[16, 70, 28]], [[34, 46, 34]]]);
  });

  it('respeta movimiento reducido del sistema o guardado y solo la muestra explícita fuerza el sonido', async () => {
    let systemReduced = true;
    vi.stubGlobal('window', {
      matchMedia: (query: string) => ({ matches: query === '(prefers-reduced-motion: reduce)' && systemReduced }),
    });
    setPrefs({ sounds: true, vibration: true });
    const vibrate = vi.fn(() => true);
    vi.stubGlobal('navigator', { vibrate });
    const mediaCreated = vi.fn();
    class MediaAudio {
      constructor() { mediaCreated(); }
    }
    vi.stubGlobal('Audio', MediaAudio);

    const service = await import('./kitWeb');
    expect(service.kitReducedMotion()).toBe(true);
    service.kitVictory();
    service.kitPreview();
    service.kitPencil();
    service.kitHaptic('exito');
    service.kitCue('agua-ola');
    service.kitCue('firma');
    await Promise.resolve();
    expect(FakeAudioContext.instances).toHaveLength(0);
    expect(vibrate).not.toHaveBeenCalled();
    expect(mediaCreated).not.toHaveBeenCalled();

    systemReduced = false;
    setPrefs({ sounds: true, vibration: true, motion: 'reducido' });
    expect(service.kitReducedMotion()).toBe(true);
    service.kitVictory();
    service.kitPreview();
    service.kitHaptic('exito');
    expect(FakeAudioContext.instances).toHaveLength(0);
    expect(vibrate).not.toHaveBeenCalled();

    setPrefs({ sounds: true, vibration: true, reduceMotion: true, motion: 'sistema' });
    expect(service.kitReducedMotion()).toBe(true);
    setPrefs({ sounds: false, vibration: false, motion: 'sistema' });
    expect(service.kitReducedMotion()).toBe(false);
    service.kitVictory();
    expect(FakeAudioContext.instances).toHaveLength(0);
    service.kitPreview();
    expect(FakeAudioContext.instances).toHaveLength(1);
    expect(FakeAudioContext.instances[0]!.oscillators).toHaveLength(13);
  });

  it('no pierde el primer lápiz por reloj bajo, rechaza duraciones inválidas y no consume debounce si no inicia', async () => {
    setPrefs({ sounds: true, vibration: false });
    let now = 0;
    vi.stubGlobal('performance', { now: () => now });
    const { kitPencil } = await import('./kitWeb');
    kitPencil();
    expect(FakeAudioContext.instances[0]!.sources).toHaveLength(1);
    kitPencil();
    expect(FakeAudioContext.instances[0]!.sources).toHaveLength(1);
    now = 200;
    kitPencil(0);
    kitPencil(Number.POSITIVE_INFINITY);
    kitPencil(-10);
    expect(FakeAudioContext.instances[0]!.sources).toHaveLength(1);
    now = 250;
    kitPencil();
    expect(FakeAudioContext.instances[0]!.sources).toHaveLength(2);
    now = 500;
    kitPencil(1500);
    expect(FakeAudioContext.instances[0]!.sources).toHaveLength(3);
    const capped = FakeAudioContext.instances[0]!.sources[2]!;
    const stopAt = capped.stop.mock.calls[0]?.[0] as number;
    expect(stopAt).toBeCloseTo(0.855, 5);
    await Promise.resolve();

    vi.resetModules();
    FakeAudioContext.instances = [];
    vi.stubGlobal('AudioContext', undefined);
    now = 10;
    const absent = await import('./kitWeb');
    expect(() => absent.kitPencil()).not.toThrow();
    vi.stubGlobal('AudioContext', FakeAudioContext);
    now = 20;
    absent.kitPencil();
    expect(FakeAudioContext.instances[0]!.sources).toHaveLength(1);
  });

  it('no solapa fanfarrias repetidas, desconecta nodos finitos y se recupera de ausencia, rechazo, cierre o falla', async () => {
    setPrefs({ sounds: true, vibration: true });
    const { kitVictory, kitHaptic } = await import('./kitWeb');
    kitVictory();
    const context = FakeAudioContext.instances[0]!;
    const firstOscillators = [...context.oscillators];
    const firstGains = [...context.gains];
    kitVictory();
    expect(FakeAudioContext.instances).toHaveLength(1);
    expect(context.oscillators).toHaveLength(26);
    expect(firstOscillators.every((oscillator) => oscillator.disconnected)).toBe(true);
    expect(firstGains.every((gain) => gain.disconnected)).toBe(true);
    const secondOscillators = context.oscillators.slice(13);
    for (const oscillator of secondOscillators) oscillator.onended?.();
    expect(secondOscillators.every((oscillator) => oscillator.disconnected)).toBe(true);
    expect(context.gains.every((gain) => gain.disconnected)).toBe(true);
    expect(context.compressors.every((compressor) => compressor.disconnected)).toBe(true);

    vi.resetModules();
    setPrefs({ sounds: true, vibration: true });
    vi.stubGlobal('navigator', { vibrate: vi.fn(() => Promise.reject(new Error('sin permiso'))) });
    vi.stubGlobal('AudioContext', undefined);
    const absent = await import('./kitWeb');
    expect(() => absent.kitVictory()).not.toThrow();
    expect(() => absent.kitPencil()).not.toThrow();
    expect(() => absent.kitHaptic('exito')).not.toThrow();

    vi.resetModules();
    FakeAudioContext.instances = [];
    FakeAudioContext.resumeImpl = () => Promise.reject(new Error('bloqueado'));
    FakeAudioContext.initialState = 'suspended';
    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.stubGlobal('navigator', { vibrate: vi.fn(() => Promise.reject(new Error('sin permiso'))) });
    const rejecting = await import('./kitWeb');
    expect(() => rejecting.kitVictory()).not.toThrow();
    expect(() => rejecting.kitHaptic('exito')).not.toThrow();
    await Promise.resolve();
    FakeAudioContext.resumeImpl = () => Promise.resolve();
    rejecting.kitVictory();
    expect(FakeAudioContext.instances).toHaveLength(2);
    FakeAudioContext.instances[1]!.state = 'closed';
    rejecting.kitVictory();
    expect(FakeAudioContext.instances).toHaveLength(3);
    FakeAudioContext.failOscillator = true;
    expect(() => rejecting.kitVictory()).not.toThrow();
    FakeAudioContext.failOscillator = false;
    rejecting.kitVictory();
    expect(FakeAudioContext.instances).toHaveLength(4);

    vi.resetModules();
    class ThrowingAudioContext {
      constructor() { throw new Error('sin audio'); }
    }
    vi.stubGlobal('AudioContext', ThrowingAudioContext);
    const throwing = await import('./kitWeb');
    expect(() => throwing.kitVictory()).not.toThrow();
    expect(() => throwing.kitPencil()).not.toThrow();
  });
});
