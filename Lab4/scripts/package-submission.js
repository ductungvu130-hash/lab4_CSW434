const { spawnSync } = require('node:child_process');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const id = process.argv[2] || 'StudentID';
if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
  throw new Error('Student ID can contain letters, numbers, _ and - only.');
}
const result = spawnSync(
  'python',
  [path.join(__dirname, 'package_submission.py'), id],
  { cwd: root, stdio: 'inherit' },
);
if (result.error) {
  console.error('Python 3 is required to package the source.');
}
process.exitCode = result.status ?? 1;
