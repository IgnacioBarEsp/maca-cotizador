// Which account the local data belong to, and what signing in does with them (#262).
// Kept apart from useSession so the decisions can be tested without React or the phone.
import { META, hiddenKeys, sendCarriedWork117, type CarriedRefusal, type EngineIdentity, type Transport } from '../../../shared/src/protocol/engine';
import type { Conflict, FailedOp, LocalRecord, RecordStore } from '../../../shared/src/protocol/store';
import { recordKey } from '../../../shared/src/protocol/store';
import type { EntityName, Operation, OpResult, PushRequest } from '../../../shared/src/protocol/types';
import { carryOp, LOCAL_AUTHOR_ID, reauthor, splitCarried } from '../../../shared/src/protocol/carry';

// The pure part of «Llevarlo a mi cuenta» lives in shared, so the Worker's tests check it without the app (P-43, #384).
export { CARRIED, LOCAL_AUTHOR_ID, reauthor } from '../../../shared/src/protocol/carry';
import { pendingImages } from '../catalog/images';
import { recoveredMeta } from '../sync/recovered';

export const UID_META = 'uid';
/** The e-mail the florist signed in with, to name the account whose work waits (P-13). */
export const EMAIL_META = 'accountEmail';
/** Written with the wipe of an account switch: its value is the id of the switch it finished (#262, Codex Blocker). */
export const SWITCH_DONE_META = 'switchDone';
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

/**
 * Everything on the phone that the server has not taken: queued changes, changes it refused, changes it answered with a
 * conflict, and photos. Read it only after the engine is retired, so nothing is added meanwhile (#262, Codex).
 */
export async function countUnsent(store: RecordStore): Promise<number> {
  const [pending, failed, conflicts, photos] = await Promise.all([store.listPending(), store.listFailed(), store.listConflicts(), pendingImages(store)]);
  return pending.length + failed.length + conflicts.length + photos;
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
  /** The florist confirmed that what she did without an account is erased on entering (P-40, #374). */
  discardLocal?: boolean;
  /** She chose «Llevarlo a mi cuenta»: what she did without an account goes to the account as this new device (P-43). */
  carryLocal?: boolean;
  parkGuest?: boolean;
}

export type LinkPlan =
  | { kind: 'renew'; deviceId: string }
  /** Links this account; `park` keeps the current account's unsent work aside, `restore` brings this account's back. */
  | { kind: 'first-link'; park: boolean; restore: boolean; carry?: true }
  | { kind: 'confirm-switch'; unsent: number }
  /** A phone without an account holds work of its own: nothing is erased until she confirms (P-40, #374). */
  | { kind: 'confirm-local'; unsent: number };

/** What a sign-in does with the data already on the phone. Nothing unsent is ever erased here (#262, P-13). */
export function planLink(input: LinkInput): LinkPlan {
  const restore = input.signedInUid !== null && input.parkedUids.includes(input.signedInUid);
  if (!input.deviceId && input.parkGuest) return { kind: 'first-link', park: false, restore };
  // Since «Usar sin cuenta» (P-31, P-32) a phone without an account holds the florist's own work, which a first link
  // erases: she sees what goes and confirms it first (P-40, #374).
  if (!input.deviceId && input.unsent > 0 && !input.discardLocal && !input.carryLocal) return { kind: 'confirm-local', unsent: input.unsent };
  // P-43: she chose to take it to her account; erasing wins if both were asked, since it is the narrower promise.
  if (!input.deviceId && input.unsent > 0 && input.carryLocal && !input.discardLocal) return { kind: 'first-link', park: false, restore, carry: true };
  // Otherwise a first link starts from a clean store.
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

/** Starts with «Ya» so floristError shows it as written; the window of the account screen names what goes (P-40). */
export function localWarning(unsent: string): string {
  return `Ya hay trabajo sin cuenta en este teléfono (${unsent}): elige si llevarlo a tu cuenta, seguir sin cuenta o borrarlo.`;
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
  /** What a server restore took from this account and only this phone keeps (D-056): it travels with its owner. */
  recovered: number;
}

const CATALOG: readonly EntityName[] = ['setting', 'material', 'model', 'calendarMeta118', 'pageMeta118'];

function summarize(ops: Operation[], records: Map<string, LocalRecord>, photos: number, conflicts: Conflict[] = [], recovered = 0): UnsentSummary {
  ops = [...ops, ...conflicts.map((conflict) => conflict.op)];
  const seen = new Set<string>();
  const summary: UnsentSummary = { orders: [], payments: 0, clients: [], quotes: 0, catalog: 0, photos, recovered };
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

/** True when only what a server restore took waits, with nothing to send (rerevisión 2 de 262b, m4). */
export function onlyLost(summary: UnsentSummary): boolean {
  return (summary.recovered ?? 0) > 0 && summary.orders.length === 0 && summary.payments === 0 && summary.clients.length === 0
    && summary.quotes === 0 && summary.catalog === 0 && summary.photos === 0;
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
    (summary.recovered ?? 0) > 0 ? count(summary.recovered, 'cosa perdida al restaurar', 'cosas perdidas al restaurar') : '',
  ].filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? '';
  return `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}`;
}

async function unsentOps(store: RecordStore): Promise<Operation[]> {
  const { pending, failed } = await unsentWork(store);
  return [...pending, ...failed.map((entry) => entry.op)];
}

/** The outbox and, apart, the changes the server refused with their reason (D-055), each once and in order. */
async function unsentWork(store: RecordStore): Promise<{ pending: Operation[]; failed: FailedOp[] }> {
  const [outbox, refused] = await Promise.all([store.listPending(), store.listFailed()]);
  const queued = new Set(outbox.map((entry) => entry.op.opId));
  const bySeq = <T extends { localSeq: number }>(a: T, b: T) => a.localSeq - b.localSeq;
  const failed = new Map<string, FailedOp>();
  for (const entry of [...refused].sort(bySeq)) if (!queued.has(entry.op.opId) && !failed.has(entry.op.opId)) failed.set(entry.op.opId, entry);
  return { pending: [...outbox].sort(bySeq).map((entry) => entry.op), failed: [...failed.values()] };
}

/** How many records a server restore took from this account, as the account screen lists them. */
function recoveredCount(raw: string | null): number {
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((entry) => entry && typeof entry === 'object' && !(entry as { deleted?: unknown }).deleted).length : 0;
  } catch {
    return 0;
  }
}

/** Puts a restore's lost records back, adding only the ones not already there: running it again changes nothing. */
function mergeRecovered(current: string | null, parked: string): string | null {
  const read = (raw: string | null): { entity?: unknown; id?: unknown }[] => {
    try {
      const parsed: unknown = JSON.parse(raw ?? '[]');
      return Array.isArray(parsed) ? parsed as { entity?: unknown; id?: unknown }[] : [];
    } catch {
      return [];
    }
  };
  const here = read(current);
  const key = (entry: { entity?: unknown; id?: unknown }) => `${String(entry.entity)}:${String(entry.id)}`;
  const known = new Set(here.map(key));
  const added = read(parked).filter((entry) => !known.has(key(entry)));
  return added.length > 0 ? JSON.stringify([...here, ...added]) : null;
}

/** The keys of a META.recovered list, or none when it is missing or unreadable. */
function listedKeys(raw: string | null): string[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(parsed) ? parsed.map((entry: { entity?: unknown; id?: unknown }) => `${String(entry?.entity)}:${String(entry?.id)}`) : [];
  } catch {
    return [];
  }
}

/** True when every lost record of the copy is back in the list the account screen reads. */
function recoveredBack(current: string | null, parked: string | null): boolean {
  return parked === null || mergeRecovered(current, parked) === null;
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
  return summarize(ops, await opRecords(store, ops), await pendingImages(store), await store.listConflicts());
}

/**
 * The account named without showing it to someone who has not proved it is theirs (#262, Codex): the first letter and
 * the domain, «f•••@gmail.com». Zero-width spaces let a long domain wrap at 320 px with text at 200 %.
 */
export function maskEmail(email: string | null): string | null {
  if (!email) return null;
  const at = email.lastIndexOf('@');
  if (at < 1) return null;
  const domain = email.slice(at + 1).replace(/\./g, '.\u200B');
  return `${email[0]}•••@\u200B${domain}`;
}

/** One account's unsent work, kept aside on this phone with everything needed to send it later as that device. */
export interface ParkedWork {
  uid: string;
  email: string | null;
  deviceId: string;
  deviceCode: string;
  folioLocalHigh: string | null;
  parkedAt: string;
  /** Changes queued to send. */
  ops: Operation[];
  /**
   * Changes the server refused, with its reason: they come back refused, still «por revisar», and never travel again
   * by themselves (D-055).
   */
  failed: FailedOp[];
  records: LocalRecord[];
  /** Changes the server answered with a conflict: they come back as conflicts, for the florist to review. */
  conflicts: Conflict[];
  photos: { key: string; value: string }[];
  /**
   * What a server restore took from this account (META.recovered as it was): it belongs to the account that lost it, so
   * another account never sees it, and it comes back when its owner signs in (D-056).
   */
  recovered: string | null;
  /** The rows of `recovered` she marked «Ya lo capturé» (P-19 B): they stay hidden when she comes back. */
  recoveredHidden?: string | null;
  summary: UnsentSummary;
  /** What «Llevarlo a mi cuenta» put here (P-43): it leaves again if she erases instead (revisión #384, m1). */
  carried?: { opIds: string[]; photos: string[] };
}

/**
 * The mark of an account switch under way (#262, Codex Blocker). It is written with the copy, before anything is erased,
 * and leaves only when the switch is complete; an app opened after a cut finishes the switch from it.
 */
export interface SwitchMark {
  id: string;
  /** The device of the account entering, written in the same transaction as the wipe. */
  meta: Record<string, string>;
  /** The account entering, when its own parked work goes back to its outbox. */
  restoreUid: string | null;
  /** The account leaving, when its work was just parked: the copy must read back whole before the wipe. */
  parkedUid: string | null;
  parkedOpIds: string[];
  /** The account leaving took its restore's lost records aside: the copy must hold them before the wipe (D-056). */
  parkedRecovered?: boolean;
  /**
   * The lost records stay in the list across the wipe only when no account can own them (an install that never saved its
   * account) or the account entering is the one that lost them. Missing in a mark of an older build: kept, as it did.
   */
  keepRecovered?: boolean;
  /**
   * Parked work of the account entering whose device was revoked meanwhile (D-054): it can never be sent, so it goes,
   * but only in the last write of the switch. A switch that stops before then keeps it (rerevisión 2 de 262b, m2).
   */
  dropUid?: string | null;
  parkGuest?: boolean;
}

interface Aside {
  parked: ParkedWork[];
  switching: SwitchMark | null;
}

const isParked = (entry: unknown): entry is ParkedWork => Boolean(entry) && typeof (entry as ParkedWork).uid === 'string' && Array.isArray((entry as ParkedWork).ops);

async function readAside(store: RecordStore): Promise<Aside> {
  const fail = (): never => {
    throw new Error('No pude leer lo guardado aparte. Vuelve a intentarlo.');
  };
  let raw: string | null;
  try {
    raw = await store.getAside();
  } catch {
    return fail();
  }
  if (raw === null) return { parked: [], switching: null };
  if (typeof raw !== 'string') return fail();
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return fail();
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return fail();
  const record = parsed as Record<string, unknown>;
  if (!Array.isArray(record.parked) || !record.parked.every(isParked)) return fail();
  const parked = record.parked.map((entry: ParkedWork) => ({
    ...entry, conflicts: entry.conflicts ?? [], failed: entry.failed ?? [], recovered: entry.recovered ?? null, recoveredHidden: entry.recoveredHidden ?? null,
    summary: { ...entry.summary, recovered: entry.summary?.recovered ?? 0 },
  }));
  const rawSwitching = record.switching;
  let switching: SwitchMark | null = null;
  if (rawSwitching !== undefined && rawSwitching !== null) {
    if (typeof rawSwitching !== 'object' || Array.isArray(rawSwitching)) return fail();
    const candidate = rawSwitching as Record<string, unknown>;
    if (typeof candidate.id !== 'string' || candidate.id.length === 0) return fail();
    if (!candidate.meta || typeof candidate.meta !== 'object' || Array.isArray(candidate.meta)) return fail();
    if (!Array.isArray(candidate.parkedOpIds)) return fail();
    if (candidate.parkGuest !== undefined && typeof candidate.parkGuest !== 'boolean') return fail();
    if (candidate.parkGuest === true) {
      const meta = candidate.meta as Record<string, unknown>;
      if (typeof meta.deviceId !== 'string' || meta.deviceId.length === 0 || typeof meta.deviceCode !== 'string' || meta.deviceCode.length === 0) return fail();
    }
    switching = rawSwitching as SwitchMark;
  }
  return { parked, switching };
}

async function writeAside(store: RecordStore, aside: Aside): Promise<void> {
  await store.setAside(aside.parked.length > 0 || aside.switching ? JSON.stringify(aside) : null);
}

export async function readParked(store: RecordStore): Promise<ParkedWork[]> {
  return (await readAside(store)).parked;
}

/** Erases one account's parked work. The session calls it only after that account proved it is the owner. */
export async function discardParkedWork(store: RecordStore, uid: string): Promise<void> {
  const aside = await readAside(store);
  await writeAside(store, { ...aside, parked: aside.parked.filter((entry) => entry.uid !== uid) });
}

const opIdsOf = (work: ParkedWork) => [
  ...work.ops.map((op) => op.opId), ...work.failed.map((entry) => entry.op.opId), ...work.conflicts.map((conflict) => conflict.opId),
];

/**
 * Copies the current account's unsent work, and the records a server restore took from it, so that a wipe does not lose
 * them. With `work: false` only those lost records go aside (D-056). Null when there is nothing to keep.
 */
export async function parkUnsent(store: RecordStore, parkedAt: string, { work = true }: { work?: boolean } = {}): Promise<ParkedWork | null> {
  const [uid, deviceId, deviceCode] = await Promise.all([store.getMeta(UID_META), store.getMeta('deviceId'), store.getMeta('deviceCode')]);
  if (!uid || !deviceId || !deviceCode) return null;
  const { pending: ops, failed } = work ? await unsentWork(store) : { pending: [], failed: [] };
  const conflicts = work ? await store.listConflicts() : [];
  const photos = work ? await queuedPhotos(store) : [];
  const lost = await store.getMeta(META.recovered);
  const recovered = recoveredCount(lost) > 0 ? lost : null;
  const hidden = recovered ? hiddenKeys(await store.getMeta(META.recoveredHidden)) : [];
  if (ops.length === 0 && failed.length === 0 && conflicts.length === 0 && photos.length === 0 && recovered === null) return null;
  const all = [...ops, ...failed.map((entry) => entry.op)];
  const records = await opRecords(store, all);
  return {
    uid, email: await store.getMeta(EMAIL_META), deviceId, deviceCode, folioLocalHigh: await store.getMeta(META.folioLocalHigh), parkedAt,
    ops, failed, records: [...records.values()], conflicts, photos, recovered,
    recoveredHidden: hidden.length > 0 ? JSON.stringify(hidden) : null,
    summary: summarize(all, records, photos.length, conflicts, recoveredCount(recovered)),
  };
}

/**
 * Puts parked work back in the outbox of a freshly wiped store linked again as the same device. It can run again after
 * a cut: a change already back in the outbox or among the conflicts is not added twice.
 */
export async function restoreParked(store: RecordStore, parked: ParkedWork): Promise<void> {
  const pending = new Set((await store.listPending()).map((entry) => entry.op.opId));
  const refused = new Set((await store.listFailed()).map((entry) => entry.op.opId));
  const records = new Map(parked.records.map((record) => [recordKey(record.entity, record.id), record]));
  const recordOf = (op: Operation): LocalRecord => records.get(recordKey(op.entity, op.entityId)) ?? {
    entity: op.entity, id: op.entityId, revision: 0, lastOpId: op.opId, updatedBy: null, seq: 0, deleted: false, fields: op.fields,
  };
  for (const op of parked.ops) {
    if (pending.has(op.opId)) continue;
    await store.saveLocalMutation(recordOf(op), op);
  }
  // A refused change comes back refused, with its reason (D-055): it goes through the outbox only to reach the failed
  // list in the store's own transaction, and leaves the outbox in the same write that lists it as refused.
  const failed = (parked.failed ?? []).filter((entry) => !refused.has(entry.op.opId));
  for (const entry of failed) if (!pending.has(entry.op.opId)) await store.saveLocalMutation(recordOf(entry.op), entry.op);
  if (failed.length > 0) {
    const seqs = new Map((await store.listPending()).map((entry) => [entry.op.opId, entry.localSeq]));
    await store.applyPushResults({
      removeOpIds: [], records: [], conflicts: [],
      failed: failed.map((entry) => ({ ...entry, localSeq: seqs.get(entry.op.opId) ?? entry.localSeq })),
    });
  }
  const known = new Set((await store.listConflicts()).map((conflict) => conflict.opId));
  const conflicts = parked.conflicts.filter((conflict) => !known.has(conflict.opId));
  const queuedKeys = new Set(parked.ops.map((op) => recordKey(op.entity, op.entityId)));
  const rest = parked.records.filter((record) => !queuedKeys.has(recordKey(record.entity, record.id)));
  if (conflicts.length > 0 || rest.length > 0) await store.applyPullPage(rest, {}, conflicts);
  const current = await store.getMeta(META.recovered);
  const recovered = parked.recovered ? mergeRecovered(current, parked.recovered) : null;
  // P-19 B: what she had marked «Ya lo capturé» stays hidden, for the records that are in the list again.
  const listed = new Set(listedKeys(recovered ?? current));
  const hidden = [...new Set([...hiddenKeys(await store.getMeta(META.recoveredHidden)), ...hiddenKeys(parked.recoveredHidden ?? null)])]
    .filter((key) => listed.has(key));
  await store.setMeta({
    ...(hidden.length > 0 ? { [META.recoveredHidden]: JSON.stringify(hidden) } : {}),
    ...Object.fromEntries(parked.photos.map((photo) => [imageMeta(photo.key), photo.value])),
    ...(parked.photos.length > 0 ? { [IMAGE_QUEUE_META]: JSON.stringify(parked.photos.map((photo) => photo.key)) } : {}),
    ...(parked.folioLocalHigh ? { [META.folioLocalHigh]: parked.folioLocalHigh } : {}),
    // Its owner is back: what the restore took from her shows again (D-056). The wiped store has read nothing of her
    // account yet, so the list waits for a pull to reach its last page before it says a record is only here (m3, m-A).
    ...(recovered ? { [META.recovered]: recovered, [META.restorePull]: '1' } : {}),
  });
}

/** True when every change and photo of the parked work is back on the phone. */
async function isRestored(store: RecordStore, parked: ParkedWork): Promise<boolean> {
  const here = new Set([...(await store.listPending()).map((entry) => entry.op.opId), ...(await store.listConflicts()).map((conflict) => conflict.opId)]);
  if (!parked.ops.every((op) => here.has(op.opId)) || !parked.conflicts.every((conflict) => here.has(conflict.opId))) return false;
  // A refused change counts as back only once it is refused again, not while it waits in the outbox (D-055).
  const refused = new Set((await store.listFailed()).map((entry) => entry.op.opId));
  if (!parked.failed.every((entry) => refused.has(entry.op.opId) && !here.has(entry.op.opId))) return false;
  for (const photo of parked.photos) if ((await store.getMeta(imageMeta(photo.key))) !== photo.value) return false;
  return recoveredBack(await store.getMeta(META.recovered), parked.recovered);
}

/** True when the copy holds every change that was parked, and the lost records when they went aside too. */
function holds(copy: ParkedWork | undefined, opIds: string[], recovered = false): boolean {
  if (!copy) return false;
  const kept = new Set(opIdsOf(copy));
  return opIds.every((opId) => kept.has(opId)) && (!recovered || recoveredCount(copy.recovered) > 0);
}

export interface SwitchDeps {
  clearCredential: () => Promise<void>;
  saveCredential: (credential: string) => Promise<void>;
  newId: () => string;
  now: () => string;
}

export interface SwitchInput {
  /** Keeps the current account's unsent work aside before the wipe. */
  park: boolean;
  /** The account entering; with `restore`, its own parked work goes back to its outbox. */
  enteringUid: string | null;
  restore: boolean;
  /** The device of the account entering (deviceId, deviceCode, uid, epoch, folios, e-mail, installId). */
  deviceMeta: Record<string, string>;
  /** Absent when she signs out (P-21): the phone opens without an account, in its local mode. */
  credential?: string;
  /** Parked work of the account entering that belongs to a revoked device: it goes when the switch is done (D-054). */
  dropParkedUid?: string;
  /** She deleted her account (P-21): nothing of hers stays, not what a restore took nor work parked earlier. */
  forget?: boolean;
  parkGuest?: boolean;
}

export const COPY_FAILED = 'No pude apartar lo que no se envió. No se borró nada: vuelve a intentarlo.';
export const RESTORE_PENDING = 'Lo de esta cuenta sigue apartado en este teléfono; se vuelve a intentar al abrir MACA.';

/**
 * Links another account on this phone without losing anything unsent (#262, Codex Blocker). In order: the copy and the
 * mark are written together; the copy is read back; the old credential goes; the wipe writes the new device in the
 * same transaction; the new credential is saved; this account's own parked work goes back to its outbox; and only once
 * every change is there does its copy leave, with the mark. A cut at any write leaves the mark, and `finishSwitch` at
 * the next opening carries on from the step it reached. The engine must be retired before this runs.
 */
export async function switchAccount(store: RecordStore, input: SwitchInput, deps: SwitchDeps): Promise<void> {
  // A switch cut earlier is finished first, so its copy and its device are not mixed with this one's.
  await finishSwitch(store, deps);
  const aside = await readAside(store);
  // The account leaving keeps what a restore took from it, even with nothing unsent; the same account entering keeps it
  // in place (D-056).
  const owner = await store.getMeta(UID_META);
  const otherOwner = owner !== null && owner !== input.enteringUid;
  if (input.parkGuest && (typeof store.restoreGuest !== 'function' || owner !== null || (await store.getMeta('deviceId')) !== null || !input.deviceMeta.deviceId || !input.deviceMeta.deviceCode || input.park)) throw new Error('PARK_GUEST_REFUSED');
  const leaving = input.park || otherOwner ? await parkUnsent(store, deps.now(), { work: input.park }) : null;
  const waiting = input.restore ? aside.parked.find((entry) => entry.uid === input.enteringUid) : undefined;
  const parked = [...aside.parked.filter((entry) => entry.uid !== leaving?.uid), ...(leaving ? [leaving] : [])];
  const id = deps.newId();
  const parkedRecovered = leaving !== null && leaving.recovered !== null;
  const mark: SwitchMark = {
    id, meta: { ...input.deviceMeta, [SWITCH_DONE_META]: id }, restoreUid: waiting ? waiting.uid : null,
    parkedUid: leaving?.uid ?? null, parkedOpIds: leaving ? opIdsOf(leaving) : [],
    ...(input.parkGuest ? { parkGuest: true } : {}),
    // Kept in place only when they did not go aside: same owner, no known owner, or a copy that could not be made.
    parkedRecovered, keepRecovered: !input.parkGuest && !input.forget && !parkedRecovered && (!otherOwner || leaving === null),
    dropUid: input.dropParkedUid ?? (input.forget ? owner : null),
  };
  await writeAside(store, { parked, switching: mark });
  await finishSwitch(store, deps, input.credential);
}

/**
 * Carries a switch to its end from its mark: right after the mark is written, and at every opening in case a cut stopped
 * one. Each step is checked before it runs, so running it again does nothing twice. Without the new credential (a cut
 * before it was saved) the phone opens as the new account asking for its password, with nothing unsent lost.
 */
export async function finishSwitch(store: RecordStore, deps: Pick<SwitchDeps, 'clearCredential' | 'saveCredential'>, credential?: string): Promise<'none' | 'done'> {
  const aside = await readAside(store);
  const mark = aside.switching;
  if (!mark) return 'none';
  if ((await store.getMeta(SWITCH_DONE_META)) !== mark.id) {
    // The copy must read back whole before anything is erased.
    if (mark.parkedUid !== null && !holds(aside.parked.find((entry) => entry.uid === mark.parkedUid), mark.parkedOpIds, mark.parkedRecovered)) {
      await writeAside(store, { parked: aside.parked.filter((entry) => entry.uid !== mark.parkedUid), switching: null });
      throw new Error(COPY_FAILED);
    }
    // What a server restore took belongs to the account that lost it (D-056): it went aside with it, and stays only when
    // no other account can own it. The install keeps its id.
    const installId = await store.getMeta('installId');
    const keep = { ...(mark.keepRecovered !== false ? await recoveredMeta(store) : {}), ...(installId ? { installId } : {}) };
    if (mark.parkGuest && typeof store.restoreGuest !== 'function') throw new Error('PARK_GUEST_REFUSED');
    // The old credential goes first: a cut after it leaves a phone that asks for a password, never one that sends
    // as the old device with the new device's data or the other way round.
    await deps.clearCredential();
    try {
      await store.wipe({ keepAside: true, meta: { ...keep, ...mark.meta }, ...(mark.parkGuest ? { parkGuest: true } : {}) });
    } catch (error) {
      if (mark.parkGuest === true && (await store.getMeta(SWITCH_DONE_META)) !== mark.id) {
        await writeAside(store, { parked: aside.parked, switching: null });
        throw new Error('No pude guardar aparte lo hecho sin cuenta. Revisa el espacio libre y vuelve a intentarlo.');
      }
      throw error;
    }
  }
  if (credential !== undefined) await deps.saveCredential(credential);
  const waiting = mark.restoreUid ? aside.parked.find((entry) => entry.uid === mark.restoreUid) : undefined;
  if (waiting) {
    await restoreParked(store, waiting);
    // The copy leaves only when the outbox holds every change again.
    if (!(await isRestored(store, waiting))) throw new Error(RESTORE_PENDING);
  }
  // The revoked device's parked work leaves in this same write: before it, a stopped switch has erased nothing (m2).
  await writeAside(store, { parked: aside.parked.filter((entry) => entry !== waiting && (!mark.dropUid || entry.uid !== mark.dropUid)), switching: null });
  return 'done';
}

/** The local outbox split into what travels and what stays out, in the order it was saved. */
async function carrySplit(store: RecordStore): Promise<{ carried: Operation[]; left: Operation[] }> {
  return splitCarried(await unsentOps(store));
}

/** In her words: what goes to the account and what stays out, for the window that asks (P-43). */
export async function describeCarry(store: RecordStore): Promise<{ unsent: string; carried: string; left: string; canCarry: boolean }> {
  const { carried, left } = await carrySplit(store);
  return {
    unsent: describeUnsent(await summarizeUnsent(store)),
    // Photos are named with the records they belong to; one that travels alone is not her work (Gemini B-1).
    carried: carried.length > 0 ? describeUnsent(summarize(carried, await opRecords(store, carried), 0)) : '',
    left: left.length > 0 ? describeUnsent(summarize(left, await opRecords(store, left), 0)) : '',
    // With nothing of hers to take, the window is P-40's (Gemini M-2).
    canCarry: carried.length > 0,
  };
}

export interface CarryTarget {
  uid: string;
  email: string | null;
  deviceId: string;
  deviceCode: string;
  /** The highest folio the account already gave this device: carried orders are numbered after it. */
  folioServerHigh: number;
  now: string;
}

export const CARRY_REVOKED = 'Esta cuenta tiene trabajo apartado de un teléfono que ya no tiene acceso. Entra sin llevarlo y vuelve a intentarlo.';
/** Starts with «No» so floristError shows it as written. Nothing was erased: the phone keeps her work. */
export const carryRefused = (count: number) =>
  `No pude llevar ${count === 1 ? 'un cambio' : `${count} cambios`} a tu cuenta. No se borró nada: sigue en este teléfono.`;

/**
 * Copies her work without an account into the aside of the account entering, rewritten as its new device and author:
 * each change keeps its id, so the server, which takes every id once, never applies it twice, and an order gets a folio
 * of the device. Nothing is erased here. The records are read again each time, so a retry carries what she edited
 * after a cut (revisión #384, m2). Null when nothing travels.
 */
export async function carryLocalWork(store: RecordStore, target: CarryTarget): Promise<ParkedWork | null> {
  const { carried } = await carrySplit(store);
  // Only photos a carried record names travel: one of a bouquet that stays out would wait forever (Gemini B-1).
  const named = JSON.stringify(carried.map((op) => [op.fields, op.counterQuote?.fields ?? null]));
  const photos = (await queuedPhotos(store)).filter((photo) => named.includes(photo.key));
  if (carried.length === 0) return null;
  const aside = await readAside(store);
  const existing = aside.parked.find((entry) => entry.uid === target.uid);
  if (existing && existing.deviceId !== target.deviceId) throw new Error(CARRY_REVOKED);
  const before = new Map((existing?.ops ?? []).map((op) => [op.opId, op]));
  const local = await opRecords(store, carried);
  let high = Math.max(target.folioServerHigh, Number(existing?.folioLocalHigh ?? '0') || 0);
  // An order keeps the folio it got the first time.
  const folios = new Map<string, string>();
  for (const op of before.values()) if (op.entity === 'order' && typeof op.fields.folio === 'string') folios.set(op.entityId, op.fields.folio);
  const records = new Map((existing?.records ?? []).map((record) => [recordKey(record.entity, record.id), record]));
  const ops: Operation[] = [];
  for (const op of carried) {
    const known = before.get(op.opId);
    if (known) {
      ops.push(known);
      before.delete(op.opId);
      continue;
    }
    ops.push(carryOp(op, target, folios, () => (high += 1)));
  }
  for (const [key, record] of local) {
    const folio = record.entity === 'order' ? folios.get(record.id) : undefined;
    records.set(key, {
      ...record, updatedBy: record.updatedBy === LOCAL_AUTHOR_ID ? target.uid : record.updatedBy,
      fields: reauthor(folio ? { ...record.fields, folio } : record.fields, target.uid),
    });
  }
  const keptPhotos = new Map((existing?.photos ?? []).map((photo) => [photo.key, photo]));
  for (const photo of photos) keptPhotos.set(photo.key, photo);
  // Work this account had kept aside before stays first, as it was.
  const allOps = [...before.values(), ...ops];
  const carriedIds = new Set([...(existing?.carried?.opIds ?? []), ...carried.map((op) => op.opId)]);
  const entry: ParkedWork = {
    uid: target.uid, email: existing?.email ?? target.email, deviceId: target.deviceId, deviceCode: target.deviceCode,
    folioLocalHigh: String(high), parkedAt: existing?.parkedAt ?? target.now,
    ops: allOps, failed: existing?.failed ?? [], records: [...records.values()], conflicts: existing?.conflicts ?? [],
    photos: [...keptPhotos.values()], recovered: existing?.recovered ?? null, recoveredHidden: existing?.recoveredHidden ?? null,
    summary: summarize([...allOps, ...(existing?.failed ?? []).map((failed) => failed.op)], records, keptPhotos.size, existing?.conflicts ?? [], recoveredCount(existing?.recovered ?? null)),
    carried: { opIds: [...carriedIds], photos: [...new Set([...(existing?.carried?.photos ?? []), ...photos.map((photo) => photo.key)])] },
  };
  await writeAside(store, { ...aside, parked: [...aside.parked.filter((item) => item.uid !== target.uid), entry] });
  return entry;
}

/** The changes «Llevarlo a mi cuenta» added to the parked copy, including the reversals of their atomic refunds. */
function carriedOpsOf(entry: ParkedWork): Operation[] {
  const ids = new Set(entry.carried?.opIds ?? []);
  const paired = new Set<string>();
  for (const op of entry.ops) {
    if (!ids.has(op.opId)) continue;
    const payload = op.entity === 'order' && op.kind === 'update' ? op.reactivateRefund117 : undefined;
    if (!payload || payload.reversals.length === 0) continue;
    for (const other of entry.ops) {
      if (other.opId === op.opId || other.entity !== 'payment' || other.kind !== 'append') continue;
      if (payload.reversals.some(({ paymentId, reversalId }) =>
        other.entityId === reversalId && other.fields.reverses === paymentId)) paired.add(other.opId);
    }
  }
  return entry.ops.filter((op) => ids.has(op.opId) || paired.has(op.opId));
}

/**
 * Copies the canonical ACK of a carried send back onto the parked copy before the switch restores it. Only the
 * changes carried by «Llevarlo a mi cuenta» leave the outbox; older pending work of the same account, its records
 * and its notices stay untouched for the normal restore and sync.
 */
function applyCarriedAck(carried: ParkedWork, result: Awaited<ReturnType<typeof sendCarriedWork117>>): void {
  const consumed = carriedOpsOf(carried);
  const consumedIds = new Set(consumed.map((op) => op.opId));
  const ops = carried.ops.filter((op) => !consumedIds.has(op.opId));
  const keys = new Set<string>();
  for (const op of consumed) {
    keys.add(recordKey(op.entity, op.entityId));
    if (op.initialPayment) keys.add(recordKey('payment', op.initialPayment.id));
    if (op.counterQuote) keys.add(recordKey('quote', String(op.fields.quoteId)));
  }
  const canonical = result.records.filter((record) =>
    keys.has(recordKey(record.entity, record.id)) || (record.lastOpId !== null && consumedIds.has(record.lastOpId)));
  const records = new Map(carried.records.map((record) => [recordKey(record.entity, record.id), record] as const));
  const waiting = new Map<string, Operation[]>();
  for (const op of ops) {
    const key = recordKey(op.entity, op.entityId);
    const list = waiting.get(key);
    if (list) list.push(op);
    else waiting.set(key, [op]);
  }
  for (const record of canonical) {
    const key = recordKey(record.entity, record.id);
    const pending = waiting.get(key);
    if (!pending || pending.length === 0) {
      records.set(key, record);
      continue;
    }
    // The account still has an older pending change on this same record: project it over the confirmed server state.
    let fields = { ...record.fields };
    let deleted = record.deleted;
    for (const op of pending) {
      if (op.kind === 'delete') {
        fields = {};
        deleted = true;
      } else fields = { ...fields, ...op.fields };
    }
    records.set(key, { ...record, fields, deleted, lastOpId: pending[pending.length - 1]!.opId });
  }
  carried.ops = ops;
  carried.records = [...records.values()];
  const recordMap = new Map(carried.records.map((record) => [recordKey(record.entity, record.id), record] as const));
  carried.summary = summarize(
    [...ops, ...(carried.failed ?? []).map((entry) => entry.op)],
    recordMap, carried.photos.length, carried.conflicts ?? [], recoveredCount(carried.recovered),
  );
}

/**
 * Sends the guest work through the protocol engine (same ordering, idempotency, atomic refund payload and exact CAS
 * revisions as a linked device). The promise returns the refused operations, or none after updating the carried copy
 * with the Worker's canonical ACK. Throwing or returning refusals leaves the original guest work untouched.
 */
export async function sendCarried(
  carried: ParkedWork,
  epoch: string,
  push: (request: PushRequest) => Promise<OpResult[]>,
): Promise<CarriedRefusal[]> {
  let count = 0;
  const transport: Transport = {
    push: async (request) => ({ status: 200, body: { epoch, results: await push(request) } }),
    pull: async () => ({
      status: 200,
      body: { epoch, records: [], nextCursor: 0, hasMore: false, folioHighWater: 0, capabilities: ['orders-v1'] },
    }),
  };
  const result = await sendCarriedWork117(
    carried, epoch, { deviceId: carried.deviceId, deviceCode: carried.deviceCode }, transport, () => `carried-${++count}`,
  );
  if (result.refused.length > 0) return result.refused;
  applyCarriedAck(carried, result);
  return [];
}

/**
 * Real «Llevarlo a mi cuenta» send: runs the engine against the linked credential, persists the canonical ACK in the
 * parked copy (the phone is wiped after it), and keeps the copy and the guest work untouched on refusal or failure.
 */
export async function sendCarriedWork(
  store: RecordStore,
  carried: ParkedWork,
  epoch: string,
  identity: EngineIdentity,
  transport: Transport,
  newId: () => string,
): Promise<CarriedRefusal[]> {
  const result = await sendCarriedWork117(carried, epoch, identity, transport, newId);
  if (result.refused.length > 0) return result.refused;
  applyCarriedAck(carried, result);
  const aside = await readAside(store);
  if (aside.parked.some((entry) => entry.uid === carried.uid && entry.deviceId === carried.deviceId)) {
    await writeAside(store, {
      ...aside,
      parked: aside.parked.map((entry) => entry.uid === carried.uid && entry.deviceId === carried.deviceId ? carried : entry),
    });
  }
  return [];
}

/** Takes back what «Llevarlo a mi cuenta» put aside, when she erases or stays instead (revisión #384, m1). */
export async function dropCarried(store: RecordStore): Promise<void> {
  const aside = await readAside(store);
  if (!aside.parked.some((entry) => entry.carried)) return;
  const parked = aside.parked.flatMap((entry) => {
    if (!entry.carried) return [entry];
    const ids = new Set(entry.carried.opIds);
    const keys = new Set(entry.carried.photos);
    const ops = entry.ops.filter((op) => !ids.has(op.opId));
    const photos = entry.photos.filter((photo) => !keys.has(photo.key));
    const kept = new Set(
      [...ops, ...entry.failed.map((failed) => failed.op), ...entry.conflicts.map((conflict) => conflict.op)]
        .map((op) => recordKey(op.entity, op.entityId)),
    );
    const { carried: _gone, ...rest } = entry;
    const left: ParkedWork = { ...rest, ops, photos, records: entry.records.filter((record) => kept.has(recordKey(record.entity, record.id))) };
    return ops.length + left.failed.length + left.conflicts.length + photos.length > 0 || left.recovered !== null ? [left] : [];
  });
  await writeAside(store, { ...aside, parked });
}
