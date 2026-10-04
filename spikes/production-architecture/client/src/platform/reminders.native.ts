import * as Notifications from 'expo-notifications';

const CHANNEL = 'avisos';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function ensurePermission(): Promise<boolean> {
  // Android 13+ shows the permission prompt only after a channel exists.
  await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Avisos de MACA', importance: Notifications.AndroidImportance.HIGH });
  if ((await Notifications.getPermissionsAsync()).granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/**
 * Recomputed after every sync and on start. The text is generic on purpose: the lock screen never
 * shows client names, addresses or amounts (red team finding).
 */
export async function rescheduleReminders(count: number, inSeconds = 60): Promise<string> {
  if (!(await ensurePermission())) return 'permiso negado: el aviso se muestra dentro de la app';
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (count === 0) return 'sin avisos programados';
  await Notifications.scheduleNotificationAsync({
    content: { title: 'MACA', body: count === 1 ? 'Tienes 1 cotización por revisar' : `Tienes ${count} cotizaciones por revisar` },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: inSeconds, channelId: CHANNEL },
  });
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return `${scheduled.length} aviso programado en ${inSeconds} s`;
}
