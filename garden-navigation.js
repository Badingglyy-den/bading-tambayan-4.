(() => {
  "use strict";
  function mountGardenEntrance() {
    const lounge = document.getElementById("view-community");
    const layout = lounge?.querySelector(".hangout-layout");
    const panel = document.getElementById("communityGardenArchive");
    if (!lounge || !layout || !panel) return false;
    if (panel.parentElement !== layout) layout.appendChild(panel);
    panel.classList.add("lounge-community-garden");
    panel.dataset.loungePanel = "garden";
    panel.hidden = true;
    const entry = lounge.querySelector("[data-open-community-garden]");
    if (entry && !entry.dataset.gardenBound) {
      entry.dataset.gardenBound = "true";
      entry.addEventListener("click", event => { event.preventDefault(); event.stopPropagation(); openGarden(); });
    }
    const grid = lounge.querySelector(".lounge-hub-grid");
    if (grid && !grid.querySelector('[data-lounge-open="garden"]')) {
      const tile = document.createElement("button");
      tile.type = "button"; tile.className = "lounge-hub-tile"; tile.dataset.loungeOpen = "garden";
      tile.setAttribute("aria-controls", "communityGardenArchive");
      tile.innerHTML = '<span class="lounge-hub-icon" aria-hidden="true">🌱</span><span class="lounge-hub-copy"><strong>Community Garden</strong><small>Plant, tend, and keep little moments growing</small></span><span class="lounge-hub-arrow" aria-hidden="true">↗</span>';
      grid.appendChild(tile);
    }
    return true;
    function openGarden() {
      if (typeof window.__btOpenLoungePanel === "function") { window.__btOpenLoungePanel("garden", true); return; }
      lounge.querySelectorAll("[data-lounge-panel]").forEach(item => { item.hidden = true; });
      panel.hidden = false;
      const welcome = lounge.querySelector(".lounge-welcome"); if (welcome) welcome.hidden = true;
      const hub = lounge.querySelector(".lounge-hub"); if (hub) hub.hidden = true;
      const back = lounge.querySelector(".lounge-back-button"); if (back) back.hidden = false;
      lounge.dataset.loungeOpen = "garden";
      history.pushState({ view: "community", lounge: "garden" }, "", "#community/garden");
    }
  }
  if (!mountGardenEntrance()) document.addEventListener("DOMContentLoaded", mountGardenEntrance, { once: true });
})();