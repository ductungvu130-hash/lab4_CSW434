import {
  initMessaging,
  registerNotificationHandlers,
} from '../src/services/messaging';
import {
  NativeModules,
  PermissionsAndroid,
  NativeEventEmitter,
} from 'react-native';
import {
  getInitialNotification,
  onMessage,
  onNotificationOpenedApp,
  subscribeToTopic,
} from '@react-native-firebase/messaging';

jest.mock('react-native', () => ({
  Platform: { OS: 'android', Version: 33 },
  PermissionsAndroid: {
    PERMISSIONS: { POST_NOTIFICATIONS: 'notifications' },
    RESULTS: { GRANTED: 'granted' },
    check: jest.fn(),
    request: jest.fn(),
  },
  NativeModules: {
    NotificationModule: {
      createChannel: jest.fn(async () => {}),
      displayNotification: jest.fn(async () => {}),
      getInitialNotification: jest.fn(async () => null),
    },
  },
  NativeEventEmitter: jest.fn(() => ({
    addListener: jest.fn(() => ({ remove: jest.fn() })),
  })),
}));
jest.mock('@react-native-firebase/messaging', () => ({
  getMessaging: jest.fn(() => 'messaging'),
  subscribeToTopic: jest.fn(async () => {}),
  getInitialNotification: jest.fn(async () => null),
  onMessage: jest.fn(() => jest.fn()),
  onNotificationOpenedApp: jest.fn(() => jest.fn()),
  onTokenRefresh: jest.fn(() => jest.fn()),
}));

beforeEach(() => {
  jest.clearAllMocks();
  (PermissionsAndroid.check as jest.Mock).mockResolvedValue(true);
  (subscribeToTopic as jest.Mock).mockResolvedValue(undefined);
  (getInitialNotification as jest.Mock).mockResolvedValue(null);
});

test('requests Android 13 notification permission and handles denial', async () => {
  (PermissionsAndroid.check as jest.Mock).mockResolvedValue(false);
  (PermissionsAndroid.request as jest.Mock).mockResolvedValue('denied');
  expect((await initMessaging()).state).toBe('denied');
  expect(subscribeToTopic).not.toHaveBeenCalled();
});

test('subscribes a permitted device to notes and reports connection failure', async () => {
  expect((await initMessaging()).state).toBe('ready');
  expect(subscribeToTopic).toHaveBeenCalledWith('messaging', 'notes');
  (subscribeToTopic as jest.Mock).mockRejectedValue(
    new Error('No Play Services'),
  );
  expect(await initMessaging()).toEqual({
    state: 'error',
    detail: 'No Play Services',
  });
});

test('posts a native notification in foreground and handles background/cold-start taps', async () => {
  (getInitialNotification as jest.Mock).mockResolvedValue({
    messageId: 'cold',
  });
  const tap = jest.fn();
  const cleanup = registerNotificationHandlers(tap);
  await Promise.resolve();
  expect(tap).toHaveBeenCalledWith('cold');
  const foreground = (onMessage as jest.Mock).mock.calls[0][1];
  await foreground({
    messageId: 'fg',
    notification: { title: 'New Note Added', body: 'Shopping' },
  });
  expect(
    NativeModules.NotificationModule.displayNotification,
  ).toHaveBeenCalledWith('New Note Added', 'Shopping', 'fg');
  (onNotificationOpenedApp as jest.Mock).mock.calls[0][1]({
    messageId: 'background',
  });
  expect(tap).toHaveBeenCalledWith('background');
  const emitter = (NativeEventEmitter as jest.Mock).mock.results[0].value;
  emitter.addListener.mock.calls[0][1]('local');
  expect(tap).toHaveBeenCalledWith('local');
  cleanup();
  tap.mockClear();
  (onNotificationOpenedApp as jest.Mock).mock.calls[0][1]({
    messageId: 'after-unmount',
  });
  expect(tap).not.toHaveBeenCalled();
});
