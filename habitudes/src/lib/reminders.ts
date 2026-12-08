import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Habit } from '../db/db';

/** Rappels locaux : programmés sur le téléphone, rien ne passe par un serveur. */
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export const remindersSupported = Platform.OS !== 'web';

async function ensurePermission() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('rappels', {
      name: 'Rappels d’habitudes',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#1F7A5C',
    });
  }
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

export async function cancelReminders(ids: string[]) {
  if (!remindersSupported) return;
  await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));
}

/**
 * (Re)programme les rappels d'une habitude. Renvoie les identifiants à mémoriser.
 * Lève une erreur si l'utilisateur refuse les notifications.
 */
export async function scheduleReminders(habit: Pick<Habit, 'id' | 'name' | 'why' | 'frequency' | 'reminder' | 'notificationIds'>): Promise<string[]> {
  if (!remindersSupported) return [];
  await cancelReminders(habit.notificationIds);
  if (!habit.reminder) return [];
  if (!(await ensurePermission())) throw new Error('Notifications refusées. Activez-les dans les réglages du téléphone.');
  const [hour, minute] = habit.reminder.split(':').map(Number);
  const content = { title: habit.name, body: habit.why || 'C’est le moment de garder votre série !', data: { habitId: habit.id } };
  const f = habit.frequency;
  if (f.kind === 'weekdays') {
    // expo-notifications : 1 = dimanche … 7 = samedi
    return Promise.all(
      f.days.map((d) =>
        Notifications.scheduleNotificationAsync({
          content,
          trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: d + 1, hour, minute, channelId: 'rappels' },
        }),
      ),
    );
  }
  const id = await Notifications.scheduleNotificationAsync({
    content,
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: 'rappels' },
  });
  return [id];
}
