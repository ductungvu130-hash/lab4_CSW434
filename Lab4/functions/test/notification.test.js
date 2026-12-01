const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildMessage, createSnapshotHandler } = require('../notification');

const quiet = { info() {}, error() {} };
const change = (id, type = 'added', text = 'Hello') => ({
  type,
  doc: { id, data: () => ({ text }) },
});
const snapshot = changes => ({
  size: changes.length,
  docChanges: () => changes,
});

test('broadcasts valid notification and routing data to every topic subscriber', () => {
  const message = buildMessage('abc', { text: ' x '.repeat(150) });
  assert.equal(message.topic, 'notes');
  assert.equal(message.notification.title, 'New Note Added');
  assert.equal(message.notification.body.length, 200);
  assert.deepEqual(message.data, { screen: 'Notes', noteId: 'abc' });
  assert.equal(message.android.notification.channelId, 'notes');
  assert.equal(buildMessage('abc', { text: '  ' }), null);
});

test('skips startup notes, modifications and deletions; sends only new notes', async () => {
  const sent = [];
  const handler = createSnapshotHandler(
    async message => sent.push(message),
    quiet,
  );
  await handler(snapshot([change('old')]));
  await handler(
    snapshot([
      change('edit', 'modified'),
      change('delete', 'removed'),
      change('new'),
    ]),
  );
  assert.deepEqual(
    sent.map(message => message.data.noteId),
    ['new'],
  );
});

test('a send failure is logged and later new notes are still dispatched in order', async () => {
  const attempts = [];
  const errors = [];
  const handler = createSnapshotHandler(
    async message => {
      attempts.push(message.data.noteId);
      if (message.data.noteId === 'broken') {
        throw new Error('offline');
      }
      return 'sent';
    },
    { info() {}, error: message => errors.push(message) },
  );
  await handler(snapshot([]));
  await Promise.all([
    handler(snapshot([change('broken')])),
    handler(snapshot([change('ok')])),
  ]);
  assert.deepEqual(attempts, ['broken', 'ok']);
  assert.equal(errors.length, 1);
});

test('a reconnect snapshot sends missed additions without broadcasting old notes again', async () => {
  const sent = [];
  const handler = createSnapshotHandler(
    async message => sent.push(message.data.noteId),
    quiet,
  );
  await handler(snapshot([change('old')]));
  await handler(snapshot([change('first')]));
  await handler(
    snapshot([change('old'), change('first'), change('during-disconnect')]),
  );
  assert.deepEqual(sent, ['first', 'during-disconnect']);
});
