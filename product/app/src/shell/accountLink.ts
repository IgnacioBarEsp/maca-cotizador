// Which account the local data belong to, and what signing in does with them (#262).
// Kept apart from useSession so the decisions can be tested without React or the phone.
import { META } from '../../../shared/src/protocol/engine';
import type { LocalRecord, RecordStore } from '../../../shared/src/protocol/store';
import { recordKey } from '../../../shared/src/protocol/store';
import type { EntityName, Operation } from '../../../shared/src/protocol/types';
import { pendingImages } from '../catalog/images';

export const UID_META = 'uid';
/** The e-mail the florist signed in with, to name the account whose work waits (P-13). */
export const EMAIL_META = 'accountEmail';
/** Work of other accounts kept on this phone instead of erased (P-13). Survives a first link of another account. */
export const PARKED_META = 'parkedWork';
const IMAGE_QUEUE_META = 'imageQueue';
const imageMeta = (key: string) => `img:${key}`;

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
  const claims = tokenClaims(idToken);
  const uid = typeof claims?.sub === 'string' ? claims.sub : claims?.user_id;
  return typeof uid === 'string' && uid !== '' ? uid : null;
}

export interface LinkInput {
  deviceId: string | null;
  syncState: string | null;
  /** The session can rotate the credential on the same engine, keeping the outbox. */
  canRenew: boolean;
  storedUid: string | null;
  signedInUid: string | null;
  unsent: number;
  /** The florist chose to keep the previous account's unsent work aside on this phone (P-13). */
  keepUnsent: boolean;
  /** Accounts whose work waits aside on this phone. */
  parkedUids: readonly string[];
}

export type LinkPlan =
  | { kind: 'renew'; deviceId: string }
  /** Links this account; `park` keeps the current account's unsent work aside, `restore` brings this account's back. */
  | { kind: 'first-link'; park: boolean; restore: boolean }
  | { kind: 'confirm-switch'; unsent: number };

/** What a sign-in does with the data already on the phone. Nothing unsent is ever erased here (#262, P-13). */
export function planLink(input: LinkInput): LinkPlan {
  const restore = input.signedInUid !== null && input.parkedUids.includes(input.signedInUid);
  // A phone in local mode holds fictitious data only (it never synchronizes): a first link replaces them.
  if (!input.deviceId || !input.canRenew || input.syncState === 'revoked') return { kind: 'first-link', park: false, restore };
  // An unknown account on either side counts as the same: the Worker refuses to renew another account's device.
  const sameAccount = input.storedUid === null || input.signedInUid === null || input.storedUid === input.signedInUid;
  if (sameAccount) return { kind: 'renew', deviceId: input.deviceId };
  if (input.unsent > 0 && !input.keepUnsent) return { kind: 'confirm-switch', unsent: input.unsent };
  return { kind: 'first-link', park: input.unsent > 0, restore };
}

/** Starts with «Esta cuenta» so floristError shows it as written. */
export function switchWarning(unsent: number): string {
  const changes = unsent === 1 ? 'un cambio' : `${unsent} cambios`;
  return `Esta cuenta es otra. En este teléfono hay ${changes} de la cuenta anterior sin enviar: elige qué hacer con ${unsent === 1 ? 'él' : 'ellos'}.`;
}

/** The e-mail of a Firebase ID token, read without verifying it; it only names the account on screen. */
export function tokenEmail(idToken: string): string | null {
  const claims = tokenClaims(idToken);
  return typeof claims?.email === 'string' && claims.email !== '' ? claims.email : null;
}

function tokenClaims(idToken: string): Record<string, unknown> | null {
  const payload = idToken.split('.')[1];
  if (!payload) return null;
  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(payload.length / 4) * 4, '=');
    const claims: unknown = JSON.parse(atob(base64));
    return claims && typeof claims === 'object' ? claims as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

/** What the unsent work is, in the florist's words: orders, payments, clients, quotes, prices and photos. */
export interface UnsentSummary {
  orders: string[];
  payments: number;
  clients: string[];
  quotes: number;
  catalog: number;
  photos: number;
}

const CATALOG: readonly EntityName[] = ['setting', 'material', 'model'];

function summarize(ops: Operation[], records: Map<string, LocalRecord>, photos: number): UnsentSummary {
  const seen = new Set<string>();
  const summary: UnsentSummary = { orders: [], payments: 0, clients: [], quotes: 0, catalog: 0, photos };
  for (const op of ops) {
    const key = recordKey(op.entity, op.entityId);
    if (seen.has(key)) continue;
    seen.add(key);
    const fields = records.get(key)?.fields ?? op.fields;
    if (op.entity === 'order') summary.orders.push(typeof fields.folio === 'string' ? fields.folio : '');
    else if (op.entity === 'payment') summary.payments += 1;
    else if (op.entity === 'client') summary.clients.push(typeof fields.name === 'string' ? fields.name : '');
    else if (op.entity === 'quote') summary.quotes += 1;
    else if (CATALOG.includes(op.entity)) summary.catalog += 1;
    // A sale captured with its payment carries the payment inside the quote op.
    if (op.initialPayment) summary.payments += 1;
  }
  return summary;
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** «2 pedidos, 1 pago, 1 clienta y 3 fotos». */
export function describeUnsent(summary: UnsentSummary): string {
  const parts = [
    summary.orders.length > 0 ? count(summary.orders.length, 'pedido', 'pedidos') : '',
    summary.payments > 0 ? count(summary.payments, 'pago', 'pagos') : '',
    summary.clients.length > 0 ? count(summary.clients.length, 'clienta', 'clientas') : '',
    summary.quotes > 0 ? count(summary.quotes, 'cotización', 'cotizaciones') : '',
    summary.catalog > 0 ? count(summary.catalog, 'cambio de precios', 'cambios de precios') : '',
    summary.photos > 0 ? count(summary.photos, 'foto', 'fotos') : '',
  ].filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? '';
  return `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}`;
}

async function unsentOps(store: RecordStore): Promise<Operation[]> {
  const [pending, failed] = await Promise.all([store.listPending(), store.listFailed()]);
  const byId = new Map<string, { localSeq: number; op: Operation }>();
  for (const entry of [...pending, ...failed]) if (!byId.has(entry.op.opId)) byId.set(entry.op.opId, entry);
  return [...byId.values()].sort((a, b) => a.localSeq - b.localSeq).map((entry) => entry.op);
}

async function opRecords(store: RecordStore, ops: Operation[]): Promise<Map<string, LocalRecord>> {
  const records = new Map<string, LocalRecord>();
  for (const op of ops) {
    const key = recordKey(op.entity, op.entityId);
    if (records.has(key)) continue;
    const record = await store.getRecord(op.entity, op.entityId);
    if (record) records.set(key, record);
  }
  return records;
}

async function queuedPhotos(store: RecordStore): Promise<{ key: string; value: string }[]> {
  let keys: unknown;
  try {
    keys = JSON.parse((await store.getMeta(IMAGE_QUEUE_META)) ?? '[]');
  } catch {
    keys = [];
  }
  const photos: { key: string; value: string }[] = [];
  for (const key of Array.isArray(keys) ? keys : []) {
    if (typeof key !== 'string') continue;
    const value = await store.getMeta(imageMeta(key));
    if (value) photos.push({ key, value });
  }
  return photos;
}

/** The unsent work on this phone, by kind. */
export async function summarizeUnsent(store: RecordStore): Promise<UnsentSummary> {
  const ops = await unsentOps(store);
  return summarize(ops, await opRecords(store, ops), await pendingImages(store));
}

/** One account's unsent work, kept aside on this phone with everything needed to send it later as that device. */
export interface ParkedWork {
  uid: string;
  email: string | null;
  deviceId: string;
  deviceCode: string;
  folioLocalHigh: string | null;
  parkedAt: string;
  /** Changes refused by the server travel again as pending: the server answers them again on the next send. */
  ops: Operation[];
  records: LocalRecord[];
  photos: { key: string; value: string }[];
  summary: UnsentSummary;
}

export async function readParked(store: RecordStore): Promise<ParkedWork[]> {
  try {
    const parsed: unknown = JSON.parse((await store.getMeta(PARKED_META)) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((entry): entry is ParkedWork => Boolean(entry) && typeof (entry as ParkedWork).uid === 'string' && Array.isArray((entry as ParkedWork).ops)) : [];
  } catch {
    return [];
  }
}

/** The meta entry that stores the given parked work; null removes it. */
export function parkedMeta(parked: ParkedWork[]): Record<string, string | null> {
  return { [PARKED_META]: parked.length > 0 ? JSON.stringify(parked) : null };
}

/** Copies the current account's unsent work so that a wipe does not lose it. Null when nothing is unsent. */
export async function parkUnsent(store: RecordStore, parkedAt: string): Promise<ParkedWork | null> {
  const [uid, deviceId, deviceCode] = await Promise.all([store.getMeta(UID_META), store.getMeta('deviceId'), store.getMeta('deviceCode')]);
  if (!uid || !deviceId || !deviceCode) return null;
  const ops = await unsentOps(store);
  const photos = await queuedPhotos(store);
  if (ops.length === 0 && photos.length === 0) return null;
  const records = await opRecords(store, ops);
  return {
    uid, email: await store.getMeta(EMAIL_META), deviceId, deviceCode, folioLocalHigh: await store.getMeta(META.folioLocalHigh), parkedAt,
    ops, records: [...records.values()], photos, summary: summarize(ops, records, photos.length),
  };
}

/** Puts parked work back in the outbox of a freshly wiped store linked again as the same device. */
export async function restoreParked(store: RecordStore, parked: ParkedWork): Promise<void> {
  const records = new Map(parked.records.map((record) => [recordKey(record.entity, record.id), record]));
  for (const op of parked.ops) {
    const record = records.get(recordKey(op.entity, op.entityId)) ?? {
      entity: op.entity, id: op.entityId, revision: 0, lastOpId: op.opId, updatedBy: null, seq: 0, deleted: false, fields: op.fields,
    };
    await store.saveLocalMutation(record, op);
  }
  await store.setMeta({
    ...Object.fromEntries(parked.photos.map((photo) => [imageMeta(photo.key), photo.value])),
    ...(parked.photos.length > 0 ? { [IMAGE_QUEUE_META]: JSON.stringify(parked.photos.map((photo) => photo.key)) } : {}),
    ...(parked.folioLocalHigh ? { [META.folioLocalHigh]: parked.folioLocalHigh } : {}),
  });
}
