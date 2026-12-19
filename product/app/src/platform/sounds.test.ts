import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PREFERENCES_KEY } from './preferences-store';

vi.mock('./sound-files', () => ({
  SOUND_FILES: {
    liston: '/sounds/liston.m4a',
    firma: '/sounds/firma.m4a',
    pago: '/sounds/pago.m4a',
    pagoCompleto: '/sounds/pago-completo.m4a',
    agua: '/sounds/agua.m4a',
    petalo: '/sounds/petalo.m4a',
    clienta: '/sounds/clienta.m4a',
  },
}));

const created: FakeAudio[] = [];
let playImpl: (audio: FakeAudio) => Promise<void> = async () => undefined;
class FakeAudio {
  src: string;
  preload = '';
  volume = 1;
  currentTime = 0;
  playCalls = 0;
  constructor(src: string) {
    this.src = src;
    created.push(this);
  }
  play(): Promise<void> {
    this.playCalls += 1;
    return playImpl(this);
  }
}

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key: string) => (data.has(key) ? data.get(key) ?? null : null),
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); },
    clear: () => data.clear(),
    key: (index: number) => Array.from(data.keys())[index] ?? null,
    get length() { return data.size; },
  } as Storage;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  created.length = 0;
  playImpl = async () => undefined;
  vi.stubGlobal('Audio', FakeAudio);
  vi.stubGlobal('localStorage', memoryStorage());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('sonidos en la web', () => {
  it('sin preferencia guardada no suena: en web los sonidos vienen apagados por defecto', async () => {
    const { playSound } = await import('./sounds');
    playSound('agua');
    await settle();
    expect(created).toHaveLength(0);
  });

  it('usa HTMLAudioElement con precarga perezosa, volumen bajo y sin bloquear', async () => {
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify({ sounds: true }));
    const { playSound, soundsSupported } = await import('./sounds');
    expect(soundsSupported).toBe(true);
    expect(created).toHaveLength(0);

    playSound('agua');
    await settle();
    expect(created).toHaveLength(1);
    expect(created[0]!.src).toBe('/sounds/agua.m4a');
    expect(created[0]!.preload).toBe('auto');
    expect(created[0]!.volume).toBe(0.35);
    expect(created[0]!.playCalls).toBe(1);

    playSound('agua');
    await settle();
    expect(created).toHaveLength(1);
    expect(created[0]!.currentTime).toBe(0);
    expect(created[0]!.playCalls).toBe(2);
  });

  it('respeta «Sonidos» apagado y los rechazos de reproducción no lanzan', async () => {
    const store = localStorage;
    store.setItem(PREFERENCES_KEY, JSON.stringify({ sounds: false }));
    const { playSound } = await import('./sounds');
    playSound('firma');
    await settle();
    expect(created).toHaveLength(0);

    store.setItem(PREFERENCES_KEY, JSON.stringify({ audio: false }));
    playSound('firma');
    await settle();
    expect(created).toHaveLength(0);

    store.setItem(PREFERENCES_KEY, JSON.stringify({ audio: true }));
    const rejecting = vi.fn(async () => { throw new Error('autoplay'); });
    playImpl = rejecting;
    expect(() => playSound('firma')).not.toThrow();
    await settle();
    expect(created).toHaveLength(1);
    expect(rejecting).toHaveBeenCalledTimes(1);
  });
});
