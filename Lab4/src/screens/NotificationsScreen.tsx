import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { PushStatus, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Notifications'> & {
  push: PushStatus;
  onRetry: () => Promise<void>;
};
const labels = {
  loading: 'Connecting…',
  ready: 'Ready for new notes',
  denied: 'Permission needed',
  error: 'Connection needs attention',
};

export function NotificationsScreen({ navigation, push, onRetry }: Props) {
  return (
    <SafeAreaView style={styles.root}>
      <Pressable accessibilityRole="button" onPress={() => navigation.goBack()}>
        <Text style={styles.back}>← Your notes</Text>
      </Pressable>
      <Text style={styles.heading}>Stay in the loop.</Text>
      <Text style={styles.body}>
        Get a notification whenever a new note is added, even when the app is in
        the background.
      </Text>
      <View style={styles.card}>
        <Text style={styles.label}>NOTIFICATION STATUS</Text>
        <Text style={styles.status}>{labels[push.state]}</Text>
        {push.detail ? <Text style={styles.body}>{push.detail}</Text> : null}
        {push.state === 'ready' && (
          <Text style={styles.body}>
            This device is subscribed to new notes.
          </Text>
        )}
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={push.state === 'loading'}
        style={styles.button}
        onPress={onRetry}
      >
        <Text style={styles.buttonText}>Retry connection</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => Linking.openSettings().catch(() => undefined)}
      >
        <Text style={styles.back}>Open Android settings ↗</Text>
      </Pressable>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8F7F3', padding: 24 },
  back: { color: '#294E40', paddingVertical: 18, fontSize: 15 },
  heading: { fontSize: 34, fontWeight: '700', color: '#243D36', marginTop: 24 },
  body: { fontSize: 15, color: '#677360', lineHeight: 24, marginTop: 12 },
  card: {
    padding: 24,
    backgroundColor: '#E4EBD5',
    borderRadius: 20,
    marginVertical: 30,
  },
  label: { fontSize: 10, letterSpacing: 1.5, color: '#5E7059' },
  status: { fontSize: 22, fontWeight: '600', color: '#294E40', marginTop: 12 },
  button: {
    backgroundColor: '#294E40',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  buttonText: { color: '#FFF', fontWeight: '600' },
});
