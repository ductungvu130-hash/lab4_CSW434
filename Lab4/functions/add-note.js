const { FieldValue } = require('firebase-admin/firestore');
const { connect } = require('./admin');

async function main() {
  const text = process.argv.slice(2).join(' ').trim();
  if (!text || text.length > 2000) {
    throw new Error(
      'Usage: npm run add-note -- "Your note (1-2000 characters)"',
    );
  }
  const { db } = connect();
  try {
    const note = await db
      .collection('notes')
      .add({ text, createdAt: FieldValue.serverTimestamp() });
    console.info(
      `Created note ${note.id}. The running sender will broadcast an FCM notification.`,
    );
  } finally {
    await db.terminate();
  }
}
main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
