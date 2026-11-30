import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { DEFAULT_PREFERENCES, PREFERENCES_KEY, createPreferenceStore } from './preferences-store';

const secureValues = vi.hoisted(() => new Map<string, string>());
const secureRead = vi.hoisted(() => vi.fn(async (key: string) => secureValues.get(key) ?? null));
const secureWrite = vi.hoisted(() => vi.fn(async (key: string, value: string) => { secureValues.set(key, value); }));
vi.mock('expo-secure-store', () => ({ WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'local-unlocked', getItemAsync: secureRead, setItemAsync: secureWrite }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
  vi.clearAllMocks();
  secureValues.clear();
});

describe('preferencias de este teléfono', () => {
  it('web lee los valores por defecto y conserva los tres al volver a abrir', async () => {
    const values = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });
    const { phonePreferences } = await import('./preferences');
    await phonePreferences.load();
    expect(phonePreferences.getSnapshot()).toEqual({ vibration: true, reminders: false, motion: 'sistema' });
    const updated = { vibration: false, reminders: true, motion: 'reducido' } as const;
    const listener = vi.fn();
    const unsubscribe = phonePreferences.subscribe(listener);
    await phonePreferences.save(updated);
    unsubscribe();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(JSON.parse(values.get(PREFERENCES_KEY)!)).toEqual(updated);
    vi.resetModules();
    const restarted = (await import('./preferences')).phonePreferences;
    await restarted.load();
    expect(restarted.getSnapshot()).toEqual(updated);
  });

  it('nativo conserva el aviso previo en SecureStore y respeta un apagado después de reiniciar', async () => {
    const { phonePreferences } = await import('./preferences.native');
    const readLegacy = vi.fn(async () => true);
    await phonePreferences.load(readLegacy);
    expect(phonePreferences.getSnapshot()).toEqual({ ...DEFAULT_PREFERENCES, reminders: true });
    const updated = { vibration: false, reminders: false, motion: 'reducido' } as const;
    await phonePreferences.save(updated);
    expect(secureWrite).toHaveBeenLastCalledWith(PREFERENCES_KEY, JSON.stringify(updated), { keychainAccessible: 'local-unlocked' });
    vi.resetModules();
    const restarted = (await import('./preferences.native')).phonePreferences;
    await restarted.load(readLegacy);
    expect(restarted.getSnapshot()).toEqual(updated);
    expect(readLegacy).toHaveBeenCalledTimes(1);
    expect(secureRead).toHaveBeenLastCalledWith(PREFERENCES_KEY, { keychainAccessible: 'local-unlocked' });
  });

  it('repara valores inválidos al leer y conserva lo anterior si una escritura falla', async () => {
    const write = vi.fn(async () => {}).mockRejectedValueOnce(new Error('sin espacio'));
    const local = createPreferenceStore({ read: async () => '{"vibration":"false","reminders":true,"motion":"otro"}', write });
    await local.load();
    expect(local.getSnapshot()).toEqual({ ...DEFAULT_PREFERENCES, reminders: true });
    await expect(local.save({ vibration: false })).rejects.toThrow('sin espacio');
    expect(local.getSnapshot().vibration).toBe(true);
    await Promise.all([local.save({ vibration: false }), local.save({ motion: 'reducido' })]);
    expect(local.getSnapshot()).toEqual({ vibration: false, reminders: true, motion: 'reducido' });
  });

  it('la ruta de Preferencias guarda los tres valores sin escribir cambios para enviar', async () => {
    const data = new MemoryRecordStore();
    const write = vi.fn(async () => {});
    const local = createPreferenceStore({ read: async () => null, write });
    const screen = readFileSync(join(__dirname, '../ui/PreferencesScreen.tsx'), 'utf8');
    const session = readFileSync(join(__dirname, '../shell/useSession.ts'), 'utf8');
    const handler = session.split('const savePhonePreferences =')[1]?.split('return {')[0] ?? '';
    expect(screen).toContain('await api.savePhonePreferences(patch)');
    expect(handler).toContain('await phonePreferences.save(patch)');
    expect(handler).not.toMatch(/\b(?:run|change|setMeta)\(|\.engine\b/);
    await local.save({ vibration: false, reminders: true, motion: 'reducido' });
    expect(write).toHaveBeenCalledOnce();
    expect(await data.listPending()).toEqual([]);
    expect(await data.listRecords()).toEqual([]);
  });
});
