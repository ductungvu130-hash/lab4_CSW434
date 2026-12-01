const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const appOnly = process.argv.includes('--app');
let failures = 0;
function check(relative, validate) {
  const file = path.join(root, relative);
  if (!fs.existsSync(file)) {
    console.error(`MISSING: ${relative}`);
    failures++;
    return null;
  }
  try {
    const data = JSON.parse(
      fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''),
    );
    validate(data);
    console.info(`OK: ${relative}`);
    return data;
  } catch (error) {
    console.error(`INVALID: ${relative}: ${error.message}`);
    failures++;
    return null;
  }
}
const app = check('android/app/google-services.json', data => {
  if (
    !data.project_info?.project_id ||
    !data.client?.some(
      client =>
        client.client_info?.android_client_info?.package_name === 'com.lab4',
    )
  ) {
    throw new Error(
      'Register the Android package com.lab4 in Firebase and download its configuration.',
    );
  }
});
if (!appOnly) {
  const server = check('functions/service-account-key.json', data => {
    if (!data.project_id || !data.client_email || !data.private_key) {
      throw new Error(
        'Download a service account private key from Firebase Console.',
      );
    }
  });
  if (app && server && app.project_info.project_id !== server.project_id) {
    console.error(
      'ERROR: Android and server configurations belong to different Firebase projects.',
    );
    failures++;
  }
}
if (failures) {
  console.error(
    'See README.md for Firebase setup instructions. No credential contents were printed.',
  );
  process.exitCode = 1;
}
