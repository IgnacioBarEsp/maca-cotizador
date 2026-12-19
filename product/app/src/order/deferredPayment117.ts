/**
 * Deferred payment writes of the web v1.17 (#550, ux/08: money never loses «Deshacer»). A void or a corrected date
 * waits 8 s before it is queued. The wait lives here, outside React, so no screen has to stay mounted for the write to
 * happen: it runs when the timer ends, when its screen leaves (flush), when the page is hidden (visibilitychange) or
 * about to go away (pagehide). Only «Deshacer» drops it. Whether it may still be written is decided by the work itself
 * at that moment (the write guard of #574); a refusal nobody can show any more is kept for the next time Pedidos opens.
 */
export const PAYMENT_UNDO_MS = 8000;

/** Why a deferred write runs: its 8 s ended, its screen flushed it, or the page was hidden or left. */
export type DeferredRun117 = 'timer' | 'flush' | 'page';

export interface DeferredPayment117 {
  /** «Deshacer»: drops the write if it has not run yet. Returns whether it was still waiting. */
  cancel(): boolean;
  /** Runs the write now (the screen is leaving). */
  flush(): void;
  readonly done: boolean;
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

const failures: Array<{ scope: string; message: string }> = [];
const listeners = new Map<(message: string) => void, string>();

/**
 * A deferred write that was not saved: shown by an open Pedidos screen of the same account and workshop (`scope`), or
 * kept until the next one opens. Another account never sees it.
 */
export function reportDeferredFailure117(message: string, scope: string): void {
  const open = [...listeners].filter(([, owner]) => owner === scope);
  if (open.length > 0) {
    for (const [listener] of open) listener(message);
    return;
  }
  failures.push({ scope, message });
}

/** The Pedidos screen listens while it is open and first receives what failed for its scope while it was closed. */
export function subscribeDeferredFailures117(scope: string, listener: (message: string) => void): () => void {
  listeners.set(listener, scope);
  for (let index = 0; index < failures.length;) {
    const entry = failures[index]!;
    if (entry.scope === scope) {
      failures.splice(index, 1);
      listener(entry.message);
    } else {
      index += 1;
    }
  }
  return () => { listeners.delete(listener); };
}
