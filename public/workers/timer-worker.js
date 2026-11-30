let timerId = null;
let targetEndTime = 0;
let lastSentSeconds = -1;

self.onmessage = (event) => {
  const { type, durationSeconds } = event.data;

  if (type === "START") {
    if (timerId) clearInterval(timerId);
    targetEndTime = Date.now() + durationSeconds * 1000;
    lastSentSeconds = -1;

    timerId = setInterval(() => {
      const remainingMs = targetEndTime - Date.now();
      const remainingSeconds = Math.max(0, Math.ceil(remainingMs / 1000));

      if (remainingSeconds !== lastSentSeconds) {
        lastSentSeconds = remainingSeconds;
        self.postMessage({ type: "TICK", remainingSeconds });
      }

      if (remainingSeconds <= 0) {
        clearInterval(timerId);
        timerId = null;
        lastSentSeconds = -1;
        self.postMessage({ type: "DONE" });
      }
    }, 250);
  }

  if (type === "PAUSE" || type === "RESET") {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
      lastSentSeconds = -1;
    }
  }
};
