import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { userService } from './userService';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export type PushRegistration =
  | { status: 'registered'; token: string }
  | { status: 'denied' }
  | { status: 'unavailable'; reason: string };

/** Demande l'autorisation et enregistre le jeton Expo Push auprès du backend. */
export async function registerForPush(): Promise<PushRegistration> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('alerts', {
      name: 'Alertes trafic',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#087CF0',
    });
  }
  const current = await Notifications.getPermissionsAsync();
  let granted = current.granted;
  if (!granted) granted = (await Notifications.requestPermissionsAsync()).granted;
  if (!granted) return { status: 'denied' };

  if (!Device.isDevice) {
    return { status: 'unavailable', reason: 'Les notifications push distantes nécessitent un appareil physique.' };
  }
  const projectId =
    (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ??
    Constants.easConfig?.projectId;
  if (!projectId) {
    return {
      status: 'unavailable',
      reason: 'EAS_PROJECT_ID non configuré : seules les notifications locales (temps réel) sont actives.',
    };
  }
  try {
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    await userService.registerPushToken(data);
    return { status: 'registered', token: data };
  } catch (e) {
    return { status: 'unavailable', reason: e instanceof Error ? e.message : 'Jeton push indisponible.' };
  }
}

/** Notification locale immédiate (utilisée pour les événements reçus par WebSocket). */
export async function notifyLocal(title: string, body: string, data: Record<string, unknown> = {}) {
  await Notifications.scheduleNotificationAsync({
    content: { title, body, data, sound: true },
    trigger: Platform.OS === 'android' ? { channelId: 'alerts' } : null,
  });
}
