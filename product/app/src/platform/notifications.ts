import type { ReminderPlatform } from '../order/notifications';

export const orderNotificationPlatform: ReminderPlatform = {
  supported: false,
  async permission() { return false; },
  async scheduled() { return []; },
  async clear() {},
  async clearDelivered() {},
  async schedule() {},
};
