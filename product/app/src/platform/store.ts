// Web implementation. Metro picks store.native.ts on Android and iPhone.
// The web store is IndexedDB encrypted with AES-GCM (D-020). With «Máxima seguridad» on, the data key is wrapped by the
// user's passphrase and lives only in memory while the tab is open; off (the default), it stays in this browser.
import type { RecordStore } from '../../../shared/src/protocol/store';
import { IndexedDbRecordStore } from '../storage/indexeddb-store';
import { keyringExists, lockWithPassphrase, openWithDeviceKey, unlockToDeviceKey, unlockWithPassphrase, verifyWithPassphrase } from '../storage/web-crypto';

export function workshopStoreName117(workshop: string | undefined): string {
  if (workshop === undefined) return 'maca';
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(workshop)) {
    throw new Error('Identificador de taller no válido: no se usarán datos.');
  }
  return 'maca-w' + workshop.length + '-' + workshop;
}

if (process.env.EXPO_PUBLIC_STORAGE_WORKSHOP !== undefined && process.env.EXPO_PUBLIC_STORAGE_WORKSHOP !== process.env.EXPO_PUBLIC_WORKSHOP_ID) {
  throw new Error('No se pudo abrir este taller. Revisa el enlace y vuelve a intentarlo.');
}
const NAME = workshopStoreName117(process.env.EXPO_PUBLIC_STORAGE_WORKSHOP);

export const storageLine = 'Tus datos están en este navegador, guardados y cifrados.';
/** With «Máxima seguridad» the web opens with a passphrase; the phone opens with PIN or biometrics (lock.native.ts). */
export const usesPassphrase = true;

export interface PlatformStore {
  store: RecordStore;
  notice: string | null;
  freshDatabase: boolean;
}

export async function passphraseExists(): Promise<boolean> {
  return keyringExists(NAME);
}

/**
 * «Máxima seguridad» on the web is the passphrase itself: a browser that already had one keeps it on (migration), and a
 * new one starts off. `freshDatabase` is not needed here.
 */
export async function readMaxSecurity(_freshDatabase: boolean): Promise<boolean> {
  return keyringExists(NAME);
}

/** On: the passphrase wraps the data key. Off: the current passphrase gives the key back to this browser. */
export async function writeMaxSecurity(on: boolean, passphrase = ''): Promise<void> {
  if (on) await lockWithPassphrase(NAME, passphrase);
  else await unlockToDeviceKey(NAME, passphrase);
}

/**
 * Opens the encrypted store. With «Máxima seguridad» on it needs the passphrase ("Esa clave no es la correcta.");
 * off, it opens with the key kept in this browser. A passphrase given without a keyring (after «Olvidé mi clave»)
 * turns the option on.
 */
export async function openPlatformStore(passphrase?: string): Promise<PlatformStore> {
  const locked = await keyringExists(NAME);
  if (locked && !passphrase) throw new Error('Escribe tu clave secreta.');
  let fresh = false;
  let codec;
  if (locked) codec = await unlockWithPassphrase(NAME, passphrase!);
  else {
    const device = await openWithDeviceKey(NAME);
    fresh = device.fresh;
    codec = device.codec;
    if (passphrase) {
      await lockWithPassphrase(NAME, passphrase);
      codec = await unlockWithPassphrase(NAME, passphrase);
    }
  }
  const store = await IndexedDbRecordStore.open(NAME, indexedDB, codec);
  // A new key never reads data sealed with an old one: start from an empty store and link again.
  if (fresh) await store.wipe();
  return { store, notice: null, freshDatabase: fresh };
}

/**
 * Checks the passphrase again for the inactivity lock, without reopening the store. False when there is no passphrase
 * any more (turned off elsewhere): it never creates one.
 */
export async function verifyPassphrase(passphrase: string): Promise<boolean> {
  return verifyWithPassphrase(NAME, passphrase);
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
