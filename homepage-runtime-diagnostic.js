(() => {
  "use strict";
  const params = new URLSearchParams(location.search);
  if (params.get("btDiag") !== "1") return;

  const panel = document.createElement("aside");
  panel.id = "btHomeRuntimeDiagnostic";
  panel.setAttribute("aria-label", "Homepage runtime diagnostic");
  Object.assign(panel.style, {
    position: "fixed", right: "8px", bottom: "84px", zIndex: "2147483647",
    width: "min(340px, calc(100vw - 16px))", maxHeight: "42vh",
    overflow: "auto", padding: "10px", boxSizing: "border-box",
    border: "1px solid #c8a7ed", borderRadius: "12px",
    background: "rgba(20, 13, 34, .97)", color: "#fff",
    font: "11px/1.45 ui-monospace, monospace", whiteSpace: "pre-wrap",
    boxShadow: "0 8px 28px #0009"
  });

  const heading = document.createElement("div");
  heading.textContent = "BT HOMEPAGE DIAGNOSTIC";
  heading.style.cssText = "font-weight:900;margin-bottom:6px;color:#e3c8ff";
  const refresh = document.createElement("button");
  refresh.type = "button";
  refresh.textContent = "Refresh report";
  refresh.style.cssText = "padding:6px 9px;margin:0 0 7px;border:1px solid #b99add;border-radius:8px;background:#49365f;color:white;font-weight:800";
  const output = document.createElement("pre");
  output.style.cssText = "margin:0;white-space:pre-wrap;overflow-wrap:anywhere";
  panel.append(heading, refresh, output);
  document.body.appendChild(panel);

  const errors = [];
  let clickCount = 0;
  let lastClick = "none";
  window.addEventListener("error", event => {
    errors.push("error: " + (event.message || "unknown") + " @" + (event.filename || "").split("/").pop() + ":" + event.lineno);
    if (errors.length > 5) errors.shift();
    render();
  });
  window.addEventListener("unhandledrejection", event => {
    errors.push("promise: " + String(event.reason?.message || event.reason || "unknown"));
    if (errors.length > 5) errors.shift();
    render();
  });

  function describe(el) {
    if (!el) return "missing";
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return [
      "id=" + (el.id || "—"),
      "class=" + (typeof el.className === "string" ? el.className.slice(0, 70) : "—"),
      "hidden=" + el.hidden,
      "display=" + cs.display,
      "visibility=" + cs.visibility,
      "opacity=" + cs.opacity,
      "rect=" + [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)].join(","),
      "scroll=" + el.scrollHeight + "/" + el.clientHeight,
      "parent=" + (el.parentElement?.id || el.parentElement?.className || el.parentElement?.tagName || "—")
    ].join(" | ");
  }

  function detailed(el) {
    if (!el) return "missing";
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return "tag=" + el.tagName.toLowerCase() + " id=" + (el.id || "—") +
      " class=" + (typeof el.className === "string" ? el.className : "—") +
      " inline=" + (el.getAttribute("style") || "—") +
      " display=" + cs.display + " position=" + cs.position +
      " height=" + cs.height + " min=" + cs.minHeight + " max=" + cs.maxHeight +
      " flex=" + cs.flex + " gridRow=" + cs.gridRow + " gridColumn=" + cs.gridColumn +
      " transform=" + cs.transform + " opacity=" + cs.opacity +
      " overflow=" + cs.overflow + " contentVisibility=" + cs.contentVisibility +
      " offset=" + el.offsetWidth + "x" + el.offsetHeight +
      " client=" + el.clientWidth + "x" + el.clientHeight +
      " rect=" + [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)].join(",");
  }

  function render() {
    const root = document.querySelector("#home");
    const view = document.querySelector("#view-home");
    const grid = view?.querySelector(".world-grid") || root?.querySelector(".world-grid");
    const cards = Array.from(document.querySelectorAll(".world-card"));
    const gridCards = grid ? Array.from(grid.querySelectorAll(".world-card")) : [];
    const fold = Array.from(document.querySelectorAll(".home-worlds-more,.home-world-grid-extra"));
    const scroll = document.scrollingElement;
    const overlays = [
      "#btDmWindow", "#btChatroomPage", "#btRoomConversationLayer",
      ".bt-sticker-backdrop", ".welcome-universe", "#authGate",
      ".bt-room-inbox-screen-open", "#ownerMembersModal"
    ];
    const overlayState = overlays.map(sel => {
      const el = document.querySelector(sel);
      if (!el) return sel + ": absent";
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return sel + ": hidden=" + el.hidden + ", display=" + cs.display +
        ", vis=" + cs.visibility + ", z=" + cs.zIndex +
        ", rect=" + [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)].join(",");
    });
    const scripts = Array.from(document.scripts).map(s => s.src).filter(src => /layout\.js|world-declutter\.js|homepage-runtime-diagnostic/.test(src));
    const cardStates = cards.map((card, i) => {
      const cs = getComputedStyle(card);
      const r = card.getBoundingClientRect();
      return (i+1) + ". " + (card.querySelector("h3")?.textContent || "unnamed").trim().slice(0, 35) +
        " | parent=" + (card.parentElement?.className || card.parentElement?.id || "—") +
        " | hidden=" + card.hidden + " display=" + cs.display + " vis=" + cs.visibility +
        " rect=" + Math.round(r.x)+","+Math.round(r.y)+","+Math.round(r.width)+","+Math.round(r.height) +
        " | h=" + cs.height + " min=" + cs.minHeight + " max=" + cs.maxHeight +
        " | offset=" + card.offsetWidth + "x" + card.offsetHeight +
        " | transform=" + cs.transform + " gridRow=" + cs.gridRow + " gridColumn=" + cs.gridColumn;
    });
    output.textContent = [
      "time: " + new Date().toISOString(),
      "url: " + location.href,
      "clicks: " + clickCount + " | last: " + lastClick,
      "cards: document=" + cards.length + " | in grid=" + gridCards.length,
      "grid: " + describe(grid),
      "GRID DETAIL: " + detailed(grid),
      "GRID ROWS: " + (grid ? getComputedStyle(grid).gridTemplateRows : "missing"),
      "ANCESTORS:",
      ...(()=>{const a=[];let n=grid;while(n&&a.length<8){a.push(detailed(n));if(n.id==="view-home")break;n=n.parentElement;}return a;})(),
      "heading: " + describe(document.querySelector("#worlds")),
      "home root: " + describe(root),
      "home view: " + describe(view),
      "scroll: " + (scroll ? scroll.scrollTop + " / " + scroll.scrollHeight + " / " + scroll.clientHeight : "missing"),
      "body overflow: " + getComputedStyle(document.body).overflow + " | body classes: " + document.body.className,
      "html classes: " + document.documentElement.className,
      "legacy folds: " + fold.length + (fold.length ? " | " + fold.map(x => x.className + " open=" + x.open).join(", ") : ""),
      "scripts: " + scripts.join(" ; "),
      "OVERLAYS:",
      ...overlayState,
      "CARD STATES:",
      ...cardStates,
      "JS ERRORS:",
      ...(errors.length ? errors : ["none captured"])
    ].join("\n");
  }

  refresh.addEventListener("click", event => {
    event.stopPropagation();
    render();
  });
  panel.addEventListener("click", event => event.stopPropagation());
  document.addEventListener("click", event => {
    if (panel.contains(event.target)) return;
    clickCount++;
    const target = event.target;
    lastClick = target?.closest?.("button,a,summary")?.outerHTML?.slice(0, 120) ||
      (target?.tagName || "unknown");
    setTimeout(render, 80);
    setTimeout(render, 700);
  }, true);
  window.addEventListener("scroll", () => render(), { passive: true });
  render();
})();
