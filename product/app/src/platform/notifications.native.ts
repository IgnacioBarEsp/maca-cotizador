import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { REMINDER_PREFIX, type ReminderPlatform } from '../order/notifications';

const channelId = 'pedidos';

Notifications.setNotificationHandler({
  async handleNotification() {
    return { shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false };
  },
});

export function listenForOrderReminder(onOpen: (id: string) => void): () => void {
  const handle = (response: Notifications.NotificationResponse) => {
    const { identifier } = response.notification.request;
    if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER || !identifier.startsWith(REMINDER_PREFIX)) return;
    Notifications.clearLastNotificationResponse();
    onOpen(identifier);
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
    return (await Notifications.getAllScheduledNotificationsAsync()).map(({ identifier }) => identifier);
  },
  async clear(ids) {
    await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
  },
  async clearDelivered() {
    const shown = await Notifications.getPresentedNotificationsAsync();
    await Promise.all(shown.filter(({ request }) => request.identifier.startsWith(REMINDER_PREFIX))
      .map(({ request }) => Notifications.dismissNotificationAsync(request.identifier)));
  },
  async schedule(reminder) {
    const { count, shift } = reminder.content.data;
    await Notifications.scheduleNotificationAsync({
      identifier: reminder.id,
      content: { title: reminder.content.title, body: reminder.content.body, data: { count, shift } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminder.at,
        ...(Platform.OS === 'android' && { channelId }),
      },
    });
  },
};
