(() => {
  "use strict";

  // Lightweight public visit counter for the Bading Tambayan homepage.
  // One increment per browser tab session; reloads in the same tab do not inflate it.
  const COUNTER_URL = "https://counterapi.com/api/bading-tambayan-4/view/website-visits";
  const SESSION_KEY = "bt_visit_counted_v1";

  function addStyles() {
    if (document.getElementById("btVisitCounterStyles")) return;
    const style = document.createElement("style");
    style.id = "btVisitCounterStyles";
    style.textContent = `
      .bt-visit-counter {
        position: fixed;
        right: max(12px, env(safe-area-inset-right));
        bottom: max(12px, env(safe-area-inset-bottom));
        z-index: 90;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        max-width: calc(100vw - 24px);
        padding: 8px 11px;
        border: 1px solid rgba(190,170,230,.28);
        border-radius: 999px;
        background: rgba(17,13,29,.88);
        color: #f6efff;
        box-shadow: 0 5px 18px rgba(0,0,0,.24);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        font: 700 11px/1.2 system-ui, sans-serif;
        letter-spacing: .06em;
        pointer-events: none;
      }
      .bt-visit-dot { width: 7px; height: 7px; flex: 0 0 7px; border-radius: 50%; background: #8de5bb; box-shadow: 0 0 8px rgba(141,229,187,.7); }
      .bt-visit-label { opacity: .78; }
      .bt-visit-number { font-size: 12px; font-variant-numeric: tabular-nums; letter-spacing: .02em; }
      /* Keep the counter above the fixed mobile bottom-navigation bar. */
      @media (max-width: 768px) {
        .bt-visit-counter {
          right: 9px;
          bottom: calc(88px + env(safe-area-inset-bottom));
          padding: 7px 9px;
          gap: 6px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function mountCounter() {
    if (document.getElementById("btVisitCounter")) return;
    const corner = document.createElement("aside");
    corner.id = "btVisitCounter";
    corner.className = "bt-visit-counter";
    corner.setAttribute("aria-label", "Website visit count");
    corner.innerHTML = '<span class="bt-visit-dot" aria-hidden="true"></span><span class="bt-visit-label">VISITS</span><strong class="bt-visit-number" aria-live="polite">—</strong>';
    document.body.appendChild(corner);
  }

  async function updateCount() {
    const number = document.querySelector("#btVisitCounter .bt-visit-number");
    if (!number) return;
    try {
      let shouldCount = true;
      try {
        shouldCount = sessionStorage.getItem(SESSION_KEY) !== "yes";
      } catch (_) {}
      const response = await fetch(COUNTER_URL + (shouldCount ? "" : "?readOnly=true"), {
        method: "GET",
        cache: "no-store",
        mode: "cors"
      });
      if (!response.ok) throw new Error("Counter service unavailable");
      const data = await response.json();
      const count = Number(data.value);
      if (!Number.isFinite(count)) throw new Error("Invalid counter response");
      number.textContent = count.toLocaleString();
      number.title = count.toLocaleString() + " recorded website visits";
      if (shouldCount) {
        try { sessionStorage.setItem(SESSION_KEY, "yes"); } catch (_) {}
      }
    } catch (error) {
      number.textContent = "—";
      number.title = "Visit count is temporarily unavailable";
      console.warn("Website visit counter could not load:", error);
    }
  }

  function start() {
    addStyles();
    mountCounter();
    updateCount();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
