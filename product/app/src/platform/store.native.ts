import * as SecureStore from 'expo-secure-store';
import * as SQLite from 'expo-sqlite';
import type { RecordStore } from '../../../shared/src/protocol/store';
import { openEncryptedStore, openScratchEncryptedStore, SECURE_OPTIONS } from '../storage/sqlite-store';

export const storageLine = 'Tus datos están en este teléfono, protegidos y cifrados.';
/** The phone opens with PIN or biometrics (lock.native.ts); the key lives in SecureStore. */
export const usesPassphrase = false;

export interface PlatformStore {
  store: RecordStore;
  notice: string | null;
  freshDatabase: boolean;
}

export async function passphraseExists(): Promise<boolean> {
  return false;
}

const MAX_SECURITY_KEY = 'maca-maxima-seguridad';

/**
 * «Máxima seguridad» on the phone is the system lock at start and after five minutes away. A phone that already had
 * MACA keeps it on (migration); a fresh install starts off. The data stays in SQLCipher either way.
 */
export async function readMaxSecurity(freshDatabase: boolean): Promise<boolean> {
  const stored = await SecureStore.getItemAsync(MAX_SECURITY_KEY, SECURE_OPTIONS);
  if (stored === '1' || stored === '0') return stored === '1';
  const on = !freshDatabase;
  await SecureStore.setItemAsync(MAX_SECURITY_KEY, on ? '1' : '0', SECURE_OPTIONS);
  return on;
}

/** The session asks for PIN or biometrics before calling this; the phone has no passphrase. */
export async function writeMaxSecurity(on: boolean, _passphrase = ''): Promise<void> {
  await SecureStore.setItemAsync(MAX_SECURITY_KEY, on ? '1' : '0', SECURE_OPTIONS);
}

export async function openPlatformStore(_passphrase?: string): Promise<PlatformStore> {
  return openEncryptedStore('maca.db');
}

export async function verifyPassphrase(_passphrase: string): Promise<boolean> {
  // Not used on the phone: the inactivity lock asks for PIN or biometrics.
  return true;
}

export async function forgetLocalData(_openStore?: RecordStore | null): Promise<void> {
  // Not used on the phone: a lost key already starts over in openEncryptedStore.
}

let scratch = 0;

export async function openScratchStore(): Promise<{ store: RecordStore; dispose: () => Promise<void> }> {
  const name = `contrato-${Date.now()}-${scratch++}.db`;
  const store = await openScratchEncryptedStore(name);
  return {
    store,
    dispose: async () => {
      await store.close();
      await SQLite.deleteDatabaseAsync(name);
    },
  };
}
