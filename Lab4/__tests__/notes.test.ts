import { addNote, watchNotes } from '../src/services/notes';
import { addDoc, onSnapshot } from '@react-native-firebase/firestore';

jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(() => 'db'),
  collection: jest.fn(() => 'notes'),
  addDoc: jest.fn(async () => ({ id: 'new' })),
  deleteDoc: jest.fn(),
  doc: jest.fn(),
  onSnapshot: jest.fn(),
  orderBy: jest.fn(),
  query: jest.fn(),
  serverTimestamp: jest.fn(() => 'server-time'),
}));

beforeEach(() => jest.clearAllMocks());

test('rejects empty or oversized notes before writing to Firebase', async () => {
  await expect(addNote(' \n ')).rejects.toThrow('Enter a note');
  await expect(addNote('a'.repeat(2001))).rejects.toThrow('Enter a note');
  expect(addDoc).not.toHaveBeenCalled();
});

test('trims valid text and stores a server timestamp', async () => {
  await addNote('  Buy milk  ');
  expect(addDoc).toHaveBeenCalledWith('notes', {
    text: 'Buy milk',
    createdAt: 'server-time',
  });
});

test('exposes cached and pending data, forwards listener errors and returns cleanup', () => {
  const unsubscribe = jest.fn();
  const onChange = jest.fn();
  const onError = jest.fn();
  (onSnapshot as jest.Mock).mockImplementation(
    (_query, _options, next, failure) => {
      next({
        docs: [
          {
            id: 'pending',
            data: () => ({ text: 'Offline note', createdAt: null }),
            metadata: { hasPendingWrites: true },
          },
        ],
        metadata: { fromCache: true },
      });
      failure(new Error('permission-denied'));
      return unsubscribe;
    },
  );
  expect(watchNotes(onChange, onError)).toBe(unsubscribe);
  expect(onChange).toHaveBeenCalledWith(
    [{ id: 'pending', text: 'Offline note', createdAt: null, pending: true }],
    true,
  );
  expect(onError).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'permission-denied' }),
  );
});
