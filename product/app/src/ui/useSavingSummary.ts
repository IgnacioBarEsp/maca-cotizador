// The saving state in the words of «Guardado y avisos» (#174, B-R2, P-25), shared by its row in Ajustes and its view.
import { useSyncExternalStore } from 'react';
import { formatShopTime } from '../catalog/format';
import type { SessionApi } from '../shell/useSession';
import { failedGroups } from './deviceNotices';
import { Platform } from 'react-native';
import { savingDetail, savingSummary, type SaveInput, type SaveStatus } from './saveStatus';

/**
 * #399, lote 1: what the bar and «Guardado y avisos» read, built once so both say the same. The count to resolve is
 * the rows of «Guardado y avisos»: rejected changes, conflicts and the copies to capture again that are still shown.
 */
export function savingInput(api: Pick<SessionApi, 'session' | 'report' | 'pending' | 'failed' | 'conflicts' | 'recovered'>): SaveInput {
  return {
    linked: Boolean(api.session?.linkedCode), state: api.report?.state ?? null, revoked: api.report?.revoked ?? null, pending: api.pending,
    notices: failedGroups(api.failed).length + api.conflicts.length,
    recovered: api.recovered.filter((entry) => !entry.hidden).length,
    online: Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.onLine === false ? false : undefined,
  };
}

/** The state and the line under it in «Guardado y avisos», from one reading of the session (#402, review 5). */
export interface SavingSummary extends SaveStatus {
  detail: string;
}

export function savingSummaryOf(api: Pick<SessionApi, 'session' | 'report' | 'pending' | 'failed' | 'conflicts' | 'recovered'>,
  lastSyncAt: string | null, clock: (at: string) => string = formatShopTime): SavingSummary {
  const input = savingInput(api);
  const status = savingSummary({ ...input, conflicts: api.conflicts.length, lastSyncAt: input.linked ? lastSyncAt : null, clock });
  return { ...status, detail: savingDetail(input) };
}

export function useSavingSummary(api: SessionApi): SavingSummary {
  const lastSyncAt = useSyncExternalStore(api.lastPull.subscribe, api.lastPull.get, api.lastPull.get);
  return savingSummaryOf(api, lastSyncAt);
}
