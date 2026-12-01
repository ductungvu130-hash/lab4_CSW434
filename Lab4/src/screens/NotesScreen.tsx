import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  addNote,
  deleteNote,
  MAX_NOTE_LENGTH,
  watchNotes,
} from '../services/notes';
import type { Note, PushStatus, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Notes'> & {
  push: PushStatus;
};
const colors = [
  '#E4EBD5',
  '#F8E8B4',
  '#E5DFF2',
  '#F5DCD5',
  '#D9E9E7',
  '#F1E4D5',
];

export function NotesScreen({ navigation, route, push }: Props) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [fromCache, setFromCache] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const list = useRef<FlatList<Note>>(null);
  const input = useRef<TextInput>(null);

  useEffect(() => {
    setLoading(true);
    setError('');
    return watchNotes(
      (items, cached) => {
        setNotes(items);
        setFromCache(cached);
        setLoading(false);
        setError('');
      },
      failure => {
        setError(failure.message);
        setLoading(false);
      },
    );
  }, [attempt]);

  useEffect(() => {
    if (route.params?.notificationId) {
      Keyboard.dismiss();
      list.current?.scrollToOffset({ offset: 0, animated: true });
    }
  }, [route.params?.notificationId]);

  const save = async () => {
    if (saving || !text.trim()) {
      return;
    }
    setSaving(true);
    try {
      await addNote(text);
      setText('');
      Keyboard.dismiss();
    } catch (failure) {
      Alert.alert(
        'Could not save note',
        failure instanceof Error ? failure.message : String(failure),
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (note: Note) => {
    if (deleting.includes(note.id)) {
      return;
    }
    Alert.alert('Delete this note?', note.text.slice(0, 160), [
      { text: 'Keep note', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setDeleting(ids => [...ids, note.id]);
          try {
            await deleteNote(note.id);
          } catch (failure) {
            Alert.alert(
              'Could not delete note',
              failure instanceof Error ? failure.message : String(failure),
            );
          } finally {
            setDeleting(ids => ids.filter(id => id !== note.id));
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>YOUR EVERYDAY SPACE</Text>
            <Text style={styles.heading}>Little notes.</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notification settings"
            onPress={() => navigation.navigate('Notifications')}
            style={styles.notificationButton}
          >
            <Text style={styles.notificationIcon}>●</Text>
            <Text style={styles.notificationLabel}>
              {push.state === 'ready' ? 'Push on' : 'Push setup'}
            </Text>
          </Pressable>
        </View>
        <View style={styles.composer}>
          <Text style={styles.composerLabel}>A thought worth keeping</Text>
          <TextInput
            ref={input}
            testID="note-input"
            accessibilityLabel="New note"
            style={styles.input}
            placeholder="What's on your mind?"
            placeholderTextColor="#92998E"
            multiline
            maxLength={MAX_NOTE_LENGTH}
            value={text}
            onChangeText={setText}
            editable={!saving}
            textAlignVertical="top"
          />
          <View style={styles.composerFooter}>
            <Text style={styles.count}>
              {text.length} / {MAX_NOTE_LENGTH}
            </Text>
            <Pressable
              accessibilityRole="button"
              testID="save-note"
              onPress={save}
              disabled={saving || !text.trim()}
              style={[styles.save, (saving || !text.trim()) && styles.disabled]}
            >
              {saving ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <Text style={styles.saveText}>+ Save Note</Text>
              )}
            </Pressable>
          </View>
        </View>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Recent notes <Text style={styles.total}>{notes.length}</Text>
          </Text>
          <Text style={styles.sync}>
            {fromCache ? 'Local cache' : 'Live · Firestore'}
          </Text>
        </View>
        {error ? (
          <View style={styles.error}>
            <Text style={styles.errorText}>Unable to load notes: {error}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setAttempt(n => n + 1)}
            >
              <Text style={styles.retry}>Try again</Text>
            </Pressable>
          </View>
        ) : null}
        {loading ? (
          <ActivityIndicator style={styles.loading} color="#294E40" />
        ) : (
          <FlatList
            ref={list}
            data={notes}
            keyExtractor={item => item.id}
            numColumns={2}
            contentContainerStyle={styles.list}
            columnWrapperStyle={styles.row}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text style={styles.emptySymbol}>✳</Text>
                <Text style={styles.emptyTitle}>
                  {error
                    ? 'Check your connection'
                    : 'Room for your first thought'}
                </Text>
                <Text style={styles.emptyText}>
                  {error
                    ? 'Verify your Firebase setup, then try again.'
                    : 'Write a little note above. It will find a home here.'}
                </Text>
                {!error && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => input.current?.focus()}
                  >
                    <Text style={styles.retry}>Write a note →</Text>
                  </Pressable>
                )}
              </View>
            }
            renderItem={({ item, index }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Delete note: ${item.text}`}
                accessibilityHint="Opens a delete confirmation"
                onPress={() => confirmDelete(item)}
                disabled={deleting.includes(item.id)}
                style={[
                  styles.card,
                  { backgroundColor: colors[index % colors.length] },
                ]}
              >
                <Text style={styles.cardIndex}>
                  NOTE {String(notes.length - index).padStart(2, '0')}
                </Text>
                <Text style={styles.noteText}>{item.text}</Text>
                <View style={styles.cardFooter}>
                  <Text style={styles.date}>
                    {item.pending
                      ? 'Syncing…'
                      : item.createdAt?.toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                        }) || 'Just now'}
                  </Text>
                  <Text style={styles.deleteHint}>
                    {deleting.includes(item.id)
                      ? 'Deleting…'
                      : 'Tap to delete ↗'}
                  </Text>
                </View>
              </Pressable>
            )}
          />
        )}
        <Text style={styles.footer}>
          A little space for everything on your mind.
        </Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1, backgroundColor: '#F8F7F3' },
  header: {
    paddingHorizontal: 24,
    paddingTop: 22,
    paddingBottom: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: {
    fontSize: 10,
    letterSpacing: 2.2,
    color: '#718074',
    marginBottom: 8,
    fontWeight: '700',
  },
  heading: {
    fontSize: 36,
    fontWeight: '700',
    letterSpacing: -1.5,
    color: '#243D36',
  },
  notificationButton: {
    padding: 10,
    alignItems: 'center',
    backgroundColor: '#E8EDE3',
    borderRadius: 18,
  },
  notificationIcon: { color: '#4E745A', fontSize: 16 },
  notificationLabel: { color: '#375644', fontSize: 10, marginTop: 4 },
  composer: {
    marginHorizontal: 24,
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E6E6DC',
  },
  composerLabel: { fontSize: 12, color: '#4F654F', fontWeight: '600' },
  input: {
    fontSize: 16,
    color: '#243D36',
    minHeight: 95,
    maxHeight: 150,
    paddingTop: 14,
    paddingHorizontal: 0,
  },
  composerFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  count: { fontSize: 10, color: '#8A9287' },
  save: {
    backgroundColor: '#294E40',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  disabled: { opacity: 0.45 },
  saveText: { color: '#FFF', fontSize: 13, fontWeight: '600' },
  sectionHeader: {
    paddingHorizontal: 24,
    marginTop: 28,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#243D36' },
  total: { color: '#92998E', fontWeight: '400' },
  sync: { fontSize: 10, color: '#637A63' },
  list: { paddingHorizontal: 24, paddingBottom: 20, flexGrow: 1 },
  row: { gap: 12 },
  card: {
    flex: 1,
    maxWidth: '50%',
    padding: 16,
    marginBottom: 12,
    borderRadius: 16,
    minHeight: 170,
  },
  cardIndex: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: '#62705C',
    marginBottom: 12,
  },
  noteText: { fontSize: 16, lineHeight: 23, color: '#344639', flex: 1 },
  cardFooter: { marginTop: 18, gap: 5 },
  date: { fontSize: 10, color: '#63705C' },
  deleteHint: { fontSize: 9, color: '#6A7565' },
  empty: { alignItems: 'center', paddingTop: 22, paddingHorizontal: 16 },
  emptySymbol: { fontSize: 42, color: '#9AAB88' },
  emptyTitle: { fontSize: 18, color: '#415743', marginTop: 14 },
  emptyText: {
    fontSize: 13,
    lineHeight: 21,
    color: '#7B8577',
    textAlign: 'center',
    marginTop: 8,
  },
  retry: { color: '#294E40', fontWeight: '600', paddingVertical: 14 },
  loading: { marginTop: 35 },
  error: {
    backgroundColor: '#F7E6DF',
    padding: 14,
    marginHorizontal: 24,
    marginBottom: 12,
    borderRadius: 12,
  },
  errorText: { color: '#8A3D2C', fontSize: 12 },
  footer: {
    textAlign: 'center',
    fontSize: 10,
    color: '#939B8C',
    paddingVertical: 12,
  },
});
