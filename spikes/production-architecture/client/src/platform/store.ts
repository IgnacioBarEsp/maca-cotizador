// Web implementation. Metro picks store.native.ts on Android and iPhone.
import type { RecordStore } from '../../../protocol/src/store';
import { IndexedDbRecordStore } from '../storage/indexeddb-store';

export const storageLabel = 'IndexedDB (web; en producto, cifrado con una llave derivada de la frase de acceso: web-crypto.ts)';

export interface PlatformStore {
  store: RecordStore;
  notice: string | null;
  freshDatabase: boolean;
}

export async function openPlatformStore(): Promise<PlatformStore> {
  return { store: await IndexedDbRecordStore.open('maca-spike'), notice: null, freshDatabase: false };
}

let scratch = 0;

/** Opens a disposable store for the contract suite and returns a cleanup function. */
export async function openScratchStore(): Promise<{ store: RecordStore; dispose: () => Promise<void> }> {
  const name = `contrato-${Date.now()}-${scratch++}`;
  const store = await IndexedDbRecordStore.open(name);
  return {
    store,
    dispose: async () => {
      store.close();
      indexedDB.deleteDatabase(name);
    },
  };
}
