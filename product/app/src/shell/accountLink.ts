// Which account the local data belong to, and what signing in does with them (#262).
// Kept apart from useSession so the decisions can be tested without React or the phone.
import type { RecordStore } from '../../../shared/src/protocol/store';

export const UID_META = 'uid';

export type LocalLink =
  | { kind: 'linked'; deviceId: string; deviceCode: string; credential: string }
  | { kind: 'local' };

/** Reads the device link saved with the local data. */
export async function readLocalLink(store: RecordStore, readCredential: (store: RecordStore) => Promise<string | null>): Promise<LocalLink> {
  const deviceId = await store.getMeta('deviceId');
  const deviceCode = await store.getMeta('deviceCode');
  const credential = await readCredential(store);
  if (deviceId && deviceCode && credential) return { kind: 'linked', deviceId, deviceCode, credential };
  return { kind: 'local' };
}

export interface LinkInput {
  deviceId: string | null;
  syncState: string | null;
  canRenew: boolean;
  storedUid: string | null;
  signedInUid: string | null;
  unsent: number;
  discardUnsent: boolean;
}

export type LinkPlan = { kind: 'renew'; deviceId: string } | { kind: 'first-link' };

/** What a sign-in does with the data already on the phone. */
export function planLink(input: LinkInput): LinkPlan {
  if (input.deviceId && input.canRenew && input.syncState === 'needs_password') return { kind: 'renew', deviceId: input.deviceId };
  return { kind: 'first-link' };
}
