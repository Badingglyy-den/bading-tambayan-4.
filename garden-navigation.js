(() => {
  "use strict";

  function mountGardenEntrance() {
    const lounge = document.getElementById("view-community");
    const layout = lounge?.querySelector(".hangout-layout");
    const panel = document.getElementById("communityGardenArchive");
    const grid = lounge?.querySelector(".lounge-hub-grid");
    if (!lounge || !layout || !panel || !grid) return false;

    // Move the Garden out of its legacy <details> archive so it is a real,
    // independently visible Lounge destination, not a collapsed archive child.
    if (panel.parentElement !== layout) layout.appendChild(panel);
    panel.classList.add("lounge-community-garden");
    panel.dataset.loungePanel = "garden";
    panel.hidden = true;

    let tile = grid.querySelector('[data-lounge-open="garden"]');
    if (!tile) {
      tile = document.createElement("button");
      tile.type = "button";
      tile.className = "lounge-hub-tile";
      tile.dataset.loungeOpen = "garden";
      tile.setAttribute("aria-controls", "communityGardenArchive");
      tile.innerHTML = `
        <span class="lounge-hub-icon" aria-hidden="true">🌱</span>
        <span class="lounge-hub-copy"><strong>Community Garden</strong><small>Plant, tend, and keep little moments growing</small></span>
        <span class="lounge-hub-arrow" aria-hidden="true">↗</span>
      `;
      grid.appendChild(tile);
    }

    if (!tile.dataset.gardenBound) {
      tile.dataset.gardenBound = "true";
      tile.addEventListener("click", event => {
        event.stopPropagation();
        if (typeof window.__btOpenLoungePanel === "function") {
          window.__btOpenLoungePanel("garden", true);
          return;
        }
        lounge.querySelectorAll("[data-lounge-panel]").forEach(item => { item.hidden = true; });
        panel.hidden = false;
        const welcome = lounge.querySelector(".lounge-welcome");
        if (welcome) welcome.hidden = true;
        const hub = grid.closest(".lounge-hub");
        if (hub) hub.hidden = true;
        const back = lounge.querySelector(".lounge-back-button");
        if (back) back.hidden = false;
        lounge.dataset.loungeOpen = "garden";
        history.pushState({ view: "community", lounge: "garden" }, "", "#community/garden");
      });
    }
    return true;
  }

  if (!mountGardenEntrance()) {
    document.addEventListener("DOMContentLoaded", mountGardenEntrance, { once: true });
  }
})();
