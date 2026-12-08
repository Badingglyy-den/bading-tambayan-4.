(() => {
  "use strict";
  const params = new URLSearchParams(location.search);
  if (params.get("btDiag") !== "1") return;

  const panel = document.createElement("aside");
  panel.id = "btHomeRuntimeDiagnostic";
  panel.setAttribute("aria-label", "Short homepage startup diagnostic");
  Object.assign(panel.style, {
    position: "fixed", top: "8px", left: "8px", right: "8px", zIndex: "2147483647",
    maxHeight: "38vh", overflow: "hidden", padding: "10px", boxSizing: "border-box",
    border: "1px solid #c8a7ed", borderRadius: "12px",
    background: "rgba(20, 13, 34, .98)", color: "#fff",
    font: "11px/1.4 ui-monospace, monospace", boxShadow: "0 8px 28px #0009"
  });
  const heading = document.createElement("div");
  heading.textContent = "BT QUICK STARTUP REPORT";
  heading.style.cssText = "font-weight:900;margin-bottom:6px;color:#e3c8ff";
  const actions = document.createElement("div");
  actions.style.cssText = "display:flex;gap:8px;margin-bottom:6px";
  const refresh = document.createElement("button");
  refresh.type = "button"; refresh.textContent = "Refresh";
  const copy = document.createElement("button");
  copy.type = "button"; copy.textContent = "Copy report";
  for (const b of [refresh,copy]) b.style.cssText =
    "padding:6px 9px;border:1px solid #b99add;border-radius:8px;background:#49365f;color:white;font-weight:800";
  const status = document.createElement("span");
  status.style.cssText = "align-self:center;color:#e3c8ff";
  actions.append(refresh,copy,status);
  const output = document.createElement("pre");
  output.style.cssText = "margin:0;white-space:pre-wrap;overflow-wrap:anywhere;max-height:calc(38vh - 76px);overflow:hidden";
  panel.append(heading,actions,output);
  document.body.appendChild(panel);

  const errors = [];
  const addError = value => { errors.push(String(value).slice(0,180)); if(errors.length>4) errors.shift(); render(); };
  window.addEventListener("error", e => addError("JS error: "+(e.message||"unknown")+" @"+(e.filename||"").split("/").pop()+":"+e.lineno));
  window.addEventListener("unhandledrejection", e => addError("Promise: "+(e.reason?.message||e.reason||"unknown")));

  function report() {
    const root=document.querySelector("#home"), view=document.querySelector("#view-home");
    const grid=view?.querySelector(".world-grid")||root?.querySelector(".world-grid");
    const gate=document.querySelector("#authGate");
    const cardCount=document.querySelectorAll(".world-card").length;
    const inGrid=grid?.querySelectorAll(".world-card").length ?? 0;
    const size=el=>{if(!el)return "missing";const r=el.getBoundingClientRect();const c=getComputedStyle(el);return c.display+"/"+c.opacity+" "+Math.round(r.width)+"x"+Math.round(r.height)};
    const scripts=Array.from(document.scripts).filter(x=>/multiplayer\.js|homepage-runtime-diagnostic|layout\.js|world-declutter\.js/.test(x.src)).map(x=>x.src.split("/").pop()).join(", ");
    return [
      "Time: "+new Date().toISOString(),
      "Page: "+document.readyState+" | "+location.hash,
      "Auth state: "+document.documentElement.className,
      "Auth gate: "+size(gate),
      "App shell: "+size(root),
      "Home view: "+size(view),
      "World grid: "+size(grid),
      "Cards: "+cardCount+" total / "+inGrid+" in grid",
      "Scripts: "+(scripts||"none found"),
      "Recent JS errors:",
      ...(errors.length?errors:["none captured"])
    ].join("\n");
  }
  function render(){output.textContent=report();}
  refresh.addEventListener("click",e=>{e.stopPropagation();render();status.textContent="Updated";});
  copy.addEventListener("click",async e=>{
    e.stopPropagation();
    try { await navigator.clipboard.writeText(report()); status.textContent="Copied!"; }
    catch (_) { status.textContent="Copy blocked; screenshot this short panel."; }
  });
  panel.addEventListener("click",e=>e.stopPropagation());
  render();
  window.setInterval(render,3000);
})();