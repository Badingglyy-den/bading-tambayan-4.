(() => {
  "use strict";

  // Lightweight public visit counter for the Bading Tambayan homepage.
  // One increment per browser tab session; reloads in the same tab do not inflate it.
  const COUNTER_URL = "https://counterapi.com/api/bading-tambayan-4/view/website-visits";
  const SESSION_KEY = "bt_visit_counted_v1";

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
    mountCounter();
    updateCount();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
