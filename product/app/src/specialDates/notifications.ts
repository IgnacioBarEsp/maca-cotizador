import { addDays, localDate } from '../../../shared/src/domain/quote';
import type { ReminderStatus } from '../order/notifications';
import type { SpecialDate, SpecialDatesState } from './dates';
import { isValidMonthDay, resolveOccurrenceDate } from './dates';

export const SPECIAL_DATE_REMINDER_PREFIX = 'maca-fechas-';
export const SPECIAL_DATE_REMINDER_LIMIT = 30;
const DAYS_BEFORE_REMINDER = 7;

export interface SpecialDateReminder {
  id: string;
  at: number;
  content: {
    title: string;
    body: string;
    data: {
      kind: 'special-date';
      dateId: string;
      name: string;
      date: string;
    };
  };
}

export interface SpecialDateReminderIdentity {
  id: string;
  name?: string;
  date?: string;
}

export interface SpecialDateReminderPlatform {
  supported: boolean;
  permission(request: boolean): Promise<boolean>;
  scheduled(): Promise<SpecialDateReminderIdentity[]>;
  clear(ids: string[]): Promise<void>;
  clearDelivered(keep: readonly SpecialDateReminder[]): Promise<void>;
  schedule(reminder: SpecialDateReminder): Promise<void>;
}

/** Plans one local notification at 09:00 CST exactly 7 days before the next occurrence of each date that is turned on. */
export function planSpecialDateReminders(
  dates: readonly SpecialDate[],
  now: Date,
  includeDelivered = false,
): SpecialDateReminder[] {
  const today = localDate(now);
  const baseYear = Number(today.slice(0, 4));
  const items: SpecialDateReminder[] = [];

  for (const entry of dates) {
    const cleanName = entry.name.trim();
    if (entry.off || !cleanName || !isValidMonthDay(entry.month, entry.day)) continue;
    let targetDate = '';
    let reminderAt = 0;
    for (const year of [baseYear, baseYear + 1, baseYear + 2]) {
      const candidate = resolveOccurrenceDate(year, entry.month, entry.day);
      const notifyDay = addDays(candidate, -DAYS_BEFORE_REMINDER);
      const at = Date.parse(`${notifyDay}T09:00:00-06:00`);
      if (at > now.getTime() || (includeDelivered && candidate >= today)) {
        targetDate = candidate;
        reminderAt = at;
        break;
      }
    }
    if (!targetDate) continue;
    items.push({
      id: `${SPECIAL_DATE_REMINDER_PREFIX}${entry.id}-${targetDate}`,
      at: reminderAt,
      content: {
        title: `Se acerca ${cleanName}`,
        body: 'Falta una semana. Prepara una promoción en Precios y descuentos.',
        data: {
          kind: 'special-date',
          dateId: entry.id,
          name: cleanName,
          date: targetDate,
        },
      },
    });
  }

  return items
    .sort((left, right) => left.at - right.at || left.id.localeCompare(right.id))
    .slice(0, SPECIAL_DATE_REMINDER_LIMIT);
}

/**
 * The datum of the «Fechas especiales» row: how many dates send a reminder and which one will send it first. A date whose
 * week already passed reminds until next year, so it is not the next one.
 */
export function specialDatesDatum({ enabled, dates }: SpecialDatesState, now: Date): string {
  if (!enabled) return 'Sin avisos';
  const on = dates.filter((entry) => !entry.off);
  const next = planSpecialDateReminders(on, now)[0];
  return next ? `${on.length} con aviso · próxima: ${next.content.data.name}` : 'Todas apagadas';
}

export function matchesSpecialDateReminder(
  current: SpecialDateReminderIdentity,
  planned: SpecialDateReminder,
): boolean {
  return current.id === planned.id
    && current.name === planned.content.data.name
    && current.date === planned.content.data.date;
}

export function resolveSpecialDateOpenTarget(
  payload: { dateId?: string; name?: string },
  dates: readonly SpecialDate[],
): string | null {
  const match = payload.dateId ? dates.find((entry) => entry.id === payload.dateId) : undefined;
  const resolved = match?.name.trim() || payload.name?.trim() || '';
  return resolved || null;
}

export function createSpecialDateReminderController(platform: SpecialDateReminderPlatform) {
  let serial = Promise.resolve<ReminderStatus>('off');
  return (
    enabled: boolean,
    reminders: readonly SpecialDateReminder[],
    request = false,
    keepDelivered = reminders,
  ): Promise<ReminderStatus> => {
    const work = async (): Promise<ReminderStatus> => {
      if (!platform.supported) return 'unavailable';
      const current = (await platform.scheduled()).filter(({ id }) => id.startsWith(SPECIAL_DATE_REMINDER_PREFIX));
      const allowed = enabled && await platform.permission(request);
      if (!allowed) {
        await platform.clear(current.map(({ id }) => id));
        await platform.clearDelivered([]);
        return enabled ? 'denied' : 'off';
      }
      const planned = new Map(reminders.map((item) => [item.id, item]));
      const active = new Set<string>();
      const obsolete = current.filter((item) => {
        const next = planned.get(item.id);
        if (!next || !matchesSpecialDateReminder(item, next)) return true;
        active.add(item.id);
        return false;
      });
      await platform.clear(obsolete.map(({ id }) => id));
      await platform.clearDelivered(keepDelivered);
      for (const reminder of reminders) {
        if (!active.has(reminder.id)) await platform.schedule(reminder);
      }
      return 'ready';
    };
    serial = serial.then(work).catch(() => 'error');
    return serial;
  };
}
