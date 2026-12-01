const TOPIC = 'notes';

function buildMessage(id, note) {
  if (typeof note.text !== 'string' || !note.text.trim()) {
    return null;
  }
  return {
    topic: TOPIC,
    notification: {
      title: 'New Note Added',
      body: note.text.trim().slice(0, 200),
    },
    data: { screen: 'Notes', noteId: id },
    android: {
      priority: 'high',
      notification: {
        channelId: TOPIC,
        icon: 'ic_notification',
        color: '#294E40',
        sound: 'default',
      },
    },
  };
}

// Baseline the first snapshot so restarting the sender never broadcasts old notes.
// Keep batches ordered and await sends so failures cannot become unhandled rejections.
function createSnapshotHandler(send, log = console) {
  let initial = true;
  const seen = new Set();
  let queue = Promise.resolve();
  return snapshot => {
    if (initial) {
      initial = false;
      snapshot.docChanges().forEach(change => seen.add(change.doc.id));
      log.info(
        `Listening. Skipped ${snapshot.size} existing note(s). Add a NEW note now.`,
      );
      return queue;
    }
    const added = snapshot.docChanges().filter(change => {
      if (change.type === 'removed') {
        seen.delete(change.doc.id);
        return false;
      }
      if (change.type !== 'added' || seen.has(change.doc.id)) {
        return false;
      }
      seen.add(change.doc.id);
      return true;
    });
    queue = queue.then(async () => {
      for (const change of added) {
        const message = buildMessage(change.doc.id, change.doc.data());
        if (!message) {
          continue;
        }
        try {
          const messageId = await send(message);
          log.info(`FCM sent for note ${change.doc.id}: ${messageId}`);
        } catch (error) {
          log.error(`FCM failed for note ${change.doc.id}: ${error.message}`);
        }
      }
    });
    return queue;
  };
}
module.exports = { buildMessage, createSnapshotHandler };
