// The saving state in the words of «Guardado y avisos» (#174, B-R2, P-25), shared by its row in Ajustes and its view.
import { useSyncExternalStore } from 'react';
import { formatShopTime } from '../catalog/format';
import type { SessionApi } from '../shell/useSession';
import { failedGroups } from './deviceNotices';
import { savingSummary, type SaveStatus } from './saveStatus';

export function useSavingSummary(api: SessionApi): SaveStatus {
  const lastSyncAt = useSyncExternalStore(api.lastPull.subscribe, api.lastPull.get, api.lastPull.get);
  const linked = Boolean(api.session?.linkedCode);
  return savingSummary({
    linked, state: api.report?.state ?? null, revoked: api.report?.revoked ?? null, pending: api.pending,
    notices: failedGroups(api.failed).length + api.conflicts.length, conflicts: api.conflicts.length,
    lastSyncAt: linked ? lastSyncAt : null, clock: formatShopTime,
  });
}
