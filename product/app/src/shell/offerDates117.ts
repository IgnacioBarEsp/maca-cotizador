import { readDates547, type Dates547 } from '../../../shared/src/domain/dates117';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import type { Conflict } from '../../../shared/src/protocol/store';
import { changesDates547 } from '../../../shared/src/protocol/types';

/** The newest conflict on `setting/global` that touched `dates117`; other records or fields do not disable offers. */
export function datesConflict547(conflicts: readonly Conflict[] | null | undefined): Conflict | null {
  let found: Conflict | null = null;
  for (const conflict of conflicts ?? []) {
    const { op } = conflict;
    if (op.entity !== 'setting' || op.entityId !== SETTING_ID || !changesDates547(op.entity, op.fields)) continue;
    if (conflict.current === null) continue;
    if (found === null || found.current === null || conflict.current.revision > found.current.revision) found = conflict;
  }
  return found;
}

/**
 * Dates that promotions come from: the last server revision when this phone's dates edit lost a conflict, so the
 * florist still sees the valid promotions instead of none; otherwise the local calendar.
 */
export function offerDates547(
  localRaw: string | undefined,
  conflicts: readonly Conflict[] | null | undefined,
): Dates547 | null {
  const conflict = datesConflict547(conflicts);
  if (conflict?.current) {
    const raw = conflict.current.fields['dates117'];
    return readDates547(typeof raw === 'string' ? raw : undefined);
  }
  return readDates547(localRaw);
}
