import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { matchesReminder, REMINDER_PREFIX, type ReminderPlatform } from '../order/notifications';
import {
  matchesSpecialDateReminder, SPECIAL_DATE_REMINDER_PREFIX, type SpecialDateReminderPlatform,
} from '../specialDates/notifications';
import type { SpecialDateNotificationPayload } from './notifications';

const channelId = 'pedidos';
const specialDatesChannelId = 'fechas-especiales';

Notifications.setNotificationHandler({
  async handleNotification() {
    return { shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false };
  },
});

function orderIds(data: Record<string, unknown> | undefined): string[] {
  const ids: unknown = data?.orderIds;
  return Array.isArray(ids) && ids.every((id) => typeof id === 'string' && id.length > 0) ? ids : [];
}

function specialDatePayload(data: Record<string, unknown> | undefined): SpecialDateNotificationPayload {
  return {
    dateId: typeof data?.dateId === 'string' && data.dateId.trim() ? data.dateId.trim() : undefined,
    name: typeof data?.name === 'string' && data.name.trim() ? data.name.trim() : undefined,
    date: typeof data?.date === 'string' && data.date.trim() ? data.date.trim() : undefined,
  };
}

function listenByPrefix(
  prefix: string,
  onHandle: (response: Notifications.NotificationResponse) => void,
): () => void {
  const handle = (response: Notifications.NotificationResponse) => {
    const { identifier } = response.notification.request;
    if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER || !identifier.startsWith(prefix)) return;
    Notifications.clearLastNotificationResponse();
    onHandle(response);
  };
  const subscription = Notifications.addNotificationResponseReceivedListener(handle);
  const last = Notifications.getLastNotificationResponse();
  if (last) handle(last);
  return () => subscription.remove();
}

export function listenForOrderReminder(onOpen: (ids: readonly string[]) => void): () => void {
  return listenByPrefix(REMINDER_PREFIX, (response) => {
    onOpen(orderIds(response.notification.request.content.data));
  });
}

export function listenForSpecialDateReminder(onOpen: (payload: SpecialDateNotificationPayload) => void): () => void {
  return listenByPrefix(SPECIAL_DATE_REMINDER_PREFIX, (response) => {
    onOpen(specialDatePayload(response.notification.request.content.data));
  });
}

async function ensureChannelAndPermission(channel: string, name: string, request: boolean): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(channel, {
      name, importance: Notifications.AndroidImportance.DEFAULT,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !request || !current.canAskAgain || current.status !== 'undetermined') return current.granted;
  return (await Notifications.requestPermissionsAsync()).granted;
}

export const orderNotificationPlatform: ReminderPlatform = {
  supported: true,
  permission: (request) => ensureChannelAndPermission(channelId, 'Avisos de pedidos', request),
  async scheduled() {
    return (await Notifications.getAllScheduledNotificationsAsync())
      .filter(({ identifier }) => identifier.startsWith(REMINDER_PREFIX))
      .map(({ identifier, content }) => ({ id: identifier, orderIds: orderIds(content.data) }));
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

export const specialDateNotificationPlatform: SpecialDateReminderPlatform = {
  supported: true,
  permission: (request) => ensureChannelAndPermission(specialDatesChannelId, 'Fechas especiales', request),
  async scheduled() {
    return (await Notifications.getAllScheduledNotificationsAsync())
      .filter(({ identifier }) => identifier.startsWith(SPECIAL_DATE_REMINDER_PREFIX))
      .map(({ identifier, content }) => {
        const payload = specialDatePayload(content.data);
        return { id: identifier, name: payload.name, date: payload.date };
      });
  },
  async clear(ids) {
    await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
  },
  async clearDelivered(keep) {
    const shown = await Notifications.getPresentedNotificationsAsync();
    const planned = new Map(keep.map((item) => [item.id, item]));
    await Promise.all(shown.filter(({ request }) => {
      if (!request.identifier.startsWith(SPECIAL_DATE_REMINDER_PREFIX)) return false;
      const next = planned.get(request.identifier);
      const payload = specialDatePayload(request.content.data);
      return !next || !matchesSpecialDateReminder({ id: request.identifier, name: payload.name, date: payload.date }, next);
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
        ...(Platform.OS === 'android' && { channelId: specialDatesChannelId }),
      },
    });
  },
};
