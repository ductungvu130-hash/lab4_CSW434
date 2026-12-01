import React, { useEffect, useState } from 'react';
import { getApps } from '@react-native-firebase/app';
import {
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { NotesScreen } from './src/screens/NotesScreen';
import { NotificationsScreen } from './src/screens/NotificationsScreen';
import {
  initMessaging,
  registerNotificationHandlers,
} from './src/services/messaging';
import type { RootStackParamList, PushStatus } from './src/types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const navigationRef = createNavigationContainerRef<RootStackParamList>();

export default function App() {
  const configured = getApps().length > 0;
  const [push, setPush] = useState<PushStatus>({ state: 'loading' });
  const [pendingTap, setPendingTap] = useState<string>();

  useEffect(() => {
    if (!configured) {
      return;
    }
    let active = true;
    const unsubscribe = registerNotificationHandlers(id => setPendingTap(id));
    initMessaging().then(status => active && setPush(status));
    return () => {
      active = false;
      unsubscribe();
    };
  }, [configured]);

  const openNotes = () => {
    if (pendingTap && navigationRef.isReady()) {
      navigationRef.resetRoot({
        index: 0,
        routes: [{ name: 'Notes', params: { notificationId: pendingTap } }],
      });
      setPendingTap(undefined);
    }
  };

  useEffect(() => {
    if (pendingTap && navigationRef.isReady()) {
      navigationRef.resetRoot({
        index: 0,
        routes: [{ name: 'Notes', params: { notificationId: pendingTap } }],
      });
      setPendingTap(undefined);
    }
  }, [pendingTap]);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F7F3" />
      {configured ? (
        <NavigationContainer ref={navigationRef} onReady={openNotes}>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="Notes">
              {props => <NotesScreen {...props} push={push} />}
            </Stack.Screen>
            <Stack.Screen name="Notifications">
              {props => (
                <NotificationsScreen
                  {...props}
                  push={push}
                  onRetry={async () => {
                    setPush({ state: 'loading' });
                    setPush(await initMessaging());
                  }}
                />
              )}
            </Stack.Screen>
          </Stack.Navigator>
        </NavigationContainer>
      ) : (
        <View style={styles.setup}>
          <Text style={styles.title}>Connect Firebase</Text>
          <Text style={styles.body}>
            Add your project's google-services.json to android/app, then rebuild
            the Android app. See README.md for the setup steps.
          </Text>
        </View>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  setup: {
    flex: 1,
    justifyContent: 'center',
    padding: 32,
    backgroundColor: '#F8F7F3',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#243D36',
    marginBottom: 16,
  },
  body: { fontSize: 16, lineHeight: 26, color: '#54645E' },
});
