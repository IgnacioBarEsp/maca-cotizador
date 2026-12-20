import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_PREFERENCES, PREFERENCES_KEY, WEB_DEFAULT_PREFERENCES } from '../platform/preferences-store';
import {
  DEFAULT_PREFS117,
  applyPrefs117Classes,
  clearPrefs117Classes,
  defaultPrefs117,
  loadPrefs117,
  readPrefs117,
  resolveStill117,
  resolveTheme117,
  savePrefs117,
  subscribePrefs117,
  type Prefs117,
} from './prefs117';
import { THEME_STYLE117_ID, ensureThemeStyle117, themeStyle117 } from './themeStyle117';

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key: string) => (data.has(key) ? data.get(key) ?? null : null),
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
    clear: () => data.clear(),
    key: (index: number) => Array.from(data.keys())[index] ?? null,
    get length() {
      return data.size;
    },
  } as Storage;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('prefs117', () => {
  it('usa los valores por defecto v1.17 con web apagado y nativo como hoy, desde una sola fuente', () => {
    expect(DEFAULT_PREFERENCES).toMatchObject({ sounds: true, vibration: true });
    expect(WEB_DEFAULT_PREFERENCES).toMatchObject({ sounds: false, vibration: false });
    expect(DEFAULT_PREFS117).toEqual({
      appearance: 'day',
      audio: false,
      vibration: false,
      reduceMotion: WEB_DEFAULT_PREFERENCES.motion === 'reducido',
      large: false,
      pin: false,
      presentationView: 'grouped',
    });
    expect(DEFAULT_PREFS117.audio).toBe(WEB_DEFAULT_PREFERENCES.sounds);
    expect(DEFAULT_PREFS117.vibration).toBe(WEB_DEFAULT_PREFERENCES.vibration);
    expect(defaultPrefs117).toBe(DEFAULT_PREFS117);
    expect(readPrefs117(null)).toEqual(DEFAULT_PREFS117);
    expect(readPrefs117(undefined)).toEqual(DEFAULT_PREFS117);
  });

  it('tolera basura sin lanzar y sin mutar la entrada', () => {
    const junk: unknown[] = [
      '',
      'no es json',
      '{',
      'null',
      '[]',
      null,
      undefined,
      123,
      true,
      [],
      [1, 2, 3],
      { appearance: 'mañana', audio: 'sí', vibration: 1, reduceMotion: 'no', large: 0, pin: 'true' },
    ];
    for (const raw of junk) {
      expect(readPrefs117(raw)).toEqual(DEFAULT_PREFS117);
    }
    const input = { appearance: 'night', audio: true };
    const snapshot = { ...input };
    readPrefs117(input);
    expect(input).toEqual(snapshot);
  });

  it('lee cada campo booleano y de apariencia', () => {
    expect(readPrefs117({ appearance: 'night' }).appearance).toBe('night');
    expect(readPrefs117({ appearance: 'device' }).appearance).toBe('device');
    expect(readPrefs117({ appearance: 'day' }).appearance).toBe('day');
    expect(readPrefs117({ audio: true }).audio).toBe(true);
    expect(readPrefs117({ vibration: true }).vibration).toBe(true);
    expect(readPrefs117({ reduceMotion: true }).reduceMotion).toBe(true);
    expect(readPrefs117({ large: true }).large).toBe(true);
    expect(readPrefs117({ pin: true }).pin).toBe(true);
    expect(readPrefs117({
      appearance: 'device',
      audio: false,
      vibration: false,
      reduceMotion: true,
      large: true,
      pin: true,
      presentationView: 'separate',
    })).toEqual<Prefs117>({
      appearance: 'device',
      audio: false,
      vibration: false,
      reduceMotion: true,
      large: true,
      pin: true,
      presentationView: 'separate',
    });
  });

  it('lee la cadena JSON y conserva los nombres anteriores del dispositivo', () => {
    expect(readPrefs117('{"appearance":"night","audio":true,"vibration":true,"reduceMotion":true,"large":true,"pin":true}')).toEqual({
      appearance: 'night',
      audio: true,
      vibration: true,
      reduceMotion: true,
      large: true,
      pin: true,
      presentationView: 'grouped',
    });
    expect(readPrefs117({ sounds: false, vibration: false, motion: 'reducido' })).toEqual({
      ...DEFAULT_PREFS117,
      audio: false,
      vibration: false,
      reduceMotion: true,
    });
  });

  it('la vista de presentaciones usa Agrupadas para settings viejos y valores inválidos', () => {
    expect(readPrefs117({ appearance: 'night', audio: true }).presentationView).toBe('grouped');
    expect(readPrefs117('{"appearance":"night","sounds":true}').presentationView).toBe('grouped');
    for (const presentationView of ['', 'grid', 'GROUPED', 'separate ', null, 0, 1, true, {}, []]) {
      expect(readPrefs117({ presentationView }).presentationView).toBe('grouped');
    }
    expect(readPrefs117({ presentationView: 'grouped' }).presentationView).toBe('grouped');
    expect(readPrefs117({ presentationView: 'separate' }).presentationView).toBe('separate');

    const input = { appearance: 'night', presentationView: 'separate', otroAjuste: 'se conserva' };
    const snapshot = { ...input };
    const read = readPrefs117(input);
    expect(read.presentationView).toBe('separate');
    expect(read.appearance).toBe('night');
    expect(input).toEqual(snapshot);
  });

  it('guarda la vista sin pisar otros ajustes, recarga al día y notifica', () => {
    const store = memoryStorage();
    vi.stubGlobal('localStorage', store);
    store.setItem(PREFERENCES_KEY, JSON.stringify({
      appearance: 'night',
      audio: true,
      otroAjuste: 'se conserva',
    }));
    expect(loadPrefs117()).toMatchObject({
      appearance: 'night',
      audio: true,
      presentationView: 'grouped',
    });

    let notified = 0;
    const unsubscribe = subscribePrefs117(() => { notified += 1; });
    savePrefs117({ ...loadPrefs117(), presentationView: 'separate' });
    expect(notified).toBe(1);
    expect(JSON.parse(store.getItem(PREFERENCES_KEY) ?? '{}')).toMatchObject({
      appearance: 'night',
      audio: true,
      presentationView: 'separate',
      otroAjuste: 'se conserva',
    });
    expect(loadPrefs117().presentationView).toBe('separate');

    savePrefs117({ ...loadPrefs117(), presentationView: 'grouped' });
    expect(notified).toBe(2);
    expect(loadPrefs117().presentationView).toBe('grouped');
    unsubscribe();
    savePrefs117({ ...loadPrefs117(), presentationView: 'separate' });
    expect(notified).toBe(2);
  });

  it('resolveTheme117 resuelve dispositivo según el sistema', () => {
    expect(resolveTheme117('day', false)).toBe('day');
    expect(resolveTheme117('day', true)).toBe('day');
    expect(resolveTheme117('night', false)).toBe('night');
    expect(resolveTheme117('night', true)).toBe('night');
    expect(resolveTheme117('device', false)).toBe('day');
    expect(resolveTheme117('device', true)).toBe('night');
  });

  it('guarda en la clave compartida, avisa al shell y aplica night, still y amplio', () => {
    const store = memoryStorage();
    vi.stubGlobal('localStorage', store);
    expect(loadPrefs117()).toEqual(DEFAULT_PREFS117);

    let notified = 0;
    const unsubscribe = subscribePrefs117(() => { notified += 1; });
    const saved: Prefs117 = {
      appearance: 'device',
      audio: false,
      vibration: false,
      reduceMotion: true,
      large: true,
      pin: true,
      presentationView: 'separate',
    };
    savePrefs117(saved);
    expect(notified).toBe(1);
    expect(JSON.parse(store.getItem(PREFERENCES_KEY) ?? '{}')).toMatchObject({
      appearance: 'device',
      audio: false,
      vibration: false,
      reduceMotion: true,
      large: true,
      pin: true,
      presentationView: 'separate',
      sounds: false,
      motion: 'reducido',
    });
    expect(loadPrefs117()).toEqual(saved);
    unsubscribe();

    const classes = new Set<string>();
    const root = {
      classList: {
        toggle(name: string, force?: boolean) {
          if (force) classes.add(name);
          else classes.delete(name);
          return force;
        },
      },
    };
    expect(applyPrefs117Classes(root, saved, false)).toEqual({ night: false, still: true, amplio: true });
    expect([...classes].sort()).toEqual(['amplio', 'still']);
    expect(applyPrefs117Classes(root, saved, true)).toEqual({ night: true, still: true, amplio: true });
    expect([...classes].sort()).toEqual(['amplio', 'night', 'still']);
    expect(applyPrefs117Classes(root, { ...saved, appearance: 'night', reduceMotion: false, large: false }, false))
      .toEqual({ night: true, still: false, amplio: false });
    expect([...classes]).toEqual(['night']);
  });

  it('still se activa con reduce-motion del sistema aunque la preferencia guardada no lo pida, y se limpia al desmontar', () => {
    const classes = new Set<string>();
    const root = {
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
    };
    const calm: Prefs117 = { ...DEFAULT_PREFS117, appearance: 'night', large: true, reduceMotion: false };
    expect(resolveStill117(calm, true)).toBe(true);
    expect(resolveStill117({ ...calm, reduceMotion: true }, false)).toBe(true);
    expect(resolveStill117(calm, false)).toBe(false);
    expect(applyPrefs117Classes(root, calm, false, true)).toEqual({ night: true, still: true, amplio: true });
    expect([...classes].sort()).toEqual(['amplio', 'night', 'still']);
    expect(applyPrefs117Classes(root, calm, false, false)).toEqual({ night: true, still: false, amplio: true });
    expect([...classes].sort()).toEqual(['amplio', 'night']);
    clearPrefs117Classes(root);
    expect([...classes]).toEqual([]);
  });

  it('el tema global incluye las clases y la noche con los selectores 117', () => {
    expect(themeStyle117).toContain('html.amplio{font-size:140%}');
    expect(themeStyle117).toContain('html.still *');
    expect(themeStyle117).toContain('html.night');
    expect(themeStyle117).toContain('--ink:#f2e6d2');
    expect(themeStyle117).toContain('html.night .answer117.book117.orders117 .agBoard .agDate');
    expect(themeStyle117).not.toContain('rgba(24,62,118,.42)');

    const appended: Array<{ id?: string; textContent?: string }> = [];
    const head = {
      appendChild(node: { id?: string; textContent?: string }) {
        appended.push(node);
        return node;
      },
    };
    const doc = {
      head,
      documentElement: { appendChild: head.appendChild },
      getElementById: (id: string) => appended.find((node) => node.id === id) ?? null,
      querySelector: () => null,
      createElement: () => ({ id: '', textContent: '' }),
    } as unknown as Document;
    ensureThemeStyle117(doc);
    ensureThemeStyle117(doc);
    expect(appended).toHaveLength(1);
    expect(appended[0]).toMatchObject({ id: THEME_STYLE117_ID, textContent: themeStyle117 });
  });
});
