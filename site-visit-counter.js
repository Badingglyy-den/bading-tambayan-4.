(() => {
  "use strict";

  // Shared public counter across the live site and Cloudflare preview.
  // CounterAPI's legacy v1 endpoint was retired on August 7, 2026.
  const COUNTER_SCRIPT = "https://counterapi.com/c.js?ns=bading-tambayan-4";

  function addStyles() {
    if (document.getElementById("btVisitCounterStyles")) return;
    const style = document.createElement("style");
    style.id = "btVisitCounterStyles";
    style.textContent = `
      .bt-visit-counter {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        flex: 0 0 auto;
        min-width: 92px;
        min-height: 34px;
        box-sizing: border-box;
        padding: 6px 9px;
        border: 1px solid rgba(190,170,230,.32);
        border-radius: 999px;
        background: rgba(17,13,29,.92);
        color: #f6efff;
        box-shadow: 0 5px 18px rgba(0,0,0,.22);
        font: 700 11px/1.2 system-ui, sans-serif;
        letter-spacing: .04em;
        white-space: nowrap;
        pointer-events: none;
      }
      .bt-visit-dot {
        width: 7px;
        height: 7px;
        flex: 0 0 7px;
        border-radius: 50%;
        background: #8de5bb;
        box-shadow: 0 0 8px rgba(141,229,187,.7);
      }
      .bt-visit-counter .counterapi {
        display: inline-block;
        min-width: 18px;
        min-height: 14px;
        color: #fff;
        font: inherit;
        letter-spacing: .02em;
      }
      .bt-visit-counter .counterapi * {
        color: inherit !important;
        font: inherit !important;
      }
      @media (max-width: 768px) {
        .top-actions { gap: 5px; }
        .top-actions .bt-visit-counter {
          min-width: 78px;
          min-height: 32px;
          gap: 5px;
          padding: 5px 6px;
          font-size: 10px;
        }
      }
      @media (max-width: 380px) {
        .top-actions .bt-visit-counter {
          min-width: 70px;
          gap: 4px;
          padding: 5px;
          font-size: 9px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function mountCounter() {
    if (document.getElementById("btVisitCounter")) return;
    const badge = document.createElement("aside");
    badge.id = "btVisitCounter";
    badge.className = "bt-visit-counter";
    badge.setAttribute("aria-label", "Unique website visits");
    badge.innerHTML = [
      '<span class="bt-visit-dot" aria-hidden="true"></span>',
      '<span class="bt-visit-label">VISITS</span>',
      '<span class="counterapi" key="website-visits" action="view" unique="true" noIcon="true" noCss="true" aria-label="Unique visit count">…</span>'
    ].join("");

    const headerActions = document.querySelector(".topbar .top-actions");
    if (headerActions) headerActions.appendChild(badge);
    else document.body.appendChild(badge);
  }

  function loadCounterApi() {
    if (document.querySelector('script[data-bt-counter-api="true"]')) return;
    const script = document.createElement("script");
    script.src = COUNTER_SCRIPT;
    script.async = true;
    script.dataset.btCounterApi = "true";
    script.onerror = () => {
      const target = document.querySelector("#btVisitCounter .counterapi");
      if (target) {
        target.textContent = "—";
        target.title = "Visit count is temporarily unavailable";
      }
    };
    document.head.appendChild(script);
  }

  function start() {
    addStyles();
    mountCounter();
    loadCounterApi();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
