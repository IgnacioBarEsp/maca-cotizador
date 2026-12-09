export interface DevicePreferences {
  vibration: boolean;
  sounds: boolean;
  reminders: boolean;
  motion: 'sistema' | 'reducido';
}

export const DEFAULT_PREFERENCES: Readonly<DevicePreferences> = Object.freeze({
  vibration: true,
  sounds: true,
  reminders: false,
  motion: 'sistema',
});
export const PREFERENCES_KEY = 'maca-device-preferences-v1';

export function createPreferenceStore(storage: {
  read(key: string): Promise<string | null>;
  write(key: string, json: string): Promise<void>;
}) {
  let snapshot = DEFAULT_PREFERENCES;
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
          const migrated = { ...DEFAULT_PREFERENCES, reminders: true };
          publish(migrated);
          await storage.write(PREFERENCES_KEY, JSON.stringify(migrated));
        }
        return;
      }
      const value = JSON.parse(raw) as Partial<DevicePreferences> | null;
      publish({
        vibration: typeof value?.vibration === 'boolean' ? value.vibration : DEFAULT_PREFERENCES.vibration,
        sounds: typeof value?.sounds === 'boolean' ? value.sounds : DEFAULT_PREFERENCES.sounds,
        reminders: typeof value?.reminders === 'boolean' ? value.reminders : DEFAULT_PREFERENCES.reminders,
        motion: value?.motion === 'reducido' ? 'reducido' : DEFAULT_PREFERENCES.motion,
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
