import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from '@react-native-firebase/firestore';
import type { Note } from '../types';
import type { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';

export const MAX_NOTE_LENGTH = 2000;

export function watchNotes(
  onChange: (notes: Note[], fromCache: boolean) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    query(collection(getFirestore(), 'notes'), orderBy('createdAt', 'desc')),
    { includeMetadataChanges: true },
    (snapshot: FirebaseFirestoreTypes.QuerySnapshot) => {
      const notes = snapshot.docs.map(item => {
        const data = item.data();
        return {
          id: item.id,
          text: typeof data.text === 'string' ? data.text : '',
          createdAt: data.createdAt?.toDate() ?? null,
          pending: item.metadata.hasPendingWrites,
        };
      });
      onChange(notes, snapshot.metadata.fromCache);
    },
    onError,
  );
}

export async function addNote(text: string) {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > MAX_NOTE_LENGTH) {
    throw new Error(
      `Enter a note between 1 and ${MAX_NOTE_LENGTH} characters.`,
    );
  }
  return addDoc(collection(getFirestore(), 'notes'), {
    text: trimmed,
    createdAt: serverTimestamp(),
  });
}

export function deleteNote(id: string) {
  return deleteDoc(doc(getFirestore(), 'notes', id));
}
