// Web implementation. Metro picks store.native.ts on Android and iPhone.
// The web store is IndexedDB encrypted with AES-GCM under a key derived from the user's passphrase (D-020):
// the passphrase opens the app, and the key lives only in memory while the tab is open.
import type { RecordStore } from '../../../shared/src/protocol/store';
import { IndexedDbRecordStore } from '../storage/indexeddb-store';
import { keyringExists, unlockWithPassphrase } from '../storage/web-crypto';

const NAME = 'maca';

export const storageLine = 'Tus datos están en este navegador, protegidos con tu clave secreta.';
/** The web opens with a passphrase; the phone opens with PIN or biometrics (lock.native.ts). */
export const usesPassphrase = true;

export interface PlatformStore {
  store: RecordStore;
  notice: string | null;
  freshDatabase: boolean;
}

export async function passphraseExists(): Promise<boolean> {
  return keyringExists(NAME);
}

/** Opens the encrypted store; the first call sets the passphrase. Throws "Frase de acceso incorrecta." */
export async function openPlatformStore(passphrase?: string): Promise<PlatformStore> {
  if (!passphrase) throw new Error('Escribe tu clave secreta.');
  const fresh = !(await passphraseExists());
  const codec = await unlockWithPassphrase(NAME, passphrase);
  const store = await IndexedDbRecordStore.open(NAME, indexedDB, codec);
  // A new passphrase never reads data sealed with an old key: start from an empty store and link again.
  if (fresh) await store.wipe();
  return { store, notice: null, freshDatabase: fresh };
}

/** Checks the passphrase again for the inactivity lock, without reopening the store. */
export async function verifyPassphrase(passphrase: string): Promise<void> {
  await unlockWithPassphrase(NAME, passphrase);
}

/**
 * A forgotten passphrase means wiping this browser's copy; unsynced changes are lost. The open store is closed first,
 * and the promise settles only when the deletion really finished: resolving on "blocked" let the next open queue
 * behind a deletion that never ended (review M3).
 */
export async function forgetLocalData(openStore?: RecordStore | null): Promise<void> {
  (openStore as { close?: () => unknown } | null | undefined)?.close?.();
  await Promise.all([NAME, `${NAME}-llave`].map((name) => new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(name);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error('No se pudo borrar la copia de este navegador.'));
  })));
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
