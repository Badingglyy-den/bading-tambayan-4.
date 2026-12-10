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

    // Final homepage integrity pass. layout.js creates the Home view before
    // this script's DOMContentLoaded callback runs. Older cached declutter builds
    // could still have moved world cards into a closed disclosure after layout.js
    // performed its recovery. Restore the original card nodes here, after every
    // declutter operation, preserving order, handlers, and saved state.
    const homeRoot = document.querySelector("#home");
    const homeView = document.querySelector("#view-home");
    const homeGrid = homeView?.querySelector(".world-grid") || homeRoot?.querySelector(".world-grid");
    const homeHeading = homeView?.querySelector("#worlds") || homeRoot?.querySelector("#worlds");

    // #home remains the outer main container after layout.js creates
    // #view-home. Search that complete container so legacy folded cards are
    // recovered even if a stale script placed them beside the current view.
    if (homeRoot && homeGrid) {
      // Search the whole document, not only #home: an older initializer may
      // have moved a destination card outside <main>. Reparent the original
      // nodes so their listeners and any attached state remain intact.
      const allWorldCards = Array.from(document.querySelectorAll(".world-card"));
      const ensureDestinationCard = (id, markup) => {
        let card = document.getElementById(id);
        if (!card) {
          const template = document.createElement("template");
          template.innerHTML = markup.trim();
          card = template.content.firstElementChild;
        }
        if (card && card.parentElement !== homeGrid) homeGrid.appendChild(card);
        return card;
      };
      const feedbackCard = ensureDestinationCard(
        "feedbackWallWorldCard",
        '<a id="feedbackWallWorldCard" class="world-card" href="#feedbackWall"><span class="world-icon">📌</span><span class="world-kicker">COMMUNITY BOARD</span><h3>The Feedback Wall</h3><p>Pin suggestions, questions, bug reports, and feedback for our little universe.</p><b>Leave a note ↗</b></a>'
      );
      const dreamscapeCard = ensureDestinationCard(
        "dreamscapeWorldCard",
        '<a id="dreamscapeWorldCard" class="world-card dreamscape-card" href="#dreamscapeOverlay" data-open-dreamscape><span class="world-icon">☁️</span><span class="world-kicker">WORLD 11 · THE PLACES BETWEEN SLEEP</span><h3>The Dreamscape</h3><p>Wander through impossible places, solve gentle mysteries, and gather the memories hidden inside your dreams.</p><b>Enter the Dreamscape ↗</b></a>'
      );
      [feedbackCard, dreamscapeCard].forEach(card => {
        if (!card) return;
        card.hidden = false;
        card.style.setProperty("display", "flex", "important");
        card.style.setProperty("visibility", "visible", "important");
        card.style.setProperty("opacity", "1", "important");
        card.style.setProperty("content-visibility", "visible", "important");
      });
      homeRoot.querySelectorAll(".home-worlds-more, .home-world-grid-extra").forEach(wrapper => wrapper.remove());
      if (homeHeading) homeHeading.hidden = false;
      homeGrid.hidden = false;
      homeGrid.style.setProperty("display", "grid", "important");
      homeGrid.style.setProperty("content-visibility", "visible", "important");
      allWorldCards.forEach(card => {
        card.hidden = false;
        card.style.setProperty("display", "flex", "important");
        card.style.setProperty("content-visibility", "visible", "important");
      });

      // Enforce the intended Home order after layout.js and the declutter
      // recovery have both run: profile -> stats -> Worlds -> Daily Tambayan.
      // Move the original nodes only; never clone/rebuild cards or progress.
      const homeStats = homeView?.querySelector(".stats-grid");
      const dailyHeading = homeView?.querySelector("#daily-tambayan");
      if (homeStats && homeHeading && homeGrid) {
        homeStats.insertAdjacentElement("afterend", homeHeading);
        homeHeading.insertAdjacentElement("afterend", homeGrid);
        homeRoot.dataset.btHomeWorldOrder = "stats-worlds-daily";
      } else {
        homeRoot.dataset.btHomeWorldOrder = "anchor-missing";
        console.warn("Tambayan homepage order: required anchor missing", {
          stats: !!homeStats, worldsHeading: !!homeHeading,
          worldsGrid: !!homeGrid, dailyHeading: !!dailyHeading
        });
      }

      // Keep the two final destinations present even if a late-loading module
      // replaces the grid, moves these anchors, or removes either node.
      // The observer repairs only these static navigation cards; it does not
      // touch player progress, account data, game state, or other world content.
      const feedbackMarkup = '<a id="feedbackWallWorldCard" class="world-card" href="#feedbackWall"><span class="world-icon">📌</span><span class="world-kicker">COMMUNITY BOARD</span><h3>The Feedback Wall</h3><p>Pin suggestions, questions, bug reports, and feedback for our little universe.</p><b>Leave a note ↗</b></a>';
      const dreamscapeMarkup = '<a id="dreamscapeWorldCard" class="world-card dreamscape-card" href="#dreamscapeOverlay" data-open-dreamscape><span class="world-icon">☁️</span><span class="world-kicker">WORLD 11 · THE PLACES BETWEEN SLEEP</span><h3>The Dreamscape</h3><p>Wander through impossible places, solve gentle mysteries, and gather the memories hidden inside your dreams.</p><b>Enter the Dreamscape ↗</b></a>';
      const important = (node, property, value) => {
        if (node.style.getPropertyValue(property) !== value ||
            node.style.getPropertyPriority(property) !== "important") {
          node.style.setProperty(property, value, "important");
        }
      };
      const watched = new WeakSet();
      let repairQueued = false;
      let visibilityObserver;
      const watchVisibility = node => {
        if (!node || watched.has(node)) return;
        watched.add(node);
        visibilityObserver.observe(node, {
          attributes: true,
          attributeFilter: ["hidden", "style", "class"]
        });
      };
      const repairDestinations = () => {
        repairQueued = false;
        const liveView = document.querySelector("#view-home");
        const liveGrid = liveView?.querySelector(".world-grid") ||
          homeRoot.querySelector(".world-grid");
        if (!liveGrid) return;

        const specs = [
          ["feedbackWallWorldCard", feedbackMarkup],
          ["dreamscapeWorldCard", dreamscapeMarkup]
        ];
        const repaired = [];
        specs.forEach(([id, markup]) => {
          let card = document.getElementById(id);
          if (!card) {
            const template = document.createElement("template");
            template.innerHTML = markup;
            card = template.content.firstElementChild;
          }
          if (!card) return;
          if (card.parentElement !== liveGrid) liveGrid.appendChild(card);
          card.hidden = false;
          important(card, "display", "flex");
          important(card, "visibility", "visible");
          important(card, "opacity", "1");
          important(card, "content-visibility", "visible");
          watchVisibility(card);
          repaired.push(card);
        });
        liveGrid.hidden = false;
        important(liveGrid, "display", "grid");
        important(liveGrid, "content-visibility", "visible");
        watchVisibility(liveGrid);
        homeRoot.dataset.btWorldDestinations = repaired.length === 2 ? "verified-in-grid" : "repair-incomplete";
      };
      const scheduleRepair = () => {
        if (repairQueued) return;
        repairQueued = true;
        queueMicrotask(repairDestinations);
      };
      visibilityObserver = new MutationObserver(scheduleRepair);
      const structureObserver = new MutationObserver(scheduleRepair);
      // Watch only the structural containers that can move/replace the world grid.
      // Observing the entire Home subtree caused every chat, profile, game, and
      // counter update to schedule a destination-card repair, creating needless
      // main-thread work while the user was interacting with the app.
      structureObserver.observe(homeRoot, { childList: true });
      if (homeView) structureObserver.observe(homeView, { childList: true });
      structureObserver.observe(homeGrid, { childList: true });
      repairDestinations();
    }

  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
