import type { FieldValue } from '../../../shared/src/protocol/types';

export function clientReadGaps() {
  return { unreadableClientIds: new Set<string>(), unreadableWithoutClient: false };
}

export function addClientReadGap(gaps: ReturnType<typeof clientReadGaps>, clientId: FieldValue | undefined) {
  // Match the dictionary's reference ID syntax even when the rest of the record is illegible.
  if (typeof clientId === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(clientId)) {
    gaps.unreadableClientIds.add(clientId);
  } else {
    gaps.unreadableWithoutClient = true;
  }
}
