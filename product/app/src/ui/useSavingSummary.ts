// The saving state in the words of «Guardado y avisos» (#174, B-R2, P-25), shared by its row in Ajustes and its view.
import { useSyncExternalStore } from 'react';
import { formatShopTime } from '../catalog/format';
import type { SessionApi } from '../shell/useSession';
import { failedGroups } from './deviceNotices';
import { Platform } from 'react-native';
import { savingSummary, type SaveInput, type SaveStatus } from './saveStatus';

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

export function useSavingSummary(api: SessionApi): SaveStatus {
  const lastSyncAt = useSyncExternalStore(api.lastPull.subscribe, api.lastPull.get, api.lastPull.get);
  const input = savingInput(api);
  return savingSummary({ ...input, conflicts: api.conflicts.length, lastSyncAt: input.linked ? lastSyncAt : null, clock: formatShopTime });
}
