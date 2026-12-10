import * as SQLite from 'expo-sqlite';
import type { RecordStore } from '../../../shared/src/protocol/store';
import { openEncryptedStore, openScratchEncryptedStore } from '../storage/sqlite-store';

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

export async function openPlatformStore(_passphrase?: string): Promise<PlatformStore> {
  return openEncryptedStore('maca.db');
}

export async function verifyPassphrase(_passphrase: string): Promise<void> {
  // Not used on the phone: the inactivity lock asks for PIN or biometrics.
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
