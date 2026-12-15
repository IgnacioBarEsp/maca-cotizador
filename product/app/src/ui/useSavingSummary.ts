// The saving state in the words of «Guardado y avisos» (#174, B-R2, P-25), shared by its row in Ajustes and its view.
import { useSyncExternalStore } from 'react';
import { formatShopTime } from '../catalog/format';
import type { SessionApi } from '../shell/useSession';
import { failedGroups, onlyHereGroups } from './deviceNotices';
import { Platform } from 'react-native';
import { savingDetail, savingSummary, type SaveInput, type SaveStatus } from './saveStatus';

/**
 * M6: the browser's network as a store, so the bar and «Guardado y avisos» redraw when it goes offline or comes back,
 * without waiting for a sync that may be held. `false` only when the browser says so; on the phone there are no window
 * network events and the engine's report is the only word about the network (`undefined`).
 */
const browserNetwork = () => Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.addEventListener === 'function';
export const networkStatus = {
  subscribe(changed: () => void): () => void {
    if (!browserNetwork()) return () => {};
    window.addEventListener('online', changed);
    window.addEventListener('offline', changed);
    return () => {
      window.removeEventListener('online', changed);
      window.removeEventListener('offline', changed);
    };
  },
  getSnapshot(): false | undefined {
    return Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.onLine === false ? false : undefined;
  },
};

type SavingSource = Pick<SessionApi, 'session' | 'report' | 'pending' | 'failed' | 'conflicts' | 'recovered' | 'erasingFailed'>;

/**
 * #399, lote 1: what the bar and «Guardado y avisos» read, built once so both say the same. The count to resolve is
 * the rows of «Guardado y avisos»: rejected changes, conflicts and the copies to capture again that are still shown.
 */
export function savingInput(api: SavingSource): SaveInput {
  const recovered = api.recovered.filter((entry) => !entry.hidden).length;
  return {
    linked: Boolean(api.session?.linkedCode), state: api.report?.state ?? null, revoked: api.report?.revoked ?? null, pending: api.pending,
    notices: failedGroups(api.failed).length + api.conflicts.length,
    recovered,
    online: networkStatus.getSnapshot(),
    onlyHere: recovered + onlyHereGroups(api.failed, api.erasingFailed ?? new Map()),
  };
}

/** The state and the line under it in «Guardado y avisos», from one reading of the session (#402, review 5). */
export interface SavingSummary extends SaveStatus {
  detail: string;
}

export function savingSummaryOf(api: SavingSource,
  lastSyncAt: string | null, clock: (at: string) => string = formatShopTime): SavingSummary {
  const input = savingInput(api);
  const status = savingSummary({ ...input, conflicts: api.conflicts.length, lastSyncAt: input.linked ? lastSyncAt : null, clock });
  return { ...status, detail: savingDetail(input) };
}

export function useSavingSummary(api: SessionApi): SavingSummary {
  // Hora: the time of the last complete pull. The engine pulls only after its push loop found nothing left to send, and
  // «Guardado» needs an empty queue, so a full pull after that loop is also the last confirmed send: every change of
  // this phone was acknowledged before it. With anything waiting the label is «Por guardar» and shows no time.
  const lastSyncAt = useSyncExternalStore(api.lastPull.subscribe, api.lastPull.get, api.lastPull.get);
  // M6: subscribed so the words follow the network at once; `savingInput` reads the same snapshot.
  useSyncExternalStore(networkStatus.subscribe, networkStatus.getSnapshot, networkStatus.getSnapshot);
  return savingSummaryOf(api, lastSyncAt);
}
