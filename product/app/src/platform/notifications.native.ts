import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { matchesReminder, REMINDER_PREFIX, type ReminderPlatform } from '../order/notifications';

const channelId = 'pedidos';

Notifications.setNotificationHandler({
  async handleNotification() {
    return { shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false };
  },
});

function orderIds(data: Record<string, unknown> | undefined): string[] {
  const ids: unknown = data?.orderIds;
  return Array.isArray(ids) && ids.every((id) => typeof id === 'string' && id.length > 0) ? ids : [];
}

export function listenForOrderReminder(onOpen: (ids: readonly string[]) => void): () => void {
  const handle = (response: Notifications.NotificationResponse) => {
    const { identifier, content } = response.notification.request;
    if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER || !identifier.startsWith(REMINDER_PREFIX)) return;
    Notifications.clearLastNotificationResponse();
    onOpen(orderIds(content.data));
  };
  const subscription = Notifications.addNotificationResponseReceivedListener(handle);
  const last = Notifications.getLastNotificationResponse();
  if (last) handle(last);
  return () => subscription.remove();
}

export const orderNotificationPlatform: ReminderPlatform = {
  supported: true,
  async permission(request) {
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(channelId, {
      name: 'Avisos de pedidos', importance: Notifications.AndroidImportance.DEFAULT,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
    });
    const current = await Notifications.getPermissionsAsync();
    if (current.granted || !request || !current.canAskAgain || current.status !== 'undetermined') return current.granted;
    return (await Notifications.requestPermissionsAsync()).granted;
  },
  async scheduled() {
    return (await Notifications.getAllScheduledNotificationsAsync()).map(({ identifier, content }) => ({ id: identifier, orderIds: orderIds(content.data) }));
  },
  async clear(ids) {
    await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
  },
  async clearDelivered(keep) {
    const shown = await Notifications.getPresentedNotificationsAsync();
    const planned = new Map(keep.map((item) => [item.id, item]));
    await Promise.all(shown.filter(({ request }) => {
      if (!request.identifier.startsWith(REMINDER_PREFIX)) return false;
      const next = planned.get(request.identifier);
      return !next || !matchesReminder({ id: request.identifier, orderIds: orderIds(request.content.data) }, next);
    })
      .map(({ request }) => Notifications.dismissNotificationAsync(request.identifier)));
  },
  async schedule(reminder) {
    await Notifications.scheduleNotificationAsync({
      identifier: reminder.id,
      content: reminder.content,
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminder.at,
        ...(Platform.OS === 'android' && { channelId }),
      },
    });
  },
};
