(() => {
  "use strict";

  // Keep each world's main activity visible while tucking secondary rooms
  // behind native, accessible disclosure controls. Existing nodes are moved,
  // not cloned, so their IDs, listeners, game state, and save logic remain intact.
  const makeFold = (node, title, note) => {
    if (!node || node.dataset.worldFolded === "1") return null;
    const details = document.createElement("details");
    details.className = "world-extra-fold";
    const summary = document.createElement("summary");
    const copy = document.createElement("span");
    copy.className = "world-extra-fold-copy";
    const strong = document.createElement("strong");
    strong.textContent = title;
    const small = document.createElement("small");
    small.textContent = note;
    copy.append(strong, small);
    const mark = document.createElement("span");
    mark.className = "world-extra-fold-mark";
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = "+";
    summary.append(copy, mark);
    details.append(summary);
    node.before(details);
    details.append(node);
    node.dataset.worldFolded = "1";
    return details;
  };

  const init = () => {
    // Lab: the four quick tools remain visible; the deeper creative workshop
    // opens only when someone wants to spend more time experimenting.
    makeFold(
      document.querySelector(".lab-workshop"),
      "Open the after-hours workshop",
      "Creature design, inventions, and deeper experiments"
    );

    // Mystery Library: keep the first archive tools visible; the longer,
    // multi-room restricted collection becomes an optional exploration.
    makeFold(
      document.querySelector("#mystery-restricted"),
      "Explore the restricted collection",
      "Four deeper rooms, stories, cases, and endings"
    );

    // Confession Room: writing and saved entries remain the first focus.
    makeFold(
      document.querySelector("#diaryKeepsakes"),
      "Open the keepsake rooms",
      "Letters, memory bottles, artifacts, and hidden footnotes"
    );

    // Forgotten Attic: keep the first discoveries visible; extra chapters
    // and repeatable discoveries are available on demand.
    makeFold(
      document.querySelector("#forgotten-attic .attic-new-chapter"),
      "Discover more in the attic",
      "The Music Box, locked cabinet, and keepsake shelf"
    );

    // Rage Room: the three primary release activities stay visible.
    // Journaling and saved drafts are secondary and remain fully available.
    const rageGrid = document.querySelector("#rageRoom .rage-grid");
    if (rageGrid && rageGrid.children.length > 3 && !rageGrid.dataset.worldFolded) {
      const extras = document.createElement("div");
      extras.className = "rage-extra-tools";
      while (rageGrid.children.length > 3) extras.append(rageGrid.children[3]);
      const fold = makeFold(extras, "More ways to let it out", "Private notes, saved drafts, and reflection tools");
      if (fold) rageGrid.after(fold);
      rageGrid.dataset.worldFolded = "1";
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
