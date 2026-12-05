import * as SecureStore from 'expo-secure-store';
import { createSpecialDatesStore } from '../specialDates/dates';

const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export const phoneSpecialDates = createSpecialDatesStore({
  read: (key) => SecureStore.getItemAsync(key, options),
  write: (key, json) => SecureStore.setItemAsync(key, json, options),
});
