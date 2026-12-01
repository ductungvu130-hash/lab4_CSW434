import {
  getMessaging,
  getInitialNotification,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  subscribeToTopic,
} from '@react-native-firebase/messaging';
import {
  NativeEventEmitter,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import type { PushStatus } from '../types';

type NotificationBridge = {
  createChannel(): Promise<void>;
  displayNotification(
    title: string,
    body: string,
    messageId: string,
  ): Promise<void>;
  getInitialNotification(): Promise<string | null>;
  addListener(name: string): void;
  removeListeners(count: number): void;
};
const bridge = NativeModules.NotificationModule as
  | NotificationBridge
  | undefined;

export async function initMessaging(): Promise<PushStatus> {
  try {
    if (!bridge) {
      throw new Error(
        'NotificationModule is missing. Rebuild the Android app.',
      );
    }
    await bridge.createChannel();
    if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
      const permission = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
      const granted =
        (await PermissionsAndroid.check(permission)) ||
        (await PermissionsAndroid.request(permission)) ===
          PermissionsAndroid.RESULTS.GRANTED;
      if (!granted) {
        return {
          state: 'denied',
          detail: 'Allow notifications in Android Settings, then retry.',
        };
      }
    }
    await subscribeToTopic(getMessaging(), 'notes');
    return { state: 'ready' };
  } catch (error) {
    return {
      state: 'error',
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}

export function registerNotificationHandlers(onTap: (id: string) => void) {
  const messaging = getMessaging();
  let active = true;
  const emitTap = (id?: string) => {
    if (active) {
      onTap(id || `notification-${Date.now()}`);
    }
  };
  const foreground = onMessage(messaging, async message => {
    try {
      await bridge?.displayNotification(
        message.notification?.title || 'New Note Added',
        message.notification?.body ||
          (typeof message.data?.text === 'string'
            ? message.data.text
            : 'Open your notes to read more.'),
        message.messageId || `note-${Date.now()}`,
      );
    } catch (error) {
      console.warn('Unable to show foreground notification:', error);
    }
  });
  const opened = onNotificationOpenedApp(messaging, message =>
    emitTap(message.messageId),
  );
  const tokenRefresh = onTokenRefresh(messaging, () => {
    subscribeToTopic(messaging, 'notes').catch(error =>
      console.warn('Topic subscription:', error),
    );
  });
  const nativeTap = bridge
    ? new NativeEventEmitter(bridge).addListener('notificationOpened', emitTap)
    : undefined;
  getInitialNotification(messaging)
    .then(message => message && emitTap(message.messageId))
    .catch(error => console.warn('Initial FCM notification:', error));
  bridge
    ?.getInitialNotification()
    .then(id => id && emitTap(id))
    .catch(error => console.warn('Initial local notification:', error));
  return () => {
    active = false;
    foreground();
    opened();
    tokenRefresh();
    nativeTap?.remove();
  };
}
