import { act, createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PREFERENCES_KEY } from '../platform/preferences-store';
import { fakeScreen } from './mountedDom';
import { usePrefs117Effect, type AppliedPrefs117 } from './usePrefs117Effect';

let applied: AppliedPrefs117 | null = null;

function Probe() {
  applied = usePrefs117Effect();
  return null;
}

const screen = fakeScreen(() => {});

describe('usePrefs117Effect (#548)', () => {
  let classes: Set<string>;
  const mediaState = { dark: false, reduce: false };
  const mediaListeners = new Map<string, Set<() => void>>();

  beforeEach(() => {
    applied = null;
    classes = new Set();
    mediaState.dark = false;
    mediaState.reduce = false;
    mediaListeners.clear();
    (document as unknown as { documentElement: unknown }).documentElement = {
      classList: {
        toggle(name: string, force?: boolean) {
          if (force) classes.add(name);
          else classes.delete(name);
          return Boolean(force);
        },
        remove(...names: string[]) {
          for (const name of names) classes.delete(name);
        },
      },
      appendChild() {},
    };
    const win = window as unknown as {
      matchMedia: (query: string) => unknown;
      addEventListener?: () => void;
      removeEventListener?: () => void;
    };
    win.addEventListener = () => {};
    win.removeEventListener = () => {};
    win.matchMedia = (query: string) => {
      const listeners = mediaListeners.get(query) ?? new Set<() => void>();
      mediaListeners.set(query, listeners);
      return {
        get matches() {
          if (query.includes('prefers-color-scheme: dark')) return mediaState.dark;
          if (query.includes('prefers-reduced-motion: reduce')) return mediaState.reduce;
          return false;
        },
        addEventListener(_event: string, listener: () => void) {
          listeners.add(listener);
        },
        removeEventListener(_event: string, listener: () => void) {
          listeners.delete(listener);
        },
      };
    };
    const data = new Map<string, string>([
      [PREFERENCES_KEY, JSON.stringify({
        appearance: 'night',
        audio: false,
        vibration: false,
        reduceMotion: false,
        large: true,
        pin: false,
      })],
    ]);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => { data.set(key, value); },
      removeItem: (key: string) => { data.delete(key); },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('aplica still si el sistema pide menos movimiento, escucha cambios y quita las clases al desmontar', async () => {
    mediaState.reduce = true;
    await screen.mount(() => createElement(Probe));
    expect(applied?.still).toBe(true);
    expect([...classes].sort()).toEqual(['amplio', 'night', 'still']);

    await act(async () => {
      mediaState.reduce = false;
      for (const listener of mediaListeners.get('(prefers-reduced-motion: reduce)') ?? []) listener();
    });
    await screen.redraw();
    expect(applied?.still).toBe(false);
    expect([...classes].sort()).toEqual(['amplio', 'night']);

    await screen.unmount();
    expect([...classes]).toEqual([]);
  });
});
