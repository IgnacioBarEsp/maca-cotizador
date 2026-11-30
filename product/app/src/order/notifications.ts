import { addDays, localDate } from '../../../shared/src/domain/quote';
import type { OrderRecord } from './repository';

export const REMINDER_PREFIX = 'maca-pedidos-';
export const REMINDER_LIMIT = 40;
const reminderStates = new Set(['confirmado', 'en_produccion', 'listo', 'en_camino']);

export interface Reminder {
  id: string;
  at: number;
  content: { title: string; body: string; data: { count: number; shift: number } };
}

export interface ReminderPlatform {
  supported: boolean;
  permission(request: boolean): Promise<boolean>;
  scheduled(): Promise<string[]>;
  clear(ids: string[]): Promise<void>;
  clearDelivered(): Promise<void>;
  schedule(reminder: Reminder): Promise<void>;
}

export function planReminders(
  orders: readonly Pick<OrderRecord, 'state' | 'deliveryDate' | 'shiftId' | 'practice'>[],
  shifts: readonly { id: string; start: string }[],
  now: Date,
): Reminder[] {
  const today = localDate(now);
  const tomorrow = addDays(today, 1);
  const counts = new Map<string, { count: number; at: number; shift: number }>();
  for (const order of orders) {
    if (order.practice || !reminderStates.has(order.state) || (order.deliveryDate !== today && order.deliveryDate !== tomorrow)) continue;
    const index = shifts.findIndex(({ id }) => id === order.shiftId);
    const start = shifts[index]?.start ?? '09:00';
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(start)) continue;
    const at = Date.parse(order.deliveryDate + 'T' + start + ':00-06:00') - 30 * 60_000;
    if (at <= now.getTime()) continue;
    const day = order.deliveryDate === today ? 'hoy' : 'manana';
    const key = day + '-' + (index + 1);
    const entry = counts.get(key);
    counts.set(key, { at, shift: index + 1, count: (entry?.count ?? 0) + 1 });
  }
  return [...counts.values()].sort((a, b) => a.at - b.at).slice(0, REMINDER_LIMIT).map(({ count, shift, at }) => ({
    id: REMINDER_PREFIX + at + '-' + shift + '-' + count,
    at,
    content: {
      title: 'Pedidos de MACA',
      body: (count === 1 ? '1 pedido' : count + ' pedidos') + (shift ? ' en el próximo turno.' : ' para recoger.'),
      data: { count, shift },
    },
  }));
}

export function reminderDestination(
  id: string,
  orders: readonly Pick<OrderRecord, 'id' | 'state' | 'deliveryDate' | 'shiftId' | 'practice'>[],
  shifts: readonly { id: string }[],
  now: Date,
): { day: 'hoy' | 'manana'; orderId: string | null } | null {
  if (!id.startsWith(REMINDER_PREFIX)) return null;
  const fields = /^(\d{13})-(\d+)-([1-9]\d*)$/.exec(id.slice(REMINDER_PREFIX.length));
  if (!fields) return null;
  const [, at, shift, count] = fields;
  // The notification carries the start minus 30 minutes, which can fall on the previous date.
  const date = localDate(new Date(Number(at) + 30 * 60_000));
  const matches = count === '1' ? orders.filter((order) => !order.practice && reminderStates.has(order.state)
    && order.deliveryDate === date && shifts.findIndex(({ id }) => id === order.shiftId) + 1 === Number(shift)) : [];
  return {
    day: date === addDays(localDate(now), 1) ? 'manana' : 'hoy',
    orderId: matches.length === 1 ? matches[0]!.id : null,
  };
}

export type ReminderStatus = 'unavailable' | 'off' | 'ready' | 'denied' | 'error';

export function createReminderController(platform: ReminderPlatform) {
  let serial = Promise.resolve<ReminderStatus>('off');
  return (enabled: boolean, reminders: readonly Reminder[], request = false): Promise<ReminderStatus> => {
    const work = async (): Promise<ReminderStatus> => {
      if (!platform.supported) return 'unavailable';
      const current = (await platform.scheduled()).filter((id) => id.startsWith(REMINDER_PREFIX));
      const allowed = enabled && await platform.permission(request);
      if (!allowed) {
        await platform.clear(current);
        await platform.clearDelivered();
        return enabled ? 'denied' : 'off';
      }
      const planned = new Set(reminders.map(({ id }) => id));
      const scheduled = new Set(current);
      await platform.clear(current.filter((id) => !planned.has(id)));
      for (const reminder of reminders) {
        if (!scheduled.has(reminder.id)) await platform.schedule(reminder);
      }
      return 'ready';
    };
    serial = serial.then(work).catch(() => 'error');
    return serial;
  };
}
