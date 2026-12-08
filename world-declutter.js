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

    // Chaos Arcade: show a small starter set first, with the remaining games
    // grouped behind one clear control. Existing article nodes are moved intact.
    const arcadeGrid = document.querySelector("#games .game-grid");
    if (arcadeGrid && !arcadeGrid.dataset.calmFolded) {
      const gameCards = Array.from(arcadeGrid.children).filter(node => node.matches(".game-card"));
      if (gameCards.length > 4) {
        const fold = document.createElement("details");
        fold.className = "arcade-more-fold";
        const summary = document.createElement("summary");
        const copy = document.createElement("span");
        copy.className = "arcade-more-copy";
        const strong = document.createElement("strong");
        strong.textContent = "Explore more games";
        const small = document.createElement("small");
        small.textContent = gameCards.length - 4 + " more games, puzzles, and championship challenges";
        copy.append(strong, small);
        const mark = document.createElement("span");
        mark.className = "arcade-more-mark";
        mark.setAttribute("aria-hidden", "true");
        mark.textContent = "+";
        summary.append(copy, mark);
        const content = document.createElement("div");
        content.className = "arcade-more-content";
        const extraGrid = document.createElement("div");
        extraGrid.className = "game-grid arcade-more-grid";
        content.append(extraGrid);
        fold.append(summary, content);
        arcadeGrid.append(fold);
        gameCards.slice(4).forEach(card => extraGrid.append(card));
      }
      arcadeGrid.dataset.calmFolded = "1";
    }

    // Home: keep the identity and a small set of destinations immediately
    // visible. Move secondary profile details and additional worlds into
    // native disclosures; moving nodes preserves IDs and existing handlers.
    const profileHero = document.querySelector("#home .profile-hero");
    if (profileHero && !profileHero.dataset.calmFolded) {
      const profileTop = profileHero.querySelector(".profile-hero-top");
      const profileExtras = [
        profileHero.querySelector(".profile-personal-note"),
        profileHero.querySelector(".profile-featured-showcase"),
        profileHero.querySelector(".profile-hero-bio")
      ].filter(Boolean);
      if (profileTop && profileExtras.length) {
        const fold = document.createElement("details");
        fold.className = "home-profile-fold";
        const summary = document.createElement("summary");
        summary.innerHTML = '<span><strong>More about your profile</strong><small>Your mood, favorite finds, and introduction</small></span><b aria-hidden="true">＋</b>';
        const content = document.createElement("div");
        content.className = "home-profile-fold-content";
        fold.append(summary, content);
        profileTop.after(fold);
        profileExtras.forEach(node => content.append(node));
        profileHero.dataset.calmFolded = "1";
      }
    }

    const homeWorldGrid = document.querySelector("#home .world-grid");
    if (homeWorldGrid && homeWorldGrid.children.length > 4 && !homeWorldGrid.dataset.calmFolded) {
      const more = document.createElement("details");
      more.className = "home-worlds-more";
      const summary = document.createElement("summary");
      summary.innerHTML = '<span><strong>Explore more worlds</strong><small>More places to visit, whenever you feel like exploring</small></span><b aria-hidden="true">＋</b>';
      const content = document.createElement("div");
      content.className = "home-worlds-more-content";
      const extraGrid = document.createElement("div");
      extraGrid.className = "world-grid home-world-grid-extra";
      content.append(extraGrid);
      more.append(summary, content);
      homeWorldGrid.after(more);
      while (homeWorldGrid.children.length > 4) extraGrid.append(homeWorldGrid.children[4]);
      homeWorldGrid.dataset.calmFolded = "1";
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
