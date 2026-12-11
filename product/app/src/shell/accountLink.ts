// Which account the local data belong to, and what signing in does with them (#262).
// Kept apart from useSession so the decisions can be tested without React or the phone.
import { META } from '../../../shared/src/protocol/engine';
import type { Conflict, LocalRecord, RecordStore } from '../../../shared/src/protocol/store';
import { recordKey } from '../../../shared/src/protocol/store';
import type { EntityName, Operation } from '../../../shared/src/protocol/types';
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

function summarize(ops: Operation[], records: Map<string, LocalRecord>, photos: number, conflicts: Conflict[] = []): UnsentSummary {
  ops = [...ops, ...conflicts.map((conflict) => conflict.op)];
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
  /** Changes refused by the server travel again as pending: the server answers them again on the next send. */
  ops: Operation[];
  records: LocalRecord[];
  /** Changes the server answered with a conflict: they come back as conflicts, for the florist to review. */
  conflicts: Conflict[];
  photos: { key: string; value: string }[];
  summary: UnsentSummary;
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
}

interface Aside {
  parked: ParkedWork[];
  switching: SwitchMark | null;
}

const isParked = (entry: unknown): entry is ParkedWork => Boolean(entry) && typeof (entry as ParkedWork).uid === 'string' && Array.isArray((entry as ParkedWork).ops);

async function readAside(store: RecordStore): Promise<Aside> {
  try {
    const parsed = JSON.parse((await store.getAside()) ?? '{}') as Partial<Aside>;
    const parked = Array.isArray(parsed.parked) ? parsed.parked.filter(isParked).map((entry) => ({ ...entry, conflicts: entry.conflicts ?? [] })) : [];
    const switching = parsed.switching && typeof parsed.switching.id === 'string' ? parsed.switching : null;
    return { parked, switching };
  } catch {
    return { parked: [], switching: null };
  }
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

const opIdsOf = (work: ParkedWork) => [...work.ops.map((op) => op.opId), ...work.conflicts.map((conflict) => conflict.opId)];

/** Copies the current account's unsent work so that a wipe does not lose it. Null when nothing is unsent. */
export async function parkUnsent(store: RecordStore, parkedAt: string): Promise<ParkedWork | null> {
  const [uid, deviceId, deviceCode] = await Promise.all([store.getMeta(UID_META), store.getMeta('deviceId'), store.getMeta('deviceCode')]);
  if (!uid || !deviceId || !deviceCode) return null;
  const ops = await unsentOps(store);
  const conflicts = await store.listConflicts();
  const photos = await queuedPhotos(store);
  if (ops.length === 0 && conflicts.length === 0 && photos.length === 0) return null;
  const records = await opRecords(store, ops);
  return {
    uid, email: await store.getMeta(EMAIL_META), deviceId, deviceCode, folioLocalHigh: await store.getMeta(META.folioLocalHigh), parkedAt,
    ops, records: [...records.values()], conflicts, photos, summary: summarize(ops, records, photos.length, conflicts),
  };
}

/**
 * Puts parked work back in the outbox of a freshly wiped store linked again as the same device. It can run again after
 * a cut: a change already back in the outbox or among the conflicts is not added twice.
 */
export async function restoreParked(store: RecordStore, parked: ParkedWork): Promise<void> {
  const pending = new Set((await store.listPending()).map((entry) => entry.op.opId));
  const records = new Map(parked.records.map((record) => [recordKey(record.entity, record.id), record]));
  for (const op of parked.ops) {
    if (pending.has(op.opId)) continue;
    const record = records.get(recordKey(op.entity, op.entityId)) ?? {
      entity: op.entity, id: op.entityId, revision: 0, lastOpId: op.opId, updatedBy: null, seq: 0, deleted: false, fields: op.fields,
    };
    await store.saveLocalMutation(record, op);
  }
  const known = new Set((await store.listConflicts()).map((conflict) => conflict.opId));
  const conflicts = parked.conflicts.filter((conflict) => !known.has(conflict.opId));
  if (conflicts.length > 0) await store.applyPullPage([], {}, conflicts);
  await store.setMeta({
    ...Object.fromEntries(parked.photos.map((photo) => [imageMeta(photo.key), photo.value])),
    ...(parked.photos.length > 0 ? { [IMAGE_QUEUE_META]: JSON.stringify(parked.photos.map((photo) => photo.key)) } : {}),
    ...(parked.folioLocalHigh ? { [META.folioLocalHigh]: parked.folioLocalHigh } : {}),
  });
}

/** True when every change and photo of the parked work is back on the phone. */
async function isRestored(store: RecordStore, parked: ParkedWork): Promise<boolean> {
  const here = new Set([...(await store.listPending()).map((entry) => entry.op.opId), ...(await store.listConflicts()).map((conflict) => conflict.opId)]);
  if (!opIdsOf(parked).every((opId) => here.has(opId))) return false;
  for (const photo of parked.photos) if ((await store.getMeta(imageMeta(photo.key))) !== photo.value) return false;
  return true;
}

/** True when the copy holds every change that was parked. */
function holds(copy: ParkedWork | undefined, opIds: string[]): boolean {
  if (!copy) return false;
  const kept = new Set(opIdsOf(copy));
  return opIds.every((opId) => kept.has(opId));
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
  credential: string;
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
  const leaving = input.park ? await parkUnsent(store, deps.now()) : null;
  const waiting = input.restore ? aside.parked.find((entry) => entry.uid === input.enteringUid) : undefined;
  const parked = [...aside.parked.filter((entry) => entry.uid !== leaving?.uid), ...(leaving ? [leaving] : [])];
  const id = deps.newId();
  const mark: SwitchMark = {
    id, meta: { ...input.deviceMeta, [SWITCH_DONE_META]: id }, restoreUid: waiting ? waiting.uid : null,
    parkedUid: leaving?.uid ?? null, parkedOpIds: leaving ? opIdsOf(leaving) : [],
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
    if (mark.parkedUid !== null && !holds(aside.parked.find((entry) => entry.uid === mark.parkedUid), mark.parkedOpIds)) {
      await writeAside(store, { parked: aside.parked.filter((entry) => entry.uid !== mark.parkedUid), switching: null });
      throw new Error(COPY_FAILED);
    }
    // What a server restore took belongs to the business, not to one account (M3); the install keeps its id.
    const installId = await store.getMeta('installId');
    const keep = { ...(await recoveredMeta(store)), ...(installId ? { installId } : {}) };
    // The old credential goes first: a cut after it leaves a phone that asks for a password, never one that sends
    // as the old device with the new device's data or the other way round.
    await deps.clearCredential();
    await store.wipe({ keepAside: true, meta: { ...keep, ...mark.meta } });
  }
  if (credential !== undefined) await deps.saveCredential(credential);
  const waiting = mark.restoreUid ? aside.parked.find((entry) => entry.uid === mark.restoreUid) : undefined;
  if (waiting) {
    await restoreParked(store, waiting);
    // The copy leaves only when the outbox holds every change again.
    if (!(await isRestored(store, waiting))) throw new Error(RESTORE_PENDING);
  }
  await writeAside(store, { parked: aside.parked.filter((entry) => entry !== waiting), switching: null });
  return 'done';
}
