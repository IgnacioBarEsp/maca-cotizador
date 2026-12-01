import type { ReminderPlatform } from '../order/notifications';

export function listenForOrderReminder(_onOpen: (ids: readonly string[]) => void): () => void {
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
