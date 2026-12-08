(() => {
  "use strict";
  const params = new URLSearchParams(location.search);
  if (params.get("btDiag") !== "1") return;

  const panel = document.createElement("aside");
  panel.id = "btHomeRuntimeDiagnostic";
  panel.setAttribute("aria-label", "Homepage performance diagnostic");
  Object.assign(panel.style, {
    position: "fixed", top: "8px", left: "8px", right: "8px", zIndex: "2147483647",
    maxHeight: "48vh", overflow: "hidden", padding: "10px", boxSizing: "border-box",
    border: "1px solid #c8a7ed", borderRadius: "12px",
    background: "rgba(20, 13, 34, .98)", color: "#fff",
    font: "11px/1.4 ui-monospace, monospace", boxShadow: "0 8px 28px #0009"
  });
  const heading = document.createElement("div");
  heading.textContent = "BT PERFORMANCE DIAGNOSTIC";
  heading.style.cssText = "font-weight:900;margin-bottom:6px;color:#e3c8ff";
  const actions = document.createElement("div");
  actions.style.cssText = "display:flex;gap:8px;margin-bottom:6px";
  const refresh = document.createElement("button");
  refresh.type = "button"; refresh.textContent = "Refresh";
  const copy = document.createElement("button");
  copy.type = "button"; copy.textContent = "Copy report";
  for (const b of [refresh, copy]) b.style.cssText =
    "padding:6px 9px;border:1px solid #b99add;border-radius:8px;background:#49365f;color:white;font-weight:800";
  const status = document.createElement("span");
  status.style.cssText = "align-self:center;color:#e3c8ff";
  actions.append(refresh, copy, status);
  const output = document.createElement("pre");
  output.style.cssText = "margin:0;white-space:pre-wrap;overflow-wrap:anywhere;max-height:calc(48vh - 76px);overflow:hidden";
  panel.append(heading, actions, output);
  document.body.appendChild(panel);

  const errors = [];
  const longTasks = [];
  const longFrames = [];
  const activity = { scroll: 0, touch: 0, pointer: 0, lastScroll: 0, lastTouch: 0, lastPointer: 0 };
  const now = () => performance.now();
  const stamp = value => value ? Math.max(0, Math.round(now() - value)) + "ms ago" : "none";
  const addError = value => { errors.push(String(value).slice(0, 150)); if (errors.length > 3) errors.shift(); };
  window.addEventListener("error", e => { addError("JS: " + (e.message || "unknown") + " @ " + (e.filename || "").split("/").pop() + ":" + e.lineno); });
  window.addEventListener("unhandledrejection", e => { addError("Promise: " + (e.reason?.message || e.reason || "unknown")); });
  window.addEventListener("scroll", () => { activity.scroll++; activity.lastScroll = now(); }, { passive: true });
  document.addEventListener("touchmove", () => { activity.touch++; activity.lastTouch = now(); }, { passive: true, capture: true });
  document.addEventListener("pointerdown", () => { activity.pointer++; activity.lastPointer = now(); }, { passive: true, capture: true });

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
    const gate = document.querySelector("#authGate");
    const count = document.querySelectorAll(".world-card").length;
    const inGrid = grid?.querySelectorAll(".world-card").length ?? 0;
    const size = el => {
      if (!el) return "missing";
      const r = el.getBoundingClientRect(), c = getComputedStyle(el);
      return c.display + "/" + c.opacity + " " + Math.round(r.width) + "x" + Math.round(r.height);
    };
    const scripts = Array.from(document.scripts)
      .filter(x => /multiplayer\.js|homepage-runtime-diagnostic|layout\.js|world-declutter\.js/.test(x.src))
      .map(x => x.src.split("/").pop()).join(", ");
    const lines = [
      "Time: " + new Date().toISOString(),
      "Page: " + document.readyState + " | " + location.hash + " | " + document.visibilityState,
      "Auth: " + document.documentElement.className,
      "Shell/view/grid: " + size(root) + " | " + size(view) + " | " + size(grid),
      "Cards: " + count + " total / " + inGrid + " in grid",
      "Scroll: " + Math.round(window.scrollY || 0) + "px | events " + activity.scroll + " | last " + stamp(activity.lastScroll),
      "Touch: " + activity.touch + " moves | last " + stamp(activity.lastTouch) + " | pointer " + activity.pointer + " | last " + stamp(activity.lastPointer),
      "Long tasks: " + (longTasks.join(" ; ") || "none recorded / unsupported"),
      "Long frames: " + (longFrames.join(" ; ") || "none recorded / unsupported"),
      "Scripts: " + (scripts || "none found"),
      "Recent JS errors: " + (errors.join(" ; ") || "none captured")
    ];
    return lines.join("\n");
  }
  function render() { output.textContent = report(); }
  refresh.addEventListener("click", e => { e.stopPropagation(); render(); status.textContent = "Updated"; });
  copy.addEventListener("click", async e => {
    e.stopPropagation();
    try { await navigator.clipboard.writeText(report()); status.textContent = "Copied!"; }
    catch (_) { status.textContent = "Copy blocked; screenshot this panel."; }
  });
  panel.addEventListener("click", e => e.stopPropagation());
  render();
  window.setInterval(render, 3000);
})();