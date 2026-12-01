const { test } = require('node:test');
const assert = require('node:assert/strict');
const { watchNotes } = require('../watch-notes');

test('reconnects a failed watch and cancels pending reconnect on shutdown', () => {
  const watches = [];
  const timers = [];
  const cancelled = [];
  const snapshots = [];
  let detached = 0;
  const stop = watchNotes(
    (next, error) => {
      watches.push({ next, error });
      return () => detached++;
    },
    value => snapshots.push(value),
    () => assert.fail('unexpected fatal error'),
    {
      log: { error() {} },
      schedule: (callback, delay) => {
        const timer = { callback, delay };
        timers.push(timer);
        return timer;
      },
      cancel: timer => cancelled.push(timer),
    },
  );
  watches[0].next('baseline');
  watches[0].error(new Error('A backoff operation is already in progress.'));
  assert.equal(timers[0].delay, 1000);
  timers[0].callback();
  assert.equal(watches.length, 2);
  watches[1].next('reconnected');
  assert.deepEqual(snapshots, ['baseline', 'reconnected']);
  watches[1].error(new Error('network disconnected'));
  stop();
  assert.deepEqual(cancelled, [timers[1]]);
  assert.equal(detached, 2);
});

test('reports credential and permission errors without retrying indefinitely', () => {
  let errorCallback;
  const failures = [];
  const stop = watchNotes(
    (_next, error) => {
      errorCallback = error;
      return () => {};
    },
    () => {},
    error => failures.push(error),
    {
      schedule: () => assert.fail('permission error must not retry'),
    },
  );
  const error = Object.assign(new Error('permission denied'), { code: 7 });
  errorCallback(error);
  assert.deepEqual(failures, [error]);
  stop();
});
