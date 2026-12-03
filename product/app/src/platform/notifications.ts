import type { ReminderPlatform } from '../order/notifications';
import type { SpecialDateReminderPlatform } from '../specialDates/notifications';

export interface SpecialDateNotificationPayload {
  dateId?: string;
  name?: string;
  date?: string;
}

export function listenForOrderReminder(_onOpen: (ids: readonly string[]) => void): () => void {
  return () => {};
}

export function listenForSpecialDateReminder(_onOpen: (payload: SpecialDateNotificationPayload) => void): () => void {
  return () => {};
}

export const orderNotificationPlatform: ReminderPlatform = {
  supported: false,
  async permission() { return false; },
  async scheduled() { return []; },
  async clear() {},
  async clearDelivered() {},
  async schedule() {},
};

export const specialDateNotificationPlatform: SpecialDateReminderPlatform = {
  supported: false,
  async permission() { return false; },
  async scheduled() { return []; },
  async clear() {},
  async clearDelivered() {},
  async schedule() {},
};
