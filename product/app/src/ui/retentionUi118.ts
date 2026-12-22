import type {
  RetentionActionRequest118,
  RetentionMutationResponse118,
  RetentionProjectionResponse118,
} from '../../../shared/src/domain/retention-api118';
import type { RetentionItemRef118 } from '../../../shared/src/domain/retention118';

/** UI-facing port of the #651 cleaning endpoints; the shell binds epoch, retry-stable opId and admin guards. */
export type RetentionUiPort118 = {
  load(): Promise<RetentionProjectionResponse118>;
  setPolicy(action: 'enable' | 'disable', baseRevision: number): Promise<RetentionMutationResponse118>;
  act(input: Pick<RetentionActionRequest118, 'opId' | 'actionKind' | 'items' | 'confirmText'>): Promise<RetentionMutationResponse118>;
  undo(actionId: string, expectedRevision: number): Promise<RetentionMutationResponse118>;
};

export type RetentionPendingAction118 = RetentionProjectionResponse118['actions'][number];

export function retentionItemKey118(kind: string, id: string): string {
  return `${kind}:${id}`;
}

/** Pending manual actions hide their effective selection while still reversible. */
export function retentionPendingKeys118(projection: RetentionProjectionResponse118 | null): Set<string> {
  const keys = new Set<string>();
  for (const action of projection?.actions ?? []) {
    if (action.status !== 'pending') continue;
    for (const item of action.items) keys.add(retentionItemKey118(item.kind, item.id));
  }
  return keys;
}

export function retentionPendingActions118(projection: RetentionProjectionResponse118 | null): RetentionPendingAction118[] {
  return (projection?.actions ?? []).filter((action) => action.status === 'pending');
}

export function retentionSelectionRef118(entry: {
  kind: RetentionItemRef118['kind'];
  id: string;
  revision?: number;
}): RetentionItemRef118 | null {
  if (typeof entry.revision !== 'number' || !Number.isSafeInteger(entry.revision) || entry.revision < 1) return null;
  return { kind: entry.kind, id: entry.id, revision: entry.revision };
}

export function retentionItemRefKey118(entry: RetentionItemRef118): string {
  return retentionItemKey118(entry.kind, entry.id);
}

export function nextRetentionOpId118(): string {
  try {
    return crypto.randomUUID().replaceAll('-', '');
  } catch {
    return `op${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
  }
}
