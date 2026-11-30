import * as SecureStore from 'expo-secure-store';
import { createPreferenceStore } from './preferences-store';

const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export const phonePreferences = createPreferenceStore({
  read: (key) => SecureStore.getItemAsync(key, options),
  write: (key, json) => SecureStore.setItemAsync(key, json, options),
});
