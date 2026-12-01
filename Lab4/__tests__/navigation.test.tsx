import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { createNavigationContainerRef } from '@react-navigation/native';
import { registerNotificationHandlers } from '../src/services/messaging';
import App from '../App';

jest.mock('@react-native-firebase/app', () => ({ getApps: () => [{}] }));
jest.mock('../src/services/messaging', () => ({
  initMessaging: jest.fn(async () => ({ state: 'ready' })),
  registerNotificationHandlers: jest.fn(() => jest.fn()),
}));
jest.mock('../src/screens/NotesScreen', () => ({ NotesScreen: () => null }));
jest.mock('../src/screens/NotificationsScreen', () => ({
  NotificationsScreen: () => null,
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@react-navigation/native', () => ({
  createNavigationContainerRef: jest.fn(() => ({
    current: null,
    isReady: jest.fn(() => false),
    resetRoot: jest.fn(),
  })),
  NavigationContainer: ({
    children,
    ...props
  }: {
    children: React.ReactNode;
  }) => require('react').createElement('Navigation', props, children),
}));
jest.mock('@react-navigation/native-stack', () => ({
  createNativeStackNavigator: () => ({
    Navigator: ({ children }: { children: React.ReactNode }) => children,
    Screen: () => null,
  }),
}));

const nav = (createNavigationContainerRef as jest.Mock).mock.results[0].value;
let app: ReactTestRenderer;
const originalConsoleError = console.error;
beforeAll(() => {
  jest.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    if (!String(args[0]).includes('react-test-renderer is deprecated')) {
      originalConsoleError(...args);
    }
  });
});
afterAll(() => jest.restoreAllMocks());
beforeEach(() => {
  jest.clearAllMocks();
  nav.isReady.mockReturnValue(false);
});
afterEach(async () => {
  await act(async () => app?.unmount());
});

test('queues a cold-start notification until navigation is ready', async () => {
  await act(async () => {
    app = create(<App />);
  });
  const tap = (registerNotificationHandlers as jest.Mock).mock.calls[0][0];
  await act(async () => tap('cold-launch'));
  expect(nav.resetRoot).not.toHaveBeenCalled();
  nav.isReady.mockReturnValue(true);
  await act(async () =>
    app.root.findByType('Navigation' as never).props.onReady(),
  );
  expect(nav.resetRoot).toHaveBeenCalledWith({
    index: 0,
    routes: [{ name: 'Notes', params: { notificationId: 'cold-launch' } }],
  });
});

test('returns to a single Notes screen when a running app receives a tap', async () => {
  nav.isReady.mockReturnValue(true);
  await act(async () => {
    app = create(<App />);
  });
  const tap = (registerNotificationHandlers as jest.Mock).mock.calls[0][0];
  await act(async () => tap('foreground-tap'));
  expect(nav.resetRoot).toHaveBeenCalledTimes(1);
  expect(nav.resetRoot.mock.calls[0][0].routes).toEqual([
    { name: 'Notes', params: { notificationId: 'foreground-tap' } },
  ]);
});
