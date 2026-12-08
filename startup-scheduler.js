(() => {
  "use strict";

  // Keep the app shell, account, navigation, and messaging on the normal
  // startup path. These independent world modules are safe to run after the
  // document is ready, so initialize them one at a time during idle periods.
  const modules = [
    "cosmic-frontier.js?v=20261130-account-save1",
    "barangay-chronicles.js?v=20261207-neighborhood-adventure2",
    "my-space.js?v=20261207-space-shop3",
    "dopamine-district.js?v=20261207-memory-under-pressure2",
    "game-corner-social.js?v=20261129-gamecontent1",
    "game-show.js?v=20261207-studio42-1",
    "game-corner-booths.js?v=20261207-prize-counter1"
  ];

  if (window.__btStartupSchedulerStarted) return;
  window.__btStartupSchedulerStarted = true;
  window.__btStartupModulesState = { loaded: [], failed: [] };

  let index = 0;
  const scheduleIdle = callback => {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(callback, { timeout: 1400 });
    } else {
      window.setTimeout(() => callback({ timeRemaining: () => 0 }), 120);
    }
  };

  function loadNext() {
    if (index >= modules.length) return;
    const source = modules[index++];
    const script = document.createElement("script");
    script.src = source;
    script.async = false;
    script.onload = () => {
      window.__btStartupModulesState.loaded.push(source.split("?")[0]);
      scheduleIdle(loadNext);
    };
    script.onerror = () => {
      window.__btStartupModulesState.failed.push(source.split("?")[0]);
      scheduleIdle(loadNext);
    };
    document.head.appendChild(script);
  }

  const start = () => scheduleIdle(loadNext);
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
})();
