(() => {
  "use strict";

  // Lightweight public visit counter for the Bading Tambayan homepage.
  // One increment per browser/device browser-storage identity; repeat visits do not inflate it.
  const COUNTER_URL = "https://counterapi.com/api/bading-tambayan-4/view/website-visits";
  const DEVICE_KEY = "bt_visit_device_counted_v1";

  function addStyles() {
    if (document.getElementById("btVisitCounterStyles")) return;
    const style = document.createElement("style");
    style.id = "btVisitCounterStyles";
    style.textContent = `
      .bt-visit-counter {
        position: static;
        right: auto;
        bottom: auto;
        flex: 0 0 auto;
        z-index: 90;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        max-width: 112px;
        padding: 7px 9px;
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
      .top-actions .bt-visit-counter { position: static; }
      @media (max-width: 768px) {
        .top-actions { gap: 6px; }
        .top-actions .bt-visit-counter { padding: 6px 7px; gap: 4px; }
        .top-actions .bt-visit-label { display: none; }
        .top-actions .bt-visit-number { font-size: 11px; }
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
    const headerActions = document.querySelector(".topbar .top-actions");
    if (headerActions) {
      headerActions.appendChild(corner);
    } else {
      document.body.appendChild(corner);
    }
  }

  async function recordVisitor() {
    // One log entry per browser tab session; the server captures the request IP.
    try {
      if (sessionStorage.getItem("bt_visitor_ip_logged_v1") === "yes") return;
      const response = await fetch("https://lieisalrqexbqvgjwekv.supabase.co/functions/v1/visitor-ip-logs", {
        method: "POST",
        headers: {
          "apikey": "sb_publishable_sDPQI0S05ykOaMye6_CrzA_zMOskR0P",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ path: location.pathname + location.hash, referrer: document.referrer || null }),
        keepalive: true
      });
      if (response.ok) sessionStorage.setItem("bt_visitor_ip_logged_v1", "yes");
    } catch (error) {
      console.warn("Visitor logging is temporarily unavailable:", error);
    }
  }

  async function updateCount() {
    const number = document.querySelector("#btVisitCounter .bt-visit-number");
    if (!number) return;
    try {
      let shouldCount = true;
      try {
        shouldCount = localStorage.getItem(DEVICE_KEY) !== "yes";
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
        try { localStorage.setItem(DEVICE_KEY, "yes"); } catch (_) {}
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
    recordVisitor();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
