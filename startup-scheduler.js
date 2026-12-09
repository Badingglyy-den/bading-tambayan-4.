(() => {
  "use strict";

  // These world/community modules are independent enhancements. Keep the
  // static world cards and core navigation on the normal startup path, then
  // execute enhancements in their original order after the first paint.
  // Start at DOMContentLoaded (not window.load): third-party async scripts
  // must never hold the app's interactive startup hostage.
  const modules = [
  "community.js?v=20261208-async-sdk-startup1",
  "lounge.js?v=20261126-6",
  "gathering-grounds.js?v=20261207-grounds7",
  "secret-hunt-extras.js?v=20261208-single-pass1",
  "npc-of-the-day.js?v=20261207-cast-encounters1",
  "arcade-expansion.js?v=20261209-cases-reference-fix1",
  "mystery-library-expansion.js?v=20261130-account-save1",
  "whats-new.js?v=20261208-syntax-and-latest-updates1",
  "null-world.js?v=20261130-account-save1",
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
  window.__btStartupModulesState = { loaded: [], failed: [], current: "" };

  let index = 0;
  let active = false;
  let paused = false;
  let interactionTimer = 0;
  const currentView = () => document.querySelector(".app-view.active")?.dataset.view || "home";
  const pauseForInteraction = () => {
    paused = true;
    window.clearTimeout(interactionTimer);
    interactionTimer = window.setTimeout(() => {
      if (currentView() === "home") idle(loadNext);
    }, 1800);
  };
  const idle = callback => {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(callback, { timeout: 220 });
    } else {
      window.setTimeout(callback, 45);
    }
  };

  function loadNext() {
    // Optional world enhancements must not compete with rendering a secondary
    // destination. Resume in the background only after the user returns Home.
    if (currentView() !== "home") { paused = true; return; }
    paused = false;
    if (index >= modules.length) {
      window.__btStartupModulesState.current = "";
      window.dispatchEvent(new CustomEvent("bt:startup-modules-ready"));
      return;
    }
    const source = modules[index++];
    const name = source.split("?")[0];
    window.__btStartupModulesState.current = name;
    const script = document.createElement("script");
    script.src = source;
    script.async = false;
    script.onload = () => {
      window.__btStartupModulesState.loaded.push(name);
      idle(loadNext);
    };
    script.onerror = () => {
      window.__btStartupModulesState.failed.push(name);
      idle(loadNext);
    };
    document.head.appendChild(script);
  }

  // Optional modules may execute synchronously when inserted. Do not start
  // another one while the user is scrolling, touching, or navigating Home.
  document.addEventListener("scroll", pauseForInteraction, { passive: true, capture: true });
  document.addEventListener("touchstart", pauseForInteraction, { passive: true, capture: true });
  document.addEventListener("pointerdown", pauseForInteraction, { passive: true, capture: true });
  window.addEventListener("bt:app-view-change", event => {
    if (event.detail?.viewId === "home" && paused) pauseForInteraction();
    else if (event.detail?.viewId && event.detail.viewId !== "home") {
      paused = true;
      window.clearTimeout(interactionTimer);
    }
  });

  function start() {
    if (active) return;
    active = true;
    // Give the browser two paint opportunities for the complete static Home
    // shell before beginning optional feature initialization.
    requestAnimationFrame(() => requestAnimationFrame(() => idle(loadNext)));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();