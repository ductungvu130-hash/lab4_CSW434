const { connect } = require('./admin');
const { createSnapshotHandler } = require('./notification');
const { watchNotes } = require('./watch-notes');

try {
  const { db, messaging, projectId } = connect();
  console.info(`Lab 4 sender | project: ${projectId} | topic: notes`);
  const handle = createSnapshotHandler(message => messaging.send(message));
  const unsubscribe = watchNotes(
    (next, error) => db.collection('notes').onSnapshot(next, error),
    handle,
    error => {
      console.error(`Firestore listener stopped: ${error.message}`);
      process.exitCode = 1;
      db.terminate().catch(() => undefined);
    },
  );
  const shutdown = () => {
    unsubscribe();
    db.terminate().finally(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
} catch (error) {
  console.error(`Cannot start sender: ${error.message}`);
  process.exitCode = 1;
}
