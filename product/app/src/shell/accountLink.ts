// Which account the local data belong to, and what signing in does with them (#262).
// Kept apart from useSession so the decisions can be tested without React or the phone.
import { META } from '../../../shared/src/protocol/engine';
import type { RecordStore } from '../../../shared/src/protocol/store';
import { pendingImages } from '../catalog/images';

export const UID_META = 'uid';

export type LocalLink =
  | { kind: 'linked'; deviceId: string; deviceCode: string; credential: string }
  /** The data belong to a linked device but its credential is gone (lost key store, restored backup). */
  | { kind: 'needs-password'; deviceId: string; deviceCode: string }
  | { kind: 'local' };

/** Reads the device link saved with the local data. */
export async function readLocalLink(store: RecordStore, readCredential: (store: RecordStore) => Promise<string | null>): Promise<LocalLink> {
  const deviceId = await store.getMeta('deviceId');
  const deviceCode = await store.getMeta('deviceCode');
  if (!deviceId || !deviceCode || (await store.getMeta(META.syncState)) === 'revoked') return { kind: 'local' };
  const credential = await readCredential(store);
  if (credential) return { kind: 'linked', deviceId, deviceCode, credential };
  // Before #262 this opened as a phone without an account, and the next sign-in wiped the outbox unsent.
  return { kind: 'needs-password', deviceId, deviceCode };
}

/** Everything on the phone that the server has not received: queued changes, changes it refused, photos. */
export async function countUnsent(store: RecordStore): Promise<number> {
  const [pending, failed, photos] = await Promise.all([store.listPending(), store.listFailed(), pendingImages(store)]);
  return pending.length + failed.length + photos;
}

/**
 * The account of a Firebase ID token, read without verifying it. It only decides whether to warn before
 * erasing; the Worker verifies the token and refuses to renew a device of another account.
 */
export function tokenUid(idToken: string): string | null {
  const payload = idToken.split('.')[1];
  if (!payload) return null;
  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(payload.length / 4) * 4, '=');
    const claims = JSON.parse(atob(base64)) as { sub?: unknown; user_id?: unknown };
    const uid = typeof claims.sub === 'string' ? claims.sub : claims.user_id;
    return typeof uid === 'string' && uid !== '' ? uid : null;
  } catch {
    return null;
  }
}

export interface LinkInput {
  deviceId: string | null;
  syncState: string | null;
  /** The session can rotate the credential on the same engine, keeping the outbox. */
  canRenew: boolean;
  storedUid: string | null;
  signedInUid: string | null;
  unsent: number;
  /** The florist already confirmed that the unsent work of the other account can be erased. */
  discardUnsent: boolean;
}

export type LinkPlan =
  | { kind: 'renew'; deviceId: string }
  | { kind: 'first-link' }
  | { kind: 'confirm-discard'; unsent: number };

/** What a sign-in does with the data already on the phone. */
export function planLink(input: LinkInput): LinkPlan {
  // A phone in local mode holds fictitious data only (it never synchronizes): a first link replaces them.
  if (!input.deviceId || !input.canRenew || input.syncState === 'revoked') return { kind: 'first-link' };
  // An unknown account on either side counts as the same: the Worker refuses to renew another account's device.
  const sameAccount = input.storedUid === null || input.signedInUid === null || input.storedUid === input.signedInUid;
  if (sameAccount) return { kind: 'renew', deviceId: input.deviceId };
  if (input.unsent > 0 && !input.discardUnsent) return { kind: 'confirm-discard', unsent: input.unsent };
  return { kind: 'first-link' };
}

/** Starts with «Esta cuenta» so floristError shows it as written. */
export function discardWarning(unsent: number): string {
  const changes = unsent === 1 ? 'un cambio' : `${unsent} cambios`;
  return `Esta cuenta es otra. En este teléfono hay ${changes} de la cuenta anterior sin enviar: si entras, se borran.`;
}
