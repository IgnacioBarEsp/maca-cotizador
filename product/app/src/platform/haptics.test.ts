import { afterEach, describe, expect, it, vi } from 'vitest';
import { PREFERENCES_KEY } from './preferences-store';
import { selectionTick, successHaptic } from './haptics';

vi.mock('expo-haptics', () => {
  throw new Error('La web no debe cargar el módulo de hápticos');
});

function memoryStorage(value: unknown) {
  const data = new Map<string, string>();
  if (value !== undefined) data.set(PREFERENCES_KEY, JSON.stringify(value));
  return {
    getItem: (key: string) => (data.has(key) ? data.get(key) ?? null : null),
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); },
  } as Storage;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('hápticos en web', () => {
  it('permite dar feedback visual sin cargar ni llamar al módulo de hápticos', () => {
    expect(selectionTick()).toBeUndefined();
    expect(successHaptic()).toBeUndefined();
  });

  it('sin preferencia guardada no vibra: en web viene apagada por defecto', () => {
    const vibrate = vi.fn(() => true);
    vi.stubGlobal('navigator', { vibrate });
    vi.stubGlobal('localStorage', memoryStorage(undefined));
    selectionTick();
    successHaptic();
    expect(vibrate).not.toHaveBeenCalled();
  });

  it('vibra con navigator.vibrate si existe y respeta «Vibración»', () => {
    const vibrate = vi.fn(() => true);
    vi.stubGlobal('navigator', { vibrate });
    vi.stubGlobal('localStorage', memoryStorage({ vibration: true }));
    selectionTick();
    successHaptic();
    expect(vibrate.mock.calls).toEqual([[10], [[18, 40, 26]]]);

    vibrate.mockClear();
    vi.stubGlobal('localStorage', memoryStorage({ vibration: false }));
    selectionTick();
    successHaptic();
    expect(vibrate).not.toHaveBeenCalled();

    vi.stubGlobal('navigator', {});
    vi.stubGlobal('localStorage', memoryStorage({ vibration: true }));
    expect(() => selectionTick()).not.toThrow();
    expect(() => successHaptic()).not.toThrow();
  });
});
