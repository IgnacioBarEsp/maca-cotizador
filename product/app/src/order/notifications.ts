import { addDays, localDate } from '../../../shared/src/domain/quote';
import type { OrderRecord } from './repository';

export const REMINDER_PREFIX = 'maca-pedidos-';
export const REMINDER_LIMIT = 40;
const reminderStates = new Set(['confirmado', 'en_produccion', 'listo', 'en_camino']);

export interface Reminder {
  id: string;
  at: number;
  content: { title: string; body: string; data: { count: number; shift: number; orderIds: string[] } };
}

export type ReminderIdentity = { id: string; orderIds: readonly string[] };

export interface ReminderPlatform {
  supported: boolean;
  permission(request: boolean): Promise<boolean>;
  scheduled(): Promise<ReminderIdentity[]>;
  clear(ids: string[]): Promise<void>;
  clearDelivered(keep: readonly Reminder[]): Promise<void>;
  schedule(reminder: Reminder): Promise<void>;
}

export function planReminders(
  orders: readonly Pick<OrderRecord, 'id' | 'state' | 'deliveryDate' | 'shiftId' | 'practice'>[],
  shifts: readonly { id: string; start: string }[],
  now: Date,
  includePresented = false,
): Reminder[] {
  const today = localDate(now);
  const tomorrow = addDays(today, 1);
  const groups = new Map<string, { orderIds: string[]; at: number; shift: number }>();
  for (const order of orders) {
    if (order.practice || !reminderStates.has(order.state) || (order.deliveryDate !== today && order.deliveryDate !== tomorrow)) continue;
    const index = shifts.findIndex(({ id }) => id === order.shiftId);
    const start = shifts[index]?.start ?? '09:00';
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(start)) continue;
    const at = Date.parse(order.deliveryDate + 'T' + start + ':00-06:00') - 30 * 60_000;
    if (at <= now.getTime() && !includePresented) continue;
    const day = order.deliveryDate === today ? 'hoy' : 'manana';
    const key = day + '-' + (index + 1);
    const entry = groups.get(key);
    if (entry) entry.orderIds.push(order.id);
    else groups.set(key, { at, shift: index + 1, orderIds: [order.id] });
  }
  return [...groups.values()].sort((a, b) => a.at - b.at).slice(0, REMINDER_LIMIT).map(({ orderIds, shift, at }) => {
    const count = orderIds.length;
    return {
      id: REMINDER_PREFIX + at + '-' + shift + '-' + count,
      at,
      content: {
        title: 'Pedidos de MACA',
        body: (count === 1 ? '1 pedido' : count + ' pedidos') + (shift ? ' en el próximo turno.' : ' para recoger.'),
        data: { count, shift, orderIds: orderIds.sort() },
      },
    };
  });
}

export function reminderDestination(
  orderIds: readonly string[],
  orders: readonly Pick<OrderRecord, 'id' | 'state' | 'practice'>[],
): string | null {
  if (orderIds.length !== 1) return null;
  return orders.find((order) => order.id === orderIds[0] && !order.practice && reminderStates.has(order.state))?.id ?? null;
}

export function matchesReminder(current: ReminderIdentity, planned: Reminder): boolean {
  const expected = planned.content.data.orderIds;
  return current.id === planned.id && current.orderIds.length === expected.length
    && current.orderIds.every((id, index) => id === expected[index]);
}

export type ReminderStatus = 'unavailable' | 'off' | 'ready' | 'denied' | 'error';

export function createReminderController(platform: ReminderPlatform) {
  let serial = Promise.resolve<ReminderStatus>('off');
  return (enabled: boolean, reminders: readonly Reminder[], request = false, presented = reminders): Promise<ReminderStatus> => {
    const work = async (): Promise<ReminderStatus> => {
      if (!platform.supported) return 'unavailable';
      const current = (await platform.scheduled()).filter(({ id }) => id.startsWith(REMINDER_PREFIX));
      const allowed = enabled && await platform.permission(request);
      if (!allowed) {
        await platform.clear(current.map(({ id }) => id));
        await platform.clearDelivered([]);
        return enabled ? 'denied' : 'off';
      }
      const planned = new Map(reminders.map((item) => [item.id, item]));
      const scheduled = new Set<string>();
      const obsolete = current.filter((item) => {
        const next = planned.get(item.id);
        if (!next || !matchesReminder(item, next)) return true;
        scheduled.add(item.id);
        return false;
      });
      await platform.clear(obsolete.map(({ id }) => id));
      await platform.clearDelivered(presented);
      for (const reminder of reminders) {
        if (!scheduled.has(reminder.id)) await platform.schedule(reminder);
      }
      return 'ready';
    };
    serial = serial.then(work).catch(() => 'error');
    return serial;
  };
}
