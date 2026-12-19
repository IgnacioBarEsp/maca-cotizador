import { WEB_DEFAULT_PREFERENCES, createPreferenceStore } from './preferences-store';

export const phonePreferences = createPreferenceStore({
  async read(key) {
    return localStorage.getItem(key);
  },
  async write(key, json) {
    localStorage.setItem(key, json);
  },
}, WEB_DEFAULT_PREFERENCES);
