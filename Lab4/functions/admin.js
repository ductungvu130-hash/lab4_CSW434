const fs = require('node:fs');
const path = require('node:path');
const { cert, getApps, initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');

function connect() {
  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS
    ? path.resolve(process.env.GOOGLE_APPLICATION_CREDENTIALS)
    : path.join(__dirname, 'service-account-key.json');
  if (!fs.existsSync(keyPath)) {
    throw new Error(
      'Missing service-account-key.json. See README.md, Firebase setup step 4.',
    );
  }
  const key = JSON.parse(
    fs.readFileSync(keyPath, 'utf8').replace(/^\uFEFF/, ''),
  );
  if (!key.project_id || !key.client_email || !key.private_key) {
    throw new Error(
      'Invalid service account JSON: project_id, client_email and private_key are required.',
    );
  }
  const app =
    getApps()[0] ||
    initializeApp({ credential: cert(key), projectId: key.project_id });
  return {
    db: getFirestore(app),
    messaging: getMessaging(app),
    projectId: key.project_id,
  };
}
module.exports = { connect };
