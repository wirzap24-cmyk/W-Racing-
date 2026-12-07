import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/**
 * Rappels LOCAUX programmés par l'utilisateur (relancer un client, préparer une commande…).
 * Ce ne sont pas des notifications Leboncoin : l'app n'a pas accès à la messagerie Leboncoin.
 */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensurePermission() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('rappels', {
      name: 'Rappels WR Racing',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#E10600',
    });
  }
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

export async function scheduleReminder(title: string, body: string, inHours: number, data: Record<string, unknown> = {}) {
  if (!(await ensurePermission())) throw new Error('Notifications refusées. Activez-les dans les réglages du téléphone.');
  return Notifications.scheduleNotificationAsync({
    content: { title, body, data },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(60, Math.round(inHours * 3600)),
      channelId: 'rappels',
    },
  });
}
