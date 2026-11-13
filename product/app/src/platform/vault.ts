// Web implementation: the device credential lives with the local data in IndexedDB. In the product the
// store is opened with the passphrase codec (web-crypto.ts), so the credential is encrypted like the rest (D-020).
import type { RecordStore } from '../../../shared/src/protocol/store';

export async function readCredential(store: RecordStore): Promise<string | null> {
  return store.getMeta('credential');
}

export async function saveCredential(store: RecordStore, credential: string): Promise<void> {
  await store.setMeta({ credential });
}

export async function clearCredential(store: RecordStore): Promise<void> {
  await store.setMeta({ credential: null });
}
