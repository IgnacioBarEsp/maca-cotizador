// Native implementation: the device credential lives in SecureStore, readable only on this device.
import * as SecureStore from 'expo-secure-store';
import type { RecordStore } from '../../../shared/src/protocol/store';
import { SECURE_OPTIONS } from '../storage/sqlite-store';

const CREDENTIAL = 'maca-credential';

export async function readCredential(_store: RecordStore): Promise<string | null> {
  return SecureStore.getItemAsync(CREDENTIAL, SECURE_OPTIONS);
}

export async function saveCredential(_store: RecordStore, credential: string): Promise<void> {
  await SecureStore.setItemAsync(CREDENTIAL, credential, SECURE_OPTIONS);
}

export async function clearCredential(_store: RecordStore): Promise<void> {
  await SecureStore.deleteItemAsync(CREDENTIAL, SECURE_OPTIONS);
}
