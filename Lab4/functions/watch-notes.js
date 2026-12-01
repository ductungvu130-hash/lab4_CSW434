// Reattach a failed watch without resetting the notification handler's baseline.
function watchNotes(listen, onSnapshot, onFatal, options = {}) {
  const log = options.log || console;
  const schedule = options.schedule || setTimeout;
  const cancel = options.cancel || clearTimeout;
  let stopped = false;
  let unsubscribe;
  let timer;
  let delay = 1000;

  function start() {
    if (stopped) {
      return;
    }
    unsubscribe?.();
    unsubscribe = listen(
      snapshot => {
        delay = 1000;
        onSnapshot(snapshot);
      },
      error => {
        if (stopped) {
          return;
        }
        if (
          [7, 16, 'permission-denied', 'unauthenticated'].includes(error.code)
        ) {
          stopped = true;
          onFatal(error);
          return;
        }
        log.error(
          `Firestore connection interrupted: ${error.message}. Reconnecting in ${delay}ms.`,
        );
        timer = schedule(() => {
          timer = undefined;
          start();
        }, delay);
        delay = Math.min(delay * 2, 30000);
      },
    );
  }
  start();
  return () => {
    stopped = true;
    if (timer) {
      cancel(timer);
    }
    unsubscribe?.();
  };
}
module.exports = { watchNotes };
