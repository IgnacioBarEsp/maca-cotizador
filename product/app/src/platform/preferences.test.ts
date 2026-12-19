import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { saveSessionPreferences, LEGACY_REMINDERS_META } from '../shell/sessionPreferences';
import { UnlinkedTransport } from '../sync/http-transport';
import { DEFAULT_PREFERENCES, PREFERENCES_KEY, WEB_DEFAULT_PREFERENCES, createPreferenceStore } from './preferences-store';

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
  it('web lee los valores por defecto con sonido y vibración apagados y los conserva al volver a abrir', async () => {
    expect(DEFAULT_PREFERENCES).toMatchObject({ vibration: true, sounds: true });
    expect(WEB_DEFAULT_PREFERENCES).toMatchObject({ vibration: false, sounds: false });
    const values = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });
    const { phonePreferences } = await import('./preferences');
    await phonePreferences.load();
    expect(phonePreferences.getSnapshot()).toEqual({ vibration: false, sounds: false, reminders: false, motion: 'sistema' });
    const updated = { vibration: false, sounds: false, reminders: true, motion: 'reducido' } as const;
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
    const updated = { vibration: false, sounds: false, reminders: false, motion: 'reducido' } as const;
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
    const local = createPreferenceStore({ read: async () => '{"vibration":"false","sounds":"no","reminders":true,"motion":"otro"}', write });
    await local.load();
    expect(local.getSnapshot()).toEqual({ ...DEFAULT_PREFERENCES, reminders: true });
    await expect(local.save({ vibration: false })).rejects.toThrow('sin espacio');
    expect(local.getSnapshot().vibration).toBe(true);
    await Promise.all([local.save({ vibration: false }), local.save({ motion: 'reducido' })]);
    expect(local.getSnapshot()).toEqual({ vibration: false, sounds: true, reminders: true, motion: 'reducido' });
  });

  it('enciende los sonidos al leer preferencias guardadas antes de que existieran', async () => {
    const local = createPreferenceStore({ read: async () => '{"vibration":false,"reminders":false,"motion":"sistema"}', write: async () => {} });
    await local.load();
    expect(local.getSnapshot()).toEqual({ vibration: false, sounds: true, reminders: false, motion: 'sistema' });
  });

  it('el manejador de sesión guarda preferencias sin escribir registros, bandeja ni red', async () => {
    const data = new MemoryRecordStore();
    const engine = new SyncEngine(data, new UnlinkedTransport(), { deviceId: 'ficticio', deviceCode: 'L0' }, () => 'ficticio');
    const sync = vi.spyOn(engine, 'sync');
    const push = vi.spyOn(engine, 'update');
    const putMeta = vi.spyOn(data, 'setMeta');
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const before = { records: await data.listRecords(), pending: await data.listPending() };
    const write = vi.fn(async () => {});
    const local = createPreferenceStore({ read: async () => null, write });
    const session = { linkedCode: 'L0', store: data, engine };
    const refresh = vi.fn(async () => {});
    await saveSessionPreferences({ vibration: false, sounds: false, reminders: true, motion: 'reducido' }, local, session, true, refresh);
    expect(refresh).toHaveBeenCalledWith(session, true);
    expect(write).toHaveBeenCalledOnce();
    expect(putMeta).not.toHaveBeenCalled();
    expect(sync).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(await data.listPending()).toEqual(before.pending);
    expect(await data.listRecords()).toEqual(before.records);
  });

  it('actualiza, apaga el aviso y la versión anterior también lo lee apagado', async () => {
    const data = new MemoryRecordStore();
    await data.setMeta({ [LEGACY_REMINDERS_META]: 'yes' });
    const local = createPreferenceStore({ read: async () => null, write: async () => {} });
    await local.load(async () => (await data.getMeta(LEGACY_REMINDERS_META)) === 'yes');
    expect(local.getSnapshot().reminders).toBe(true);
    const session = { linkedCode: 'L0', store: data };
    const refresh = vi.fn(async () => {});
    await saveSessionPreferences({ reminders: false }, local, session, true, refresh);
    expect(local.getSnapshot().reminders).toBe(false);
    expect(await data.getMeta(LEGACY_REMINDERS_META)).toBe('no');
    expect(refresh).toHaveBeenCalledWith(session, false);
    expect(await data.listPending()).toEqual([]);
  });

  it.each([[false, 'L0'], [true, null]] as const)('omite la activación con soporte %s y cuenta %s', async (supported, linkedCode) => {
    const data = new MemoryRecordStore();
    const device = { save: vi.fn(async () => {}) };
    const request = vi.fn(async () => {});
    await saveSessionPreferences({ reminders: true, vibration: false }, device, { linkedCode, store: data }, supported, request);
    expect(device.save).toHaveBeenCalledExactlyOnceWith({ vibration: false });
    expect(request).not.toHaveBeenCalled();
    expect(await data.getMeta(LEGACY_REMINDERS_META)).toBeNull();
  });
});
