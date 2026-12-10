(() => {
  "use strict";
  const params = new URLSearchParams(location.search);
  // Diagnostics are opt-in only. Owner preview must not inject a full-screen
  // high-z-index diagnostic panel over the actual app interface.
  if (params.get("btDiag") !== "1") return;

  const panel = document.createElement("aside");
  panel.id = "btHomeRuntimeDiagnostic";
  panel.setAttribute("aria-label", "Homepage performance diagnostic");
  Object.assign(panel.style, {
    position: "fixed", top: "8px", left: "8px", right: "8px", zIndex: "2147483647", pointerEvents: "none", touchAction: "pan-y",
    maxHeight: "48vh", overflow: "auto", padding: "10px", boxSizing: "border-box",
    border: "1px solid #c8a7ed", borderRadius: "12px",
    background: "rgba(20, 13, 34, .98)", color: "#fff",
    font: "11px/1.4 ui-monospace, monospace", boxShadow: "0 8px 28px #0009"
  });
  const heading = document.createElement("div");
  heading.textContent = "BT PERFORMANCE DIAGNOSTIC";
  heading.style.cssText = "font-weight:900;margin-bottom:6px;color:#e3c8ff";
  const actions = document.createElement("div");
  actions.style.cssText = "display:flex;gap:8px;margin-bottom:6px;pointer-events:auto";
  const refresh = document.createElement("button");
  refresh.type = "button"; refresh.textContent = "Refresh";
  const copy = document.createElement("button");
  copy.type = "button"; copy.textContent = "Copy report";
  const copySaved = document.createElement("button");
  copySaved.type = "button"; copySaved.textContent = "Copy last scroll";
  for (const b of [refresh, copy, copySaved]) b.style.cssText =
    "padding:8px 10px;min-height:42px;border:1px solid #b99add;border-radius:8px;background:#49365f;color:white;font-weight:800;pointer-events:auto;touch-action:manipulation;cursor:pointer";
  const status = document.createElement("span");
  status.style.cssText = "align-self:center;color:#e3c8ff";
  actions.append(refresh, copy, copySaved, status);
  const output = document.createElement("pre");
  output.style.cssText = "margin:0;white-space:pre-wrap;overflow-wrap:anywhere;max-height:calc(48vh - 76px);overflow:auto;pointer-events:auto;-webkit-overflow-scrolling:touch";
  panel.append(heading, actions, output);
  document.body.appendChild(panel);

  const errors = [];
  const longTasks = [];
  const longFrames = [];
  const activity = { scroll: 0, touch: 0, pointer: 0, lastScroll: 0, lastTouch: 0, lastPointer: 0, lastPoint: null, lastTarget: "none", scrollTarget: "none", scrollTop: 0 };
  const now = () => performance.now();
  const stamp = value => value ? Math.max(0, Math.round(now() - value)) + "ms ago" : "none";
  const addError = value => { errors.push(String(value).slice(0, 150)); if (errors.length > 3) errors.shift(); };
  window.addEventListener("error", e => { addError("JS: " + (e.message || "unknown") + " @ " + (e.filename || "").split("/").pop() + ":" + e.lineno); });
  window.addEventListener("unhandledrejection", e => { addError("Promise: " + (e.reason?.message || e.reason || "unknown")); });
  document.addEventListener("scroll", event => {
    activity.scroll++; activity.lastScroll = now();
    const target = event.target;
    const scrolling = target === document ? document.scrollingElement : target;
    activity.scrollTarget = (scrolling?.id ? "#" + scrolling.id : scrolling?.tagName?.toLowerCase() || "document");
    activity.scrollTop = Math.round(scrolling?.scrollTop || window.scrollY || 0);
    // Persist only a tiny snapshot during scrolling. Building the full report
    // walks the DOM and was itself creating long frames on this mobile page.
    try {
      sessionStorage.setItem("bt-home-last-scroll-diagnostic", JSON.stringify({
        time: new Date().toISOString(),
        target: activity.scrollTarget,
        scrollTop: activity.scrollTop,
        scrollHeight: Math.round(scrolling?.scrollHeight || document.documentElement.scrollHeight),
        activeModule: window.__btStartupModulesState?.current || "none",
        loadedModules: window.__btStartupModulesState?.loaded?.length ?? 0
      }));
    } catch (_) {}
  }, { passive: true, capture: true });
  document.addEventListener("touchmove", () => { activity.touch++; activity.lastTouch = now(); }, { passive: true, capture: true });
  const describeHit = (x, y) => {
    const stack = document.elementsFromPoint(x, y).slice(0, 5);
    return stack.map(el => {
      const c = getComputedStyle(el);
      return el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") +
        (typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().replace(/\\s+/g, ".").slice(0, 55) : "") +
        "{pe:" + c.pointerEvents + ",z:" + c.zIndex + "}";
    }).join(" > ") || "none";
  };
  const rememberPoint = (x, y, source) => {
    activity.lastPoint = { x: Math.round(x), y: Math.round(y), source };
    activity.lastTarget = describeHit(x, y);
  };
  document.addEventListener("pointerdown", e => {
    activity.pointer++; activity.lastPointer = now();
    rememberPoint(e.clientX, e.clientY, "pointerdown");
  }, { passive: true, capture: true });
  document.addEventListener("touchstart", e => {
    const t = e.touches && e.touches[0];
    if (t) rememberPoint(t.clientX, t.clientY, "touchstart");
  }, { passive: true, capture: true });

  try {
    if ("PerformanceObserver" in window && PerformanceObserver.supportedEntryTypes?.includes("longtask")) {
      const observer = new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          const sources = (entry.attribution || []).map(a => a.name || a.containerType || "").filter(Boolean).join(",");
          longTasks.push(Math.round(entry.duration) + "ms" + (sources ? " [" + sources.slice(0, 70) + "]" : ""));
          if (longTasks.length > 5) longTasks.shift();
        }
      });
      observer.observe({ type: "longtask", buffered: true });
    }
  } catch (_) {}
  try {
    if ("PerformanceObserver" in window && PerformanceObserver.supportedEntryTypes?.includes("long-animation-frame")) {
      const observer = new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          const scripts = (entry.scripts || []).map(s => {
            const file = (s.sourceURL || "").split("/").pop().split("?")[0];
            const fn = s.sourceFunctionName || s.invoker || "script";
            return (file || fn) + ":" + Math.round(s.duration) + "ms";
          }).slice(0, 3).join(",");
          longFrames.push(Math.round(entry.duration) + "ms" + (scripts ? " {" + scripts + "}" : ""));
          if (longFrames.length > 5) longFrames.shift();
        }
      });
      observer.observe({ type: "long-animation-frame", buffered: true });
    }
  } catch (_) {}

  function report() {
    const root = document.querySelector("#home");
    const view = document.querySelector("#view-home");
    const grid = view?.querySelector(".world-grid") || root?.querySelector(".world-grid");
    const cards = Array.from(grid?.querySelectorAll(".world-card") || []);
    const first = cards[0], last = cards[cards.length - 1];
    const gate = document.querySelector("#bt-maintenance-screen, #authGate, #maintenanceGate, .bt-maintenance-screen");
    const styleOf = el => {
      if (!el) return "missing";
      const r = el.getBoundingClientRect(), c = getComputedStyle(el);
      return [c.display, "vis=" + c.visibility, "op=" + c.opacity,
        "pe=" + c.pointerEvents, "cv=" + c.contentVisibility,
        "z=" + c.zIndex, "rect=" + [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)].join(",")].join(" ");
    };
    const destinationReport = id => {
      const card = document.getElementById(id);
      if (!card) return id + ": MISSING";
      const describe = el => {
        if (!el) return "missing";
        const s = getComputedStyle(el), r = el.getBoundingClientRect();
        const text = String(el.innerText || el.textContent || "").replace(/\\s+/g, " ").trim().slice(0, 90);
        return (el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().replace(/\\s+/g, ".") : "")) +
          "{txt:" + JSON.stringify(text) + ",d:" + s.display + ",v:" + s.visibility +
          ",o:" + s.opacity + ",color:" + s.color + ",fill:" + s.getPropertyValue("-webkit-text-fill-color") +
          ",fs:" + s.fontSize + ",lh:" + s.lineHeight + ",w:" + Math.round(r.width) +
          ",h:" + Math.round(r.height) + ",pos:" + s.position + ",clip:" + s.clipPath +
          ",rects:" + el.getClientRects().length + "}";
      };
      const parent = card.parentElement;
      const children = [".world-icon", ".world-kicker", "h3", "p", "b"]
        .map(selector => describe(card.querySelector(selector))).join(" | ");
      const c = getComputedStyle(card), r = card.getBoundingClientRect();
      return id + ": parent=" + (parent?.id || parent?.className || parent?.tagName || "none") +
        " | card{d:" + c.display + ",v:" + c.visibility + ",o:" + c.opacity +
        ",cv:" + c.contentVisibility + ",color:" + c.color + ",fs:" + c.fontSize +
        ",w:" + Math.round(r.width) + ",h:" + Math.round(r.height) +
        ",overflow:" + c.overflow + ",clip:" + c.clipPath + ",filter:" + c.filter +
        ",transform:" + c.transform + "} | " + children;
    };
    const resourceReport = () => {
      const links = Array.from(document.querySelectorAll('link[rel="stylesheet"]'));
      return links.map(link => {
        const url = new URL(link.href, location.href);
        return url.pathname.split("/").pop() + (link.sheet ? ":loaded" : ":NOT-LOADED");
      }).join(", ");
    };
    const topAt = el => {
      if (!el) return "missing";
      const r = el.getBoundingClientRect();
      const x = Math.max(1, Math.min(innerWidth - 1, r.left + Math.min(r.width/2, innerWidth/2)));
      const y = Math.max(1, Math.min(innerHeight - 1, r.top + Math.min(r.height/2, innerHeight/2)));
      const top = document.elementFromPoint(x,y);
      return (top?.tagName || "none") + "#" + (top?.id || "") + "." + (typeof top?.className === "string" ? top.className.trim().replace(/\\s+/g,".").slice(0,80) : "");
    };
    const scripts = Array.from(document.scripts)
      .filter(x => /multiplayer\\.js|homepage-runtime-diagnostic|layout\\.js|world-declutter\\.js|startup-scheduler/.test(x.src))
      .map(x => x.src.split("/").pop()).join(", ");
    const state = window.__btStartupModulesState || {};
    const viewportHits = [
      ["center", innerWidth / 2, innerHeight / 2],
      ["lower", innerWidth / 2, Math.max(1, innerHeight - 90)]
    ].map(([label, x, y]) => label + ": " + describeHit(x, y)).join(" | ");
    const fixedLayers = Array.from(document.querySelectorAll("header, nav, aside, [role='dialog'], .modal, .overlay, .app-nav, .topbar, #bt-owner-preview-banner, #btHomeRuntimeDiagnostic"))
      .filter(el => {
        const c = getComputedStyle(el);
        if (c.position !== "fixed" && c.position !== "sticky") return false;
        if (c.display === "none" || c.visibility === "hidden" || Number(c.opacity) < 0.05 || c.pointerEvents === "none") return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight;
      })
      .slice(0, 12)
      .map(el => {
        const c = getComputedStyle(el), r = el.getBoundingClientRect();
        return (el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") +
          (typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().replace(/\\s+/g, ".").slice(0, 40) : "") +
          "{z:" + c.zIndex + ",pe:" + c.pointerEvents + ",y:" + Math.round(r.top) + ",h:" + Math.round(r.height) + "}");
      }).join(" | ");
    const lines = [
      "Time: " + new Date().toISOString(),
      "Page: " + document.readyState + " | " + location.hash + " | " + document.visibilityState,
      "Auth: " + document.documentElement.className + " | state=" + (document.documentElement.dataset.btAuthState || "unset") + " | supabaseSDK=" + (!!window.supabase?.createClient) + " | sharedClient=" + (!!window.tambayanSupabaseClient?.auth) + " | savedSessionKey=" + (() => { try { return !!localStorage.getItem("sb-lieisalrqexbqvgjwekv-auth-token"); } catch (_) { return "storage-blocked"; } })(),
      "Shell: " + styleOf(root),
      "Home view: " + styleOf(view),
      "Grid: " + styleOf(grid),
      "Cards: " + cards.length + " | first: " + styleOf(first) + " | last: " + styleOf(last),
      destinationReport("feedbackWallWorldCard"),
      destinationReport("dreamscapeWorldCard"),
      "Stylesheets: " + resourceReport(),
      "Hit test grid: " + topAt(grid) + " | first card: " + topAt(first),
      "Gate: " + styleOf(gate),
      "Scroll: window=" + Math.round(window.scrollY || 0) + "px | target=" + activity.scrollTarget + " top=" + activity.scrollTop + "px | events " + activity.scroll + " | last " + stamp(activity.lastScroll),
      "Touch: " + activity.touch + " moves | last " + stamp(activity.lastTouch) + " | pointer " + activity.pointer + " | last " + stamp(activity.lastPointer),
      "Last tap point: " + (activity.lastPoint ? activity.lastPoint.source + " " + activity.lastPoint.x + "," + activity.lastPoint.y + " => " + activity.lastTarget : "none"),
      "Viewport hit stack: " + viewportHits,
      "Visible fixed/sticky layers: " + (fixedLayers || "none"),
      "Long tasks: " + (longTasks.join(" ; ") || "none recorded / unsupported"),
      "Long frames: " + (longFrames.join(" ; ") || "none recorded / unsupported"),
      "Staged modules: current=" + (state.current || "none") + " loaded=" + (state.loaded?.length ?? "n/a") + " failed=" + ((state.failed || []).join(",") || "none"),
      "Scripts: " + (scripts || "none found"),
      "Recent JS errors: " + (errors.join(" ; ") || "none captured")
    ];
    return lines.join("\\n");
  }
  function render() { output.textContent = report(); }
  refresh.addEventListener("click", e => { e.stopPropagation(); render(); status.textContent = "Updated"; });
  copy.addEventListener("click", async e => {
    e.stopPropagation();
    try { await navigator.clipboard.writeText(report()); status.textContent = "Copied!"; }
    catch (_) { status.textContent = "Copy blocked; screenshot this panel."; }
  });
  copySaved.addEventListener("click", async e => {
    e.stopPropagation();
    let saved = "";
    try { saved = sessionStorage.getItem("bt-home-last-scroll-diagnostic") || ""; } catch (_) {}
    if (!saved) { status.textContent = "No scroll snapshot saved yet."; return; }
    let snapshot = saved;
    try { snapshot = JSON.stringify(JSON.parse(saved), null, 2); } catch (_) {}
    const combined = report() + "\\nLast scroll snapshot: " + snapshot;
    try { await navigator.clipboard.writeText(combined); status.textContent = "Last scroll copied!"; }
    catch (_) { output.textContent = combined; status.textContent = "Snapshot shown below; copy it after reload."; }
  });
  render();
})();