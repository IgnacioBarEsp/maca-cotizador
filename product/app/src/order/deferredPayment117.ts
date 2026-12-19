/**
 * Deferred payment writes of the web v1.17 (#550, ux/08: money never loses «Deshacer»). A void or a corrected date
 * waits 8 s before it is queued. The wait lives here, outside React, so no screen has to stay mounted for the write to
 * happen: it runs when the timer ends, when its screen leaves (flush), when the page is hidden (visibilitychange) or
 * about to go away (pagehide). Only «Deshacer» drops it. Whether it may still be written is decided by the work itself
 * at that moment (the write guard of #574); a refusal nobody can show any more is kept for the next time Pedidos opens.
 *
 * The pending intention is saved synchronously in localStorage, one key per account and workshop, with ids and
 * non-personal fields only (payment id, order id, folio, kind, reason, corrected date, moment). The buyer is always
 * read from the order when Pedidos opens, never from storage.
 */
export const PAYMENT_UNDO_MS = 8000;
export const DEFERRED_PAYMENT_STORAGE_PREFIX = 'maca-deferred-payment-v1:';
/** A saved intention older than this is dropped when read (#550, ux/08: a stale retry must not surprise days later). */
export const DEFERRED_PAYMENT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Why a deferred write runs: its 8 s ended, its screen flushed it, or the page was hidden or left. */
export type DeferredRun117 = 'timer' | 'flush' | 'page';

export interface DeferredPayment117 {
  /** «Deshacer»: drops the write if it has not run yet. Returns whether it was still waiting. */
  cancel(): boolean;
  /** Runs the write now (the screen is leaving). */
  flush(): void;
  readonly done: boolean;
}

export type DeferredPaymentKind117 = 'void' | 'correct';

/** Only ids and non-personal data of a deferred payment write; never buyer, phone or amount. */
export interface DeferredPaymentIntent117 {
  paymentId: string;
  orderId: string;
  folio: string;
  kind: DeferredPaymentKind117;
  reason?: string;
  date?: string;
  at: string;
}

type Entry = { work: (why: DeferredRun117) => Promise<void>; timer: ReturnType<typeof setTimeout> | null; done: boolean };
type Listening = { removeEventListener?: (type: string, listener: () => void) => void; addEventListener?: (type: string, listener: () => void) => void };

const entries = new Set<Entry>();
let detach: (() => void) | null = null;

function run(entry: Entry, why: DeferredRun117): void {
  if (entry.done) return;
  entry.done = true;
  if (entry.timer !== null) clearTimeout(entry.timer);
  entry.timer = null;
  entries.delete(entry);
  if (entries.size === 0) detach?.();
  void entry.work(why).catch(() => undefined);
}

/** Runs every waiting write at once: the page is being hidden or left. */
export function flushDeferredPayments117(why: DeferredRun117 = 'page'): void {
  for (const entry of [...entries]) run(entry, why);
}

/** Listens to the page only while a write waits, so a closed or reloaded tab still queues it. */
function attach(): void {
  if (detach) return;
  const win = (globalThis as { window?: Listening }).window;
  const doc = (globalThis as { document?: Listening & { visibilityState?: string } }).document;
  const onPageHide = (): void => flushDeferredPayments117('page');
  const onVisibility = (): void => {
    if (doc?.visibilityState === 'hidden') flushDeferredPayments117('page');
  };
  const onWindow = typeof win?.addEventListener === 'function';
  const onDocument = typeof doc?.addEventListener === 'function';
  if (onWindow) win!.addEventListener!('pagehide', onPageHide);
  if (onDocument) doc!.addEventListener!('visibilitychange', onVisibility);
  detach = () => {
    if (onWindow) win!.removeEventListener?.('pagehide', onPageHide);
    if (onDocument) doc!.removeEventListener?.('visibilitychange', onVisibility);
    detach = null;
  };
}

export function deferPayment117(work: (why: DeferredRun117) => Promise<void>, ms: number = PAYMENT_UNDO_MS): DeferredPayment117 {
  const entry: Entry = { work, timer: null, done: false };
  entries.add(entry);
  attach();
  entry.timer = setTimeout(() => {
    entry.timer = null;
    run(entry, 'timer');
  }, ms);
  return {
    cancel: () => {
      if (entry.done) return false;
      entry.done = true;
      if (entry.timer !== null) clearTimeout(entry.timer);
      entry.timer = null;
      entries.delete(entry);
      if (entries.size === 0) detach?.();
      return true;
    },
    flush: () => run(entry, 'flush'),
    get done() { return entry.done; },
  };
}

/** How many writes still wait for their 8 s (tests and diagnostics). */
export function waitingPayments117(): number {
  return entries.size;
}

/** Account and workshop scope used both for the notice and for the localStorage key. */
export function deferredPaymentScope117(author: unknown, workshop: unknown): string {
  return `${typeof author === 'string' ? author : ''}\u0002${typeof workshop === 'string' ? workshop : ''}`;
}

export function deferredPaymentStorageKey117(scope: string): string {
  return `${DEFERRED_PAYMENT_STORAGE_PREFIX}${scope}`;
}

type Storage117 = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> & {
  key?: (index: number) => string | null;
  length?: number;
};

function storage117(): Storage117 | null {
  try {
    const candidate = (globalThis as { localStorage?: Storage117 }).localStorage;
    return candidate && typeof candidate.getItem === 'function' && typeof candidate.setItem === 'function' && typeof candidate.removeItem === 'function'
      ? candidate
      : null;
  } catch {
    return null;
  }
}

function cleanIntent117(value: unknown): DeferredPaymentIntent117 | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  if (
    typeof raw.paymentId !== 'string' || raw.paymentId === ''
    || typeof raw.orderId !== 'string' || raw.orderId === ''
    || typeof raw.folio !== 'string'
    || (raw.kind !== 'void' && raw.kind !== 'correct')
    || typeof raw.at !== 'string' || raw.at === ''
  ) return null;
  // Copy only the allowed fields: extra data (even if someone tampered with storage) never survives a save.
  const intent: DeferredPaymentIntent117 = {
    paymentId: raw.paymentId,
    orderId: raw.orderId,
    folio: raw.folio,
    kind: raw.kind,
    at: raw.at,
  };
  if (typeof raw.reason === 'string' && raw.reason !== '') intent.reason = raw.reason;
  if (typeof raw.date === 'string' && raw.date !== '') intent.date = raw.date;
  return intent;
}

export function readDeferredPaymentIntents117(scope: string): DeferredPaymentIntent117[] {
  const store = storage117();
  if (!store) return [];
  try {
    const raw = store.getItem(deferredPaymentStorageKey117(scope));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    const intents = parsed.map(cleanIntent117).filter((entry): entry is DeferredPaymentIntent117 => entry !== null);
    const live = intents.filter((entry) => {
      const at = Date.parse(entry.at);
      return Number.isFinite(at) && now - at < DEFERRED_PAYMENT_TTL_MS;
    });
    if (live.length !== intents.length) writeDeferredIntents117(scope, live);
    return live;
  } catch {
    return [];
  }
}

function writeDeferredIntents117(scope: string, intents: readonly DeferredPaymentIntent117[]): void {
  const store = storage117();
  if (!store) return;
  try {
    const key = deferredPaymentStorageKey117(scope);
    if (intents.length === 0) store.removeItem(key);
    else store.setItem(key, JSON.stringify(intents.map(cleanIntent117).filter((entry): entry is DeferredPaymentIntent117 => entry !== null)));
  } catch {
    // Sin localStorage la escritura diferida sigue viviendo en memoria durante la sesión.
  }
}

const sameIntentTarget117 = (
  a: Pick<DeferredPaymentIntent117, 'orderId' | 'paymentId' | 'kind'>,
  b: Pick<DeferredPaymentIntent117, 'orderId' | 'paymentId' | 'kind'>,
): boolean => a.orderId === b.orderId && a.paymentId === b.paymentId && a.kind === b.kind;

/** Saves the intention synchronously before its 8 s wait starts. */
export function saveDeferredPaymentIntent117(scope: string, intent: DeferredPaymentIntent117): void {
  const clean = cleanIntent117(intent);
  if (!clean) return;
  const intents = readDeferredPaymentIntents117(scope);
  const index = intents.findIndex((entry) => sameIntentTarget117(entry, clean));
  if (index >= 0) intents[index] = clean;
  else intents.push(clean);
  writeDeferredIntents117(scope, intents);
}

/** Removes the matching intention (on success, on «Deshacer» or on «Descartar»). */
export function removeDeferredPaymentIntent117(
  scope: string,
  target: Pick<DeferredPaymentIntent117, 'orderId' | 'paymentId' | 'kind'>,
): void {
  const intents = readDeferredPaymentIntents117(scope);
  const next = intents.filter((entry) => !sameIntentTarget117(entry, target));
  if (next.length !== intents.length) writeDeferredIntents117(scope, next);
}

/** Removes every saved intention of this browser (signing out or deleting the account). */
export function clearDeferredPaymentIntents117(): void {
  const store = storage117();
  if (!store) return;
  try {
    const keys: string[] = [];
    const length = typeof store.length === 'number' ? store.length : 0;
    for (let index = 0; index < length; index += 1) {
      const key = typeof store.key === 'function' ? store.key(index) : null;
      if (typeof key === 'string' && key.startsWith(DEFERRED_PAYMENT_STORAGE_PREFIX)) keys.push(key);
    }
    for (const key of keys) store.removeItem(key);
  } catch {
    // Sin almacenamiento no hay intenciones guardadas que borrar.
  }
}
