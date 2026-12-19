/**
 * Delivery shifts, dates without delivery and zones (P-11, #95, F-18).
 *
 * Every change travels as a small operation on one row. A device keeps the operations it sent, so when the server
 * answers `stale_revision` it applies the same operations on the newer list and sends again, without asking. It only
 * asks when the other device changed the same datum to another value, or removed the row it edits.
 *
 * Nothing here adds a first-level field to `setting` or `order`: an earlier app version would stop reading them.
 */

/** Shifts shown in «Turnos», off ones included. Earlier rows hidden behind the shift that replaced them do not count (D-057). */
export const MAX_SHIFTS = 10;
/**
 * Every stored row, hidden earlier rows included: only bounds the storage, nothing is removed to stay under it (D-057).
 * 30 rows keep the `shifts` field under its 16 KB with 64-character ids and 120-character names in letters of up to 2
 * bytes (accents, «ñ»). Names of 120 characters of 3 bytes («…», «€») in every row pass 16 KB: that save is refused by
 * the validator, never stored (second re-review of #95, m-N3).
 */
export const MAX_STORED_SHIFTS = 30;
export const MAX_ZONES = 30;
export const MAX_NO_DELIVERY_DATES = 60;
export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;

export interface DeliveryShift {
  id: string;
  label: string;
  start: string;
  end: string;
  weekdays: number[];
  /** Turned off: offered on no day. Kept because orders still point to it. */
  off?: boolean;
  /** The shift that took its place when its hours changed with future orders in it. */
  replacedBy?: string;
  /** The days it had when it was turned off, to turn it on as it was. */
  lastWeekdays?: number[];
}

export interface DeliveryZone {
  id: string;
  name: string;
  suggestedCents: number;
}

export interface DeliveryRules {
  shifts: DeliveryShift[];
  zones: DeliveryZone[];
  noDeliveryDates: string[];
}

export interface ShiftHours {
  label: string;
  start: string;
  end: string;
}

export type DeliveryOp =
  /** A new shift, born in one day (round 2: «Agregar turno» lives in the day's sheet). */
  | { kind: 'shift-add'; shift: DeliveryShift; index: number }
  /** Name or hours of a shift, in place. `was` is what this device saw. */
  | { kind: 'shift-edit'; id: string; to: ShiftHours; was: ShiftHours; turnOn?: boolean }
  /** New hours while orders wait in the shift: a new shift takes its place, the old one is turned off. With `reuseId`, an
   * earlier row of the same shift that already has those name and hours comes back instead, so the list does not grow
   * (review of #95, M2); `replacement` is used only if that row no longer matches. */
  | { kind: 'shift-replace'; id: string; replacement: DeliveryShift; was: ShiftHours; reuseId?: string }
  /** «Deshacer» of a replace: the old shift goes back on in its days; the new one is removed, or only turned off when
   * an order already uses it (`drop` false). */
  | { kind: 'shift-unreplace'; id: string; replacementId: string; drop: boolean; reused?: boolean }
  /** A shift goes out, or not, one day. */
  | { kind: 'shift-day'; id: string; day: number; on: boolean }
  | { kind: 'shift-off'; id: string }
  | { kind: 'shift-on'; id: string }
  /** Only a shift no order uses. «Deshacer» writes it back with `shift-restore`, same id and position. */
  | { kind: 'shift-remove'; id: string }
  | { kind: 'shift-restore'; shift: DeliveryShift; index: number }
  | { kind: 'date-add'; date: string }
  | { kind: 'date-remove'; date: string }
  | { kind: 'zone-add'; zone: DeliveryZone; index: number }
  | { kind: 'zone-edit'; id: string; to: Omit<DeliveryZone, 'id'>; was: Omit<DeliveryZone, 'id'> }
  | { kind: 'zone-remove'; id: string }
  | { kind: 'zone-restore'; zone: DeliveryZone; index: number };

/** What the other device left, for the sheet to ask «Conservar la otra» or «Usar la mía». */
export type DeliveryConflict =
  | { kind: 'changed'; op: DeliveryOp; id: string; label: string; theirs: ShiftHours | Omit<DeliveryZone, 'id'>; mine: ShiftHours | Omit<DeliveryZone, 'id'>; theirsOff?: boolean }
  | { kind: 'removed'; op: DeliveryOp; id: string; label: string }
  | {
    kind: 'full';
    op?: DeliveryOp;
    list: 'shifts' | 'zones' | 'noDeliveryDates' | 'annual' | 'peaks' | 'promos' | 'dates';
    /** Days without delivery of this phone that did not fit when the list was full. */
    dates?: string[];
    /** Names of this phone's calendar rows (own dates, strong dates, promotions) that did not fit. */
    names?: string[];
  }
  /** Calendar fields (#547): both phones changed the same date or promotion to different values. */
  | {
    kind: 'dates';
    field: 'dates117' | 'noDeliveryDates';
    list?: 'annual' | 'peaks' | 'promos' | 'enabled' | 'noDeliveryDates';
    id: string;
    label: string;
    theirs: unknown;
    mine: unknown;
    /**
     * Found without the base this phone read (an old queued write): the two sides are only compared, so the question
     * cannot say which phone added or removed the row.
     */
    noBase?: true;
  };

export interface ApplyResult {
  rules: DeliveryRules;
  conflicts: DeliveryConflict[];
}

const LOCAL_TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const LOCAL_DATE = /^\d{4}-\d{2}-\d{2}$/;

const copyShift = (shift: DeliveryShift): DeliveryShift => ({
  ...shift,
  weekdays: [...shift.weekdays],
  ...(shift.lastWeekdays ? { lastWeekdays: [...shift.lastWeekdays] } : {}),
});

const copyRules = (rules: DeliveryRules): DeliveryRules => ({
  shifts: rules.shifts.map(copyShift),
  zones: rules.zones.map((zone) => ({ ...zone })),
  noDeliveryDates: [...rules.noDeliveryDates],
});

const sortedDays = (days: Iterable<number>): number[] => [...new Set(days)].sort((a, b) => a - b);

const hoursOf = (shift: DeliveryShift): ShiftHours => ({ label: shift.label, start: shift.start, end: shift.end });
const sameHours = (a: ShiftHours, b: ShiftHours): boolean => a.label === b.label && a.start === b.start && a.end === b.end;
const zoneValue = (zone: DeliveryZone): Omit<DeliveryZone, 'id'> => ({ name: zone.name, suggestedCents: zone.suggestedCents });
const sameZone = (a: Omit<DeliveryZone, 'id'>, b: Omit<DeliveryZone, 'id'>): boolean => a.name === b.name && a.suggestedCents === b.suggestedCents;

/** Rows shown in «Turnos»: every one except the earlier rows hidden behind the shift that replaced them. */
export const shownShifts = <T extends Pick<DeliveryShift, 'replacedBy'>>(shifts: readonly T[]): T[] => shifts.filter((shift) => !shift.replacedBy);

/** A new row fits: it counts in the 10 shown unless it comes back hidden, and always in the stored rows (D-057). */
const rowFits = (shifts: readonly DeliveryShift[], row: Pick<DeliveryShift, 'replacedBy'>): boolean =>
  shifts.length < MAX_STORED_SHIFTS && (Boolean(row.replacedBy) || shownShifts(shifts).length < MAX_SHIFTS);

/** A shift that ends before it starts is an impossible datum; the only shift check that blocks. */
export function shiftTimesValid(start: string, end: string): boolean {
  return LOCAL_TIME.test(start) && LOCAL_TIME.test(end) && start < end;
}

function parseList(value: unknown): unknown[] {
  if (typeof value !== 'string') return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Reads the three lists from the `setting` fields. */
export function readDeliveryRules(fields: Record<string, unknown>): DeliveryRules {
  return {
    shifts: parseList(fields.shifts) as DeliveryShift[],
    zones: parseList(fields.zones) as DeliveryZone[],
    noDeliveryDates: (parseList(fields.noDeliveryDates) as unknown[]).filter((date): date is string => typeof date === 'string'),
  };
}

/** Days with no shift on: they have no delivery. It is counted from the shifts, never kept as a second datum. */
export function noDeliveryWeekdays(shifts: readonly DeliveryShift[]): number[] {
  return WEEKDAYS.filter((day) => !shifts.some((shift) => !shift.off && shift.weekdays.includes(day)));
}

/**
 * The `setting` fields to write. `noDeliveryWeekdays` is written equal to the count so the record never contradicts
 * itself; dates already past are cleaned so the list does not reach its limit.
 */
export function deliveryFields(rules: DeliveryRules, today: string): Record<string, string> {
  const dates = sortedDates(rules.noDeliveryDates.filter((date) => date >= today));
  return {
    shifts: JSON.stringify(rules.shifts.map(storedShift)),
    zones: JSON.stringify(rules.zones.map((zone) => ({ id: zone.id, name: zone.name, suggestedCents: zone.suggestedCents }))),
    noDeliveryDates: JSON.stringify(dates),
    noDeliveryWeekdays: JSON.stringify(noDeliveryWeekdays(rules.shifts)),
  };
}

function storedShift(shift: DeliveryShift): DeliveryShift {
  const stored: DeliveryShift = { id: shift.id, label: shift.label, start: shift.start, end: shift.end, weekdays: sortedDays(shift.weekdays) };
  if (shift.off) stored.off = true;
  if (shift.replacedBy) stored.replacedBy = shift.replacedBy;
  if (shift.lastWeekdays) stored.lastWeekdays = sortedDays(shift.lastWeekdays);
  return stored;
}

const sortedDates = (dates: Iterable<string>): string[] => [...new Set(dates)].sort();

/** Follows `replacedBy` to the shift in force, so an operation made before a replacement lands on its successor. */
export function currentShiftId(shifts: readonly DeliveryShift[], id: string): string {
  const seen = new Set<string>();
  let current = id;
  for (;;) {
    const shift = shifts.find((entry) => entry.id === current);
    if (!shift?.replacedBy || seen.has(current)) return current;
    seen.add(current);
    current = shift.replacedBy;
  }
}

/** Applies the operations in order on a copy. An operation that would overwrite the other device's choice is left out and returned. */
export function applyDeliveryOps(base: DeliveryRules, ops: readonly DeliveryOp[]): ApplyResult {
  const rules = copyRules(base);
  const conflicts: DeliveryConflict[] = [];
  for (const op of ops) {
    const conflict = applyOne(rules, op);
    if (conflict) conflicts.push(conflict);
  }
  return { rules, conflicts };
}

function findShift(rules: DeliveryRules, id: string): DeliveryShift | undefined {
  const target = currentShiftId(rules.shifts, id);
  return rules.shifts.find((shift) => shift.id === target);
}

function insertAt<T>(list: T[], index: number, item: T): void {
  list.splice(Math.max(0, Math.min(index, list.length)), 0, item);
}

function applyOne(rules: DeliveryRules, op: DeliveryOp): DeliveryConflict | null {
  switch (op.kind) {
    case 'shift-add': {
      if (rules.shifts.some((shift) => shift.id === op.shift.id)) return null;
      if (!rowFits(rules.shifts, op.shift)) return { kind: 'full', op, list: 'shifts' };
      insertAt(rules.shifts, op.index, copyShift(op.shift));
      return null;
    }
    case 'shift-restore': {
      if (rules.shifts.some((shift) => shift.id === op.shift.id)) return null;
      if (!rowFits(rules.shifts, op.shift)) return { kind: 'full', op, list: 'shifts' };
      insertAt(rules.shifts, op.index, copyShift(op.shift));
      return null;
    }
    case 'shift-edit': {
      const shift = findShift(rules, op.id);
      if (!shift) return { kind: 'removed', op, id: op.id, label: op.was.label };
      const current = hoursOf(shift);
      if (op.turnOn && shift.off) {
        shift.weekdays = sortedDays(shift.lastWeekdays ?? []);
        delete shift.off;
        delete shift.lastWeekdays;
        Object.assign(shift, op.to);
        return null;
      }
      if (sameHours(current, op.to)) return null;
      if (shift.off) {
        return { kind: 'changed', op, id: shift.id, label: shift.label, theirs: current, mine: op.to, theirsOff: true };
      }
      if (!sameHours(current, op.was)) {
        // Only the fields this device changed count: a name changed there and hours changed here both enter.
        const merged = mergeHours(op.was, current, op.to);
        if (!merged) return { kind: 'changed', op, id: shift.id, label: shift.label, theirs: current, mine: op.to };
        Object.assign(shift, merged);
        return null;
      }
      Object.assign(shift, op.to);
      return null;
    }
    case 'shift-replace': {
      const shift = findShift(rules, op.id);
      if (!shift) return { kind: 'removed', op, id: op.id, label: op.was.label };
      if (rules.shifts.some((entry) => entry.id === op.replacement.id)) return null;
      const current = hoursOf(shift);
      const mine = hoursOf(op.replacement);
      if (sameHours(current, mine)) return null;
      if (!sameHours(current, op.was) && (current.start !== op.was.start || current.end !== op.was.end)) {
        return { kind: 'changed', op, id: shift.id, label: shift.label, theirs: current, mine };
      }
      // A name the other device gave meanwhile is kept when this device did not change it.
      const label = mine.label === op.was.label ? current.label : mine.label;
      const reuse = op.reuseId ? rules.shifts.find((entry) => entry.id === op.reuseId) : undefined;
      const reusable = reuse && reuse !== shift && reuse.off && reuse.label === label && reuse.start === mine.start
        && reuse.end === mine.end && currentShiftId(rules.shifts, reuse.id) === shift.id;
      // The old row goes hidden behind the new one: the shown count stays, only the stored rows grow (D-057).
      if (!reusable && rules.shifts.length >= MAX_STORED_SHIFTS) return { kind: 'full', op, list: 'shifts' };
      const replacement: DeliveryShift = reusable ? reuse : { ...copyShift(op.replacement), label };
      replacement.weekdays = shift.off ? [] : [...shift.weekdays];
      if (shift.off) {
        replacement.off = true;
        replacement.lastWeekdays = [...(shift.lastWeekdays ?? [])];
      } else {
        delete replacement.off;
        delete replacement.lastWeekdays;
      }
      // The row that comes back leaves the chain it closed, and takes the place of the shift it now follows.
      delete replacement.replacedBy;
      if (reusable) rules.shifts.splice(rules.shifts.indexOf(reuse), 1);
      const index = rules.shifts.indexOf(shift);
      shift.lastWeekdays = shift.off ? shift.lastWeekdays ?? [] : [...shift.weekdays];
      shift.off = true;
      shift.weekdays = [];
      shift.replacedBy = replacement.id;
      insertAt(rules.shifts, index, replacement);
      return null;
    }
    case 'shift-unreplace': {
      // The old row itself, not its successor: findShift would follow `replacedBy`.
      const shift = rules.shifts.find((entry) => entry.id === op.id);
      if (!shift) return { kind: 'removed', op, id: op.id, label: op.id };
      if (shift.replacedBy !== op.replacementId) return null;
      const replacement = rules.shifts.find((entry) => entry.id === op.replacementId);
      // The old row comes back to view. With no shown row going hidden or out in exchange (the other phone removed the
      // new one, or it is hidden behind a later one), it is one more shift shown: with the 10 shown it does not fit and
      // asks, like a shift that does not fit (second re-review of #95, m-N2; D-057).
      if ((!replacement || replacement.replacedBy) && shownShifts(rules.shifts).length >= MAX_SHIFTS) {
        return { kind: 'full', op, list: 'shifts' };
      }
      delete shift.replacedBy;
      if (replacement?.off) {
        shift.lastWeekdays = [...(replacement.lastWeekdays ?? shift.lastWeekdays ?? [])];
      } else {
        // The days the new shift has now, so a day changed after the new hours is kept.
        shift.weekdays = sortedDays(replacement ? replacement.weekdays : shift.lastWeekdays ?? []);
        delete shift.off;
        delete shift.lastWeekdays;
      }
      if (!replacement) return null;
      if (op.drop && !op.reused && !replacement.replacedBy) {
        rules.shifts.splice(rules.shifts.indexOf(replacement), 1);
      } else if (!replacement.off) {
        replacement.lastWeekdays = [...replacement.weekdays];
        replacement.weekdays = [];
        replacement.off = true;
      }
      // Kept for an order with the 10 shown already: it goes hidden behind the shift, like a row that came back (D-057).
      const hide = !op.reused && !replacement.replacedBy && rules.shifts.includes(replacement)
        && shownShifts(rules.shifts).length > MAX_SHIFTS;
      if ((op.reused || hide) && !replacement.replacedBy) {
        // An earlier row that had come back: it goes back behind the shift, hidden, and each one to its place.
        replacement.replacedBy = shift.id;
        rules.shifts.splice(rules.shifts.indexOf(shift), 1);
        insertAt(rules.shifts, rules.shifts.indexOf(replacement), shift);
      }
      return null;
    }
    case 'shift-day': {
      const shift = findShift(rules, op.id);
      if (!shift) return op.on ? { kind: 'removed', op, id: op.id, label: op.id } : null;
      if (shift.off) {
        const last = new Set(shift.lastWeekdays ?? []);
        if (op.on) last.add(op.day);
        else last.delete(op.day);
        shift.lastWeekdays = sortedDays(last);
        return null;
      }
      const days = new Set(shift.weekdays);
      if (op.on) days.add(op.day);
      else days.delete(op.day);
      shift.weekdays = sortedDays(days);
      return null;
    }
    case 'shift-off': {
      const shift = findShift(rules, op.id);
      if (!shift || shift.off) return null;
      shift.lastWeekdays = [...shift.weekdays];
      shift.weekdays = [];
      shift.off = true;
      return null;
    }
    case 'shift-on': {
      const shift = findShift(rules, op.id);
      if (!shift) return { kind: 'removed', op, id: op.id, label: op.id };
      if (!shift.off) return null;
      shift.weekdays = sortedDays(shift.lastWeekdays ?? []);
      delete shift.off;
      delete shift.lastWeekdays;
      return null;
    }
    case 'shift-remove': {
      const index = rules.shifts.findIndex((shift) => shift.id === op.id);
      if (index >= 0) rules.shifts.splice(index, 1);
      return null;
    }
    case 'date-add': {
      if (rules.noDeliveryDates.includes(op.date)) return null;
      if (rules.noDeliveryDates.length >= MAX_NO_DELIVERY_DATES) return { kind: 'full', op, list: 'noDeliveryDates' };
      rules.noDeliveryDates = sortedDates([...rules.noDeliveryDates, op.date]);
      return null;
    }
    case 'date-remove': {
      rules.noDeliveryDates = rules.noDeliveryDates.filter((date) => date !== op.date);
      return null;
    }
    case 'zone-add':
    case 'zone-restore': {
      const zone = op.kind === 'zone-add' ? op.zone : op.zone;
      if (rules.zones.some((entry) => entry.id === zone.id)) return null;
      if (rules.zones.length >= MAX_ZONES) return { kind: 'full', op, list: 'zones' };
      insertAt(rules.zones, op.index, { ...zone });
      return null;
    }
    case 'zone-edit': {
      const zone = rules.zones.find((entry) => entry.id === op.id);
      if (!zone) return { kind: 'removed', op, id: op.id, label: op.was.name };
      const current = zoneValue(zone);
      if (sameZone(current, op.to)) return null;
      if (!sameZone(current, op.was)) {
        const name = current.name === op.was.name ? op.to.name : op.to.name === op.was.name ? current.name : null;
        const cents = current.suggestedCents === op.was.suggestedCents ? op.to.suggestedCents
          : op.to.suggestedCents === op.was.suggestedCents ? current.suggestedCents : null;
        if (name === null || cents === null) return { kind: 'changed', op, id: zone.id, label: zone.name, theirs: current, mine: op.to };
        zone.name = name;
        zone.suggestedCents = cents;
        return null;
      }
      Object.assign(zone, op.to);
      return null;
    }
    case 'zone-remove': {
      rules.zones = rules.zones.filter((zone) => zone.id !== op.id);
      return null;
    }
  }
}

/** Three-way merge of a shift's name and hours: null when both devices changed the same datum to different values. */
function mergeHours(was: ShiftHours, theirs: ShiftHours, mine: ShiftHours): ShiftHours | null {
  const label = pick(was.label, theirs.label, mine.label);
  // The two hours are one datum: «4:00 a 7:00» and «4:00 a 8:00» are what was promised, not two separate values.
  const hoursWere = `${was.start}-${was.end}`;
  const hours = pick(hoursWere, `${theirs.start}-${theirs.end}`, `${mine.start}-${mine.end}`);
  if (label === null || hours === null) return null;
  const [start, end] = hours.split('-') as [string, string];
  return { label, start, end };
}

function pick(was: string, theirs: string, mine: string): string | null {
  if (mine === was) return theirs;
  if (theirs === was || theirs === mine) return mine;
  return null;
}

/** The answer to a conflict: «Usar la mía» rewrites the operation over what the other device left. */
export function insistOn(conflict: DeliveryConflict): DeliveryOp | null {
  if (conflict.kind !== 'changed') return null;
  const op = conflict.op;
  if (op.kind === 'shift-edit') {
    const next = { ...op, id: conflict.id, was: conflict.theirs as ShiftHours };
    return conflict.theirsOff ? { ...next, turnOn: true } : next;
  }
  if (op.kind === 'shift-replace') return { ...op, id: conflict.id, was: conflict.theirs as ShiftHours };
  if (op.kind === 'zone-edit') return { ...op, was: conflict.theirs as Omit<DeliveryZone, 'id'> };
  return null;
}

/** «Volver a ponerlo»: the shift the other device removed comes back with this device's last view of it. */
export function bringBack(shift: DeliveryShift, index: number): DeliveryOp {
  return { kind: 'shift-restore', shift: copyShift(shift), index };
}

/** Planning helpers: they read the current rules and return the operations to send. */

export interface ShiftEditPlan {
  ops: DeliveryOp[];
  /** Set when the hours changed with future orders: they keep the shift and the hours they were promised. */
  keptOrders: number;
  replacementId: string | null;
  /** The shift in force is an earlier row that already had these name and hours, not a new one. */
  reused: boolean;
}

/**
 * The 10 shown reached: it speaks only of the shifts she sees, and asks to remove one only when one can be removed
 * (review of #95, M2; D-057).
 */
function shownFullText(removable: number | undefined): string {
  if (removable === 0) return `Ya hay ${MAX_SHIFTS} turnos y todos tienen pedidos, así que ninguno se puede quitar. Por ahora no cabe otro turno.`;
  return `Caben ${MAX_SHIFTS} turnos, contando los apagados. Quita uno que ningún pedido use.`;
}

/** The stored rows reached (D-057): the honest count, earlier rows included, since those are what fills it. */
function storedFullText(removable: number | undefined, then: string, action: string): string {
  const stored = `Ya hay ${MAX_STORED_SHIFTS} turnos guardados, contando los anteriores que conservan sus pedidos`;
  if (removable === 0) return `${stored}, y ninguno se puede quitar. Por ahora ${then}.`;
  return `${stored}. Quita uno que ningún pedido use para ${action}.`;
}

/**
 * Name or days change in place. New hours with future orders in the shift make a new shift in the same position and
 * turn the old one off, so the orders keep what they were promised (section 3 of P-11).
 */
export function planShiftEdit(
  rules: DeliveryRules,
  id: string,
  to: ShiftHours,
  futureOrders: number,
  newId: () => string,
  /** Shifts the screen could remove (no order uses them); unknown when left out. */
  removable?: number,
): ShiftEditPlan {
  const shift = findShift(rules, id);
  if (!shift) throw new Error('Ese turno ya no está: lo quitaron en el otro teléfono.');
  if (!to.label.trim()) throw new Error('Escribe el nombre del turno.');
  if (!shiftTimesValid(to.start, to.end)) throw new Error('El turno tiene que terminar después de empezar.');
  const was = hoursOf(shift);
  const next = { label: to.label.trim(), start: to.start, end: to.end };
  if (sameHours(was, next)) return { ops: [], keptOrders: 0, replacementId: null, reused: false };
  const hoursChanged = was.start !== next.start || was.end !== next.end;
  if (hoursChanged && futureOrders > 0) {
    // Back to the name and hours an earlier row of this shift has: that row comes back and its orders keep them.
    const reuse = rules.shifts.find((entry) => entry.off && entry.id !== shift.id && sameHours(hoursOf(entry), next)
      && currentShiftId(rules.shifts, entry.id) === shift.id);
    // The shown count stays (the old row goes hidden); only the stored rows can be full (D-057).
    if (!reuse && rules.shifts.length >= MAX_STORED_SHIFTS) {
      throw new Error(storedFullText(removable, 'no se pueden cambiar estas horas', 'cambiar estas horas'));
    }
    const fresh = newId();
    const replacement: DeliveryShift = { id: fresh, ...next, weekdays: [...shift.weekdays] };
    return {
      ops: [{ kind: 'shift-replace', id: shift.id, replacement, was, ...(reuse ? { reuseId: reuse.id } : {}) }],
      keptOrders: futureOrders,
      replacementId: reuse?.id ?? fresh,
      reused: Boolean(reuse),
    };
  }
  return { ops: [{ kind: 'shift-edit', id: shift.id, to: next, was }], keptOrders: 0, replacementId: null, reused: false };
}

/** «Deshacer» of new hours that orders keep: the list goes back as it was. The new shift is removed when no order uses it,
 * and only turned off when one already does, so that order keeps what it was promised. */
export function planShiftUnreplace(oldId: string, replacementId: string, usedByOrders: number, reused = false): DeliveryOp {
  if (reused) return { kind: 'shift-unreplace', id: oldId, replacementId, drop: false, reused: true };
  return { kind: 'shift-unreplace', id: oldId, replacementId, drop: usedByOrders === 0 };
}

/** A new shift that goes out on one day: «Agregar turno» at the end of the day's sheet. */
export function planShiftAdd(rules: DeliveryRules, day: number, hours: ShiftHours, id: string, removable?: number): DeliveryOp {
  if (shownShifts(rules.shifts).length >= MAX_SHIFTS) throw new Error(shownFullText(removable));
  if (rules.shifts.length >= MAX_STORED_SHIFTS) throw new Error(storedFullText(removable, 'no cabe otro turno', 'agregar otro'));
  if (!hours.label.trim()) throw new Error('Escribe el nombre del turno.');
  if (!shiftTimesValid(hours.start, hours.end)) throw new Error('El turno tiene que terminar después de empezar.');
  return { kind: 'shift-add', shift: { id, label: hours.label.trim(), start: hours.start, end: hours.end, weekdays: [day] }, index: rules.shifts.length };
}

/** A shift with orders is only turned off; one no order uses can be removed, and «Deshacer» brings it back in place. */
export function planShiftRemove(rules: DeliveryRules, id: string, usedByOrders: number): { op: DeliveryOp; undo: DeliveryOp } {
  const index = rules.shifts.findIndex((shift) => shift.id === id);
  const shift = rules.shifts[index];
  if (!shift) throw new Error('Ese turno ya no está.');
  if (usedByOrders > 0) return { op: { kind: 'shift-off', id }, undo: { kind: 'shift-on', id } };
  return { op: { kind: 'shift-remove', id }, undo: { kind: 'shift-restore', shift: copyShift(shift), index } };
}

export interface EqualizePlan {
  ops: DeliveryOp[];
  /** What each day stops having, named before the tap: «El sábado deja de tener Sábado temprano». */
  losses: { day: number; shiftId: string; label: string }[];
  /** Its inverse, for «Deshacer». */
  undo: DeliveryOp[];
}

/**
 * «Copiar a otros días» (round 2b): the chosen days become **equal** to the source day. Their shifts are replaced,
 * not added to. The shift stays; it only stops being offered that day, so orders keep it.
 */
export function planEqualizeDays(rules: DeliveryRules, from: number, to: readonly number[]): EqualizePlan {
  const ops: DeliveryOp[] = [];
  const undo: DeliveryOp[] = [];
  const losses: EqualizePlan['losses'] = [];
  for (const day of sortedDays(to)) {
    if (day === from) continue;
    for (const shift of rules.shifts) {
      if (shift.off) continue;
      const wanted = shift.weekdays.includes(from);
      const has = shift.weekdays.includes(day);
      if (wanted === has) continue;
      ops.push({ kind: 'shift-day', id: shift.id, day, on: wanted });
      undo.push({ kind: 'shift-day', id: shift.id, day, on: has });
      if (has) losses.push({ day, shiftId: shift.id, label: shift.label });
    }
  }
  return { ops, losses, undo };
}

/** A zone with orders can be removed: each order keeps its cost and address, and the agenda falls back to the neighbourhood. */
export function planZoneRemove(rules: DeliveryRules, id: string): { op: DeliveryOp; undo: DeliveryOp } {
  const index = rules.zones.findIndex((zone) => zone.id === id);
  const zone = rules.zones[index];
  if (!zone) throw new Error('Esa zona ya no está.');
  return { op: { kind: 'zone-remove', id }, undo: { kind: 'zone-restore', zone: { ...zone }, index } };
}

export function planDateAdd(rules: DeliveryRules, date: string, today: string): DeliveryOp {
  if (!LOCAL_DATE.test(date)) throw new Error('Escribe la fecha completa.');
  if (date < today) throw new Error('Esa fecha ya pasó.');
  const upcoming = rules.noDeliveryDates.filter((entry) => entry >= today);
  if (!upcoming.includes(date) && upcoming.length >= MAX_NO_DELIVERY_DATES) {
    throw new Error(`Caben ${MAX_NO_DELIVERY_DATES} fechas sin envío por delante. Quita una para agregar otra.`);
  }
  return { kind: 'date-add', date };
}

export interface ShiftOverlap {
  day: number;
  first: DeliveryShift;
  second: DeliveryShift;
  from: string;
  until: string;
}

/** Two shifts that cross on a day are allowed (two drivers) and warned in the day's sheet. */
export function shiftOverlaps(shifts: readonly DeliveryShift[], day: number): ShiftOverlap[] {
  const live = shiftsOfDay(shifts, day);
  const overlaps: ShiftOverlap[] = [];
  for (let i = 0; i < live.length; i += 1) {
    for (let j = i + 1; j < live.length; j += 1) {
      const first = live[i]!;
      const second = live[j]!;
      const from = first.start > second.start ? first.start : second.start;
      const until = first.end < second.end ? first.end : second.end;
      if (from < until) overlaps.push({ day, first, second, from, until });
    }
  }
  return overlaps;
}

/** The shifts a day offers, by start time. */
export function shiftsOfDay(shifts: readonly DeliveryShift[], day: number): DeliveryShift[] {
  return shifts.filter((shift) => !shift.off && shift.weekdays.includes(day))
    .sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
}

/**
 * The shifts a new or edited order can choose on a date. A date without delivery offers none; a shift turned off is
 * never offered, except the one the order already has, which it keeps.
 */
export function shiftsForDate(rules: Pick<DeliveryRules, 'shifts' | 'noDeliveryDates'>, date: string, keepShiftId?: string | null): DeliveryShift[] {
  const offered = LOCAL_DATE.test(date) && !rules.noDeliveryDates.includes(date)
    ? shiftsOfDay(rules.shifts, new Date(`${date}T12:00:00Z`).getUTCDay())
    : [];
  if (keepShiftId && !offered.some((shift) => shift.id === keepShiftId)) {
    const kept = rules.shifts.find((shift) => shift.id === keepShiftId);
    if (kept) return [...offered, kept];
  }
  return offered;
}
