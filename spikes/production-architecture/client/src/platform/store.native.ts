import * as SQLite from 'expo-sqlite';
import type { RecordStore } from '../../../protocol/src/store';
import { openEncryptedStore, openScratchEncryptedStore } from '../storage/sqlite-store';

export const storageLabel = 'SQLite con SQLCipher (llave de 256 bits en SecureStore)';

export interface PlatformStore {
  store: RecordStore;
  notice: string | null;
  freshDatabase: boolean;
}

export async function openPlatformStore(): Promise<PlatformStore> {
  return openEncryptedStore('maca-spike.db');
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
