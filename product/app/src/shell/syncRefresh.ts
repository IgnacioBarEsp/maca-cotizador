import { localDate } from '../../../shared/src/domain/quote';
import type { SyncReport } from '../../../shared/src/protocol/engine';

/** What one sync pass did, as the 12 s poll sees it (#233). */
export interface SyncPass {
  report: SyncReport;
  /** The report the screens show now; null before the first sync of the session. */
  shown: SyncReport | null;
  ordersBefore: boolean;
  ordersAfter: boolean;
  photos: { uploaded: number; rejected: number } | null;
  /**
   * A delivery write left by a pass that stopped was tried again in this pass (fourth re-review of #95, Q1): it may have
   * added a question or cleared a conflict notice without any send or download, so the screens read again.
   */
  retriedDelivery?: boolean;
}

/**
 * Whether a sync pass changed what the screens show. Only then are the records read again and the screens redrawn:
 * with 150 orders a full read and redraw took about 200 ms every 12 s. Sends, downloads, conflicts, failures, records
 * gone, a new epoch, a change of orders permission, an uploaded or rejected photo, a new sync state or a new count of
 * pending changes all count as a change, and so does a delivery write tried again from an earlier pass.
 */
export function syncChangedView({ report, shown, ordersBefore, ordersAfter, photos, retriedDelivery = false }: SyncPass): boolean {
  return retriedDelivery
    || report.pushed > 0
    || report.pulled > 0
    || report.conflicts > 0
    || report.failed > 0
    || report.gone > 0
    || report.epochChanged
    || ordersBefore !== ordersAfter
    || (photos !== null && (photos.uploaded > 0 || photos.rejected > 0))
    || shown === null
    || shown.state !== report.state
    || shown.pending !== report.pending;
}

/**
 * Whether this pass applies delivery writes again (P-11, #95): a new conflict always asks for it, and so does a write
 * left by an earlier pass that stopped (the list moved under the lock, the engine retired), even when this pass brings
 * no conflict (fourth re-review of #95, Q1). The second case is also a change for the screens (m-2). A store that
 * cannot answer counts as nothing pending: the next pass asks again.
 */
export async function deliveryRetryDue(conflicts: number, pending: () => Promise<boolean>): Promise<{ due: boolean; fromEarlierPass: boolean }> {
  if (conflicts > 0) return { due: true, fromEarlierPass: false };
  const fromEarlierPass = await pending().catch(() => false);
  return { due: fromEarlierPass, fromEarlierPass };
}

/** The shop day and the time (ms) of the last order reminder plan. */
export interface ReminderPlan {
  day: string;
  at: number;
}

/**
 * Whether the order reminders must be planned again although the poll brought nothing new (#233). They cover today
 * and tomorrow in the shop's time zone, so after midnight the orders of the new tomorrow need their notice; and a plan
 * leaves out the notices whose time had passed, so when the clock goes back those notices are due again. `plan` is
 * the last plan, null before the first or after one that failed.
 */
export function remindersNeedReplan(plan: ReminderPlan | null, now: Date): boolean {
  return plan === null || plan.day !== localDate(now) || now.getTime() < plan.at;
}

/**
 * The time of the last sync with the account, kept apart from the session snapshot: a quiet poll moves it without
 * redrawing every screen, and only the line that shows it subscribes.
 */
export function createLastPullStore() {
  let value: string | null = null;
  const listeners = new Set<() => void>();
  return {
    get: (): string | null => value,
    set(next: string | null) {
      if (next === value) return;
      value = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export type LastPullStore = ReturnType<typeof createLastPullStore>;
