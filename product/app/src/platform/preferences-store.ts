export interface DevicePreferences {
  vibration: boolean;
  sounds: boolean;
  reminders: boolean;
  motion: 'sistema' | 'reducido';
}

export type PreferencesPlatform = 'web' | 'native';

/** Una sola fuente de valores por defecto: web apagada (v1.17), nativo como hoy. */
export function defaultPreferencesFor(platform: PreferencesPlatform): DevicePreferences {
  const web = platform === 'web';
  return {
    vibration: !web,
    sounds: !web,
    reminders: false,
    motion: 'sistema',
  };
}

export const DEFAULT_PREFERENCES: Readonly<DevicePreferences> = Object.freeze(defaultPreferencesFor('native'));
export const WEB_DEFAULT_PREFERENCES: Readonly<DevicePreferences> = Object.freeze(defaultPreferencesFor('web'));
export const PREFERENCES_KEY = 'maca-device-preferences-v1';

export function createPreferenceStore(
  storage: {
    read(key: string): Promise<string | null>;
    write(key: string, json: string): Promise<void>;
  },
  defaults: Readonly<DevicePreferences> = DEFAULT_PREFERENCES,
) {
  let snapshot: Readonly<DevicePreferences> = defaults;
  let loading: Promise<void> | undefined;
  let writes: Promise<unknown> = Promise.resolve();
  const listeners = new Set<() => void>();

  function publish(value: DevicePreferences) {
    snapshot = Object.freeze(value);
    for (const notify of listeners) notify();
  }

  function load(legacyReminders?: () => Promise<boolean>): Promise<void> {
    loading ??= (async () => {
      const raw = await storage.read(PREFERENCES_KEY);
      if (raw === null) {
        if (await legacyReminders?.()) {
          const migrated = { ...defaults, reminders: true };
          publish(migrated);
          await storage.write(PREFERENCES_KEY, JSON.stringify(migrated));
        }
        return;
      }
      const value = JSON.parse(raw) as Partial<DevicePreferences> | null;
      publish({
        vibration: typeof value?.vibration === 'boolean' ? value.vibration : defaults.vibration,
        sounds: typeof value?.sounds === 'boolean' ? value.sounds : defaults.sounds,
        reminders: typeof value?.reminders === 'boolean' ? value.reminders : defaults.reminders,
        motion: value?.motion === 'reducido' ? 'reducido' : defaults.motion,
      });
    })().catch(() => undefined);
    return loading;
  }

  function save(patch: Partial<DevicePreferences>): Promise<void> {
    const write = writes.then(async () => {
      await load();
      const next = { ...snapshot, ...patch };
      await storage.write(PREFERENCES_KEY, JSON.stringify(next));
      publish(next);
    });
    writes = write.catch(() => undefined);
    return write;
  }

  return {
    load,
    save,
    getSnapshot: () => snapshot,
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => { listeners.delete(notify); };
    },
  };
}
