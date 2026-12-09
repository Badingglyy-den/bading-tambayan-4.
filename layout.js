(() => {
  "use strict";

  const main = document.querySelector("main.shell");
  const header = document.querySelector(".topbar");

  if (!main || !header || document.querySelector(".app-nav")) return;

  const originalNodes = Array.from(main.children);

  const findIndex = id =>
    originalNodes.findIndex(node => node.id === id);

  
  const mapIndex = findIndex("verse-map");
  const gamesIndex = findIndex("games");
  const comfortIndex = findIndex("comfort");
  const labIndex = findIndex("lab");
  const mysteryIndex = findIndex("mystery");
  const diaryIndex = findIndex("diary");
  const hangoutIndex = findIndex("hangout");
  const rageIndex = findIndex("rageRoom");
  const cosmicIndex = findIndex("cosmicFrontier");
  const dopamineIndex = findIndex("dopamineDistrict");
  const nullIndex = findIndex("nullWorld");
  const feedbackIndex = findIndex("feedbackWall");

  if (
    mapIndex < 0 ||
    gamesIndex < 0 ||
    comfortIndex < 0 ||
    labIndex < 0 ||
    mysteryIndex < 0 ||
    diaryIndex < 0 ||
    hangoutIndex < 0 ||
    rageIndex < 0 ||
    cosmicIndex < 0 ||
    dopamineIndex < 0 ||
    nullIndex < 0
  ) {
    console.error("Tambayan layout: required sections were not found.");
    return;
  }


  let spaceIndex = -1;

  for (let i = hangoutIndex + 1; i < originalNodes.length; i++) {
    const node = originalNodes[i];

    if (
      node.classList.contains("section-heading") &&
      !node.id
    ) {
      spaceIndex = i;
      break;
    }
  }

  if (spaceIndex < 0) {
    console.error("Tambayan layout: My Space section was not found.");
    return;
  }

  const definitions = [
    {
      id: "home",
      label: "🏠 Home",
      start: 0,
      end: mapIndex,
      routes: ["home", "worlds"]
    },
    {
      id: "map",
      label: "🗺️ Map",
      start: mapIndex,
      end: gamesIndex,
      routes: ["verse-map", "map"]
    },

    {
      id: "arcade",
      label: "🎮 Arcade",
      start: gamesIndex,
      end: comfortIndex,
      routes: ["games", "arcade"]
    },
    {
      id: "comfort",
      label: "🫂 Comfort",
      start: comfortIndex,
      end: labIndex,
      routes: ["comfort"]
    },
    {
      id: "lab",
      label: "🧪 Lab",
      start: labIndex,
      end: mysteryIndex,
      routes: ["lab"]
    },
    {
      id: "mystery",
      label: "🔮 Mystery",
      start: mysteryIndex,
      end: diaryIndex,
      routes: ["mystery"]
    },
    {
      id: "diary",
      label: "📔 Diary",
      start: diaryIndex,
      end: hangoutIndex,
      routes: ["diary"]
    },
    {
      id: "community",
      label: "🌟 Tambayan Lounge",
      start: hangoutIndex,
      end: rageIndex,
      routes: ["hangout", "community"]
    },
    {
      id: "rage",
      label: "🔥 Rage Room",
      start: rageIndex,
      end: cosmicIndex,
      routes: ["rageRoom", "rage"]
    },
    {
      id: "cosmic",
      label: "🚀 Cosmic Frontier",
      start: cosmicIndex,
      end: dopamineIndex,
      routes: ["cosmicFrontier", "cosmic"]
    },
    {
      id: "dopamine",
      label: "🪩 Dopamine District",
      start: dopamineIndex,
      end: nullIndex,
      routes: ["dopamineDistrict", "dopamine"]
    },
    {
      id: "null",
      label: "◉ The Null",
      start: nullIndex,
      end: spaceIndex,
      routes: ["nullWorld", "null"]
    },
    {
      id: "space",
      label: "✨ My Space",
      start: spaceIndex,
      end: feedbackIndex >= 0 ? feedbackIndex : originalNodes.length,
      routes: ["space", "shop", "profile"]
    }
  ];

  if (feedbackIndex >= 0) {
    // Keep Feedback near the start of the mobile dock so it is easy to discover.
    definitions.splice(1, 0, {
      id: "feedback",
      label: "📌 Feedback",
      start: feedbackIndex,
      end: originalNodes.length,
      routes: ["feedbackWall", "feedback"]
    });
    // The feedback section is rendered in its own view, not in My Space.
    definitions.find(item => item.id === "space").end = feedbackIndex;
  }

  const style = document.createElement("style");

  style.textContent = `
    
.app-nav {
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 7px;
  width: 100%;
  padding: 12px 16px;
  background: rgba(16, 13, 32, .96);
  border-bottom: 1px solid var(--line, #ffffff18);
  backdrop-filter: blur(18px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, .16);
}

.app-nav button {
  flex: 0 1 auto;
  min-height: 42px;
  border: 1px solid transparent;
  border-radius: 13px;
  padding: 10px 14px;
  background: transparent;
  color: var(--muted, #b9aecb);
  font-size: 11px;
  font-weight: 800;
  cursor: pointer;
  white-space: nowrap;
  transition: background .2s ease, color .2s ease, border-color .2s ease;
  -webkit-tap-highlight-color: transparent;
}

.app-nav button:hover {
  background: rgba(167, 124, 232, .14);
  color: var(--text, #fff);
}

.app-nav button.active {
  background: rgba(167, 124, 232, .22);
  color: var(--accent, #c6a5ff);
  border-color: var(--accent, #c6a5ff);
  box-shadow: 0 0 14px rgba(167, 124, 232, .22);
}

.app-nav button:focus-visible {
  outline: 2px solid #e1c5ff;
  outline-offset: 3px;
}

.app-view {
  display: none;
  width: 100%;
  min-height: 65vh;
  animation: tambayanViewIn .22s ease;
}

.app-view.active {
  display: block;
}

@keyframes tambayanViewIn {
  from {
    opacity: 0;
    transform: translateY(7px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.app-view > .section-heading:first-child {
  margin-top: 12px;
}

.app-view > .footer {
  margin-top: 35px;
}

@media (max-width: 850px) {
  .app-nav {
    justify-content: flex-start;
  }
}

@media (max-width: 850px) {
  body {
    padding-bottom: calc(76px + env(safe-area-inset-bottom));
  }

  .app-nav {
    position: fixed !important;
    top: auto !important;
    bottom: 0 !important;
    left: 0 !important;
    right: 0 !important;
    justify-content: flex-start;
    flex-wrap: nowrap;
    gap: 7px;
    padding: 9px 10px calc(9px + env(safe-area-inset-bottom));
    overflow-x: auto;
    overflow-y: hidden;
    scrollbar-width: none;
    background: rgba(20, 14, 37, .97);
    border-top: 1px solid rgba(195, 150, 255, .25);
    border-bottom: 0;
    box-shadow: 0 -8px 28px rgba(0, 0, 0, .3);
  }

  .app-nav::-webkit-scrollbar {
    display: none;
  }

  .app-nav button {
    flex: 0 0 auto;
    min-height: 46px;
    padding: 11px 13px;
    font-size: 11px;
    border-radius: 13px;
  }

  .app-view {
    min-height: 70vh;
  }
}

@media (prefers-reduced-motion: reduce) {
  .app-view {
    animation: none;
  }

  .app-nav button {
    transition: none;
  }
}

/* Mobile paint budget: the Home view contains many illustrated cards and
   long-running world modules. Avoid compositing the entire multi-screen view
   and its decorative hover transitions on touch devices. */
@media (max-width: 850px) {
  .app-view { animation: none !important; transform: none !important; }
  #view-home .world-card,
  #view-home .world-card::before,
  #view-home .world-card::after {
    animation: none !important;
    transition: none !important;
  }
  #view-home .world-card:hover {
    transform: none !important;
    filter: none !important;
  }
}

  `;


  style.textContent += `
    .app-nav { position: relative; overflow: visible; }
    .app-nav .app-nav-primary { min-width: 92px; }
    .app-nav-more-toggle { border-color: rgba(198,165,255,.28); background: rgba(167,124,232,.12); color: var(--text,#fff); }
    .app-nav-more-toggle[aria-expanded="true"] { border-color: var(--accent,#c6a5ff); color: var(--accent,#c6a5ff); }
    .app-nav-more-panel[hidden] { display:none !important; }
    .app-nav-more-panel {
      position:absolute; z-index:120; top:calc(100% + 9px); right:12px;
      display:grid; grid-template-columns:repeat(2,minmax(150px,1fr)); gap:6px;
      width:min(430px,calc(100vw - 24px)); max-height:min(65vh,560px);
      overflow:auto; padding:10px; border:1px solid rgba(198,165,255,.25);
      border-radius:17px; background:rgba(24,17,41,.98);
      box-shadow:0 18px 48px rgba(0,0,0,.36); backdrop-filter:blur(18px);
    }
    .app-nav .app-nav-more-item {
      display:flex; align-items:center; justify-content:flex-start;
      width:100%; min-width:0; min-height:43px; padding:10px 12px;
      border:1px solid rgba(255,255,255,.07); border-radius:11px;
      background:rgba(255,255,255,.045); color:var(--text,#fff);
      text-align:left; white-space:normal;
    }
    .app-nav .app-nav-more-item.active { border-color:var(--accent,#c6a5ff); }
    @media(max-width:850px) {
      .app-nav { justify-content:space-between !important; flex-wrap:nowrap !important; gap:4px !important; overflow:visible !important; }
      .app-nav .app-nav-primary, .app-nav .app-nav-more-toggle {
        flex:1 1 0; min-width:0; min-height:46px; padding:8px 5px; font-size:10px; text-align:center;
        white-space:nowrap; line-height:1.15;
      }
      .app-nav .app-nav-primary[data-go="space"] {
        padding-inline:2px; font-size:9px; letter-spacing:-.25px;
      }
      .app-nav-more-panel { top:auto; bottom:calc(100% + 10px); right:8px; grid-template-columns:repeat(2,minmax(0,1fr)); width:min(390px,calc(100vw - 16px)); }
    }
    @media(max-width:370px) {
      .app-nav .app-nav-primary, .app-nav .app-nav-more-toggle { font-size:9px; }
      .app-nav .app-nav-primary[data-go="space"] { font-size:8px; letter-spacing:-.3px; }
      .app-nav-more-panel { grid-template-columns:1fr; }
    }
    .home-discovery-drawer { margin:18px 0 24px; border:1px solid var(--line,rgba(255,255,255,.14)); border-radius:17px; background:rgba(255,255,255,.025); overflow:hidden; }
    .home-discovery-drawer > summary { display:flex; align-items:center; gap:12px; min-height:68px; padding:13px 16px; cursor:pointer; list-style:none; -webkit-tap-highlight-color:transparent; }
    .home-discovery-drawer > summary::-webkit-details-marker { display:none; }
    .home-discovery-drawer-icon { display:grid; place-items:center; flex:0 0 38px; height:38px; border-radius:12px; background:rgba(167,124,232,.13); color:var(--accent,#c6a5ff); font-size:22px; }
    .home-discovery-drawer > summary > span:nth-child(2) { display:grid; gap:4px; min-width:0; flex:1; }
    .home-discovery-drawer summary strong { color:var(--text,#fff); font-size:13px; }
    .home-discovery-drawer summary small { color:var(--muted,#b9aecb); font-size:11px; line-height:1.45; }
    .home-discovery-drawer-chevron { color:var(--accent,#c6a5ff); font-size:20px; transition:transform .2s ease; }
    .home-discovery-drawer[open] .home-discovery-drawer-chevron { transform:rotate(180deg); }
    .home-discovery-drawer-content { padding:0 12px 12px; }
    .home-discovery-drawer-content > :first-child { margin-top:4px; }
    @media(max-width:600px) {
      .home-discovery-drawer { margin:14px 0 20px; }
      .home-discovery-drawer > summary { min-height:62px; padding:11px 12px; }
      .home-discovery-drawer summary small { font-size:10px; }
      .home-discovery-drawer-content { padding:0 8px 8px; }
    }
    @media(prefers-reduced-motion:reduce) { .home-discovery-drawer-chevron { transition:none; } }
  `;
  style.textContent += `
    .map-discoveries-drawer { margin:18px 0 24px; border:1px solid var(--line,rgba(255,255,255,.14)); border-radius:17px; background:rgba(255,255,255,.025); overflow:hidden; }
    .map-discoveries-drawer > summary { display:flex; align-items:center; gap:12px; min-height:68px; padding:13px 16px; cursor:pointer; list-style:none; -webkit-tap-highlight-color:transparent; }
    .map-discoveries-drawer > summary::-webkit-details-marker { display:none; }
    .map-discoveries-icon { display:grid; place-items:center; flex:0 0 38px; height:38px; border-radius:12px; background:rgba(167,124,232,.13); color:var(--accent,#c6a5ff); font-size:22px; }
    .map-discoveries-drawer > summary > span:nth-child(2) { display:grid; gap:4px; min-width:0; flex:1; }
    .map-discoveries-drawer summary strong { color:var(--text,#fff); font-size:13px; }
    .map-discoveries-drawer summary small { color:var(--muted,#b9aecb); font-size:11px; line-height:1.45; }
    .map-discoveries-chevron { color:var(--accent,#c6a5ff); font-size:20px; transition:transform .2s ease; }
    .map-discoveries-drawer[open] .map-discoveries-chevron { transform:rotate(180deg); }
    .map-discoveries-content { padding:0 12px 12px; }
    @media(max-width:600px) { .map-discoveries-drawer > summary { min-height:62px; padding:11px 12px; } .map-discoveries-drawer summary small { font-size:10px; } .map-discoveries-content { padding:0 8px 8px; } }
    @media(prefers-reduced-motion:reduce) { .map-discoveries-chevron { transition:none; } }
  `;

  document.head.appendChild(style);

  const views = {};
  const nav = document.createElement("nav");

  nav.className = "app-nav";
  nav.setAttribute("aria-label", "Main navigation");

  definitions.forEach(definition => {
    const view = document.createElement("section");

    view.className = "app-view";
    view.id = "view-" + definition.id;
    view.dataset.view = definition.id;

    views[definition.id] = view;
    main.appendChild(view);

    const button = document.createElement("button");

    button.type = "button";
    button.textContent = definition.label;
    button.dataset.go = definition.id;

    nav.appendChild(button);

    for (
      let i = definition.start;
      i < definition.end;
      i++
    ) {
      const node = originalNodes[i];

      if (node) view.appendChild(node);
    }
  });

  // Keep the Map destination lightweight on mobile: its source range also
  // contains three substantial discovery experiences. Preserve their existing
  // nodes/listeners/state, but place them behind one native disclosure so the
  // first Map paint does not have to render the entire Forgotten Attic at once.
  const mapView = views.map;
  if (mapView && !mapView.querySelector(".map-discoveries-drawer")) {
    const mapPanel = mapView.querySelector(".verse-map-panel");
    const discoverySections = ["secretEncounters", "hidden-rooms", "forgotten-attic"]
      .map(id => mapView.querySelector("#" + id))
      .filter(Boolean);
    if (mapPanel && discoverySections.length) {
      const drawer = document.createElement("details");
      drawer.className = "map-discoveries-drawer";
      drawer.innerHTML = `
        <summary>
          <span class="map-discoveries-icon" aria-hidden="true">✧</span>
          <span><strong>Beyond the Map</strong><small>Secret Encounters, hidden rooms, and the Forgotten Attic</small></span>
          <span class="map-discoveries-chevron" aria-hidden="true">⌄</span>
        </summary>
        <div class="map-discoveries-content"></div>
      `;
      mapPanel.insertAdjacentElement("afterend", drawer);
      const content = drawer.querySelector(".map-discoveries-content");
      discoverySections.forEach(section => content.appendChild(section));
    }
  }

  const homeView = views.home;

  // Explicitly anchor the homepage destination heading and grid in Home.
  // These two source nodes are critical navigation; if another initializer
  // moved either while the app shell was being assembled, restore their order
  // before the Home view is shown. Never clone cards or recreate their state.
  const homeWorldHeading = main.querySelector("#worlds");
  const homeWorldGrid = main.querySelector(".world-grid");
  if (homeView && homeWorldHeading && homeWorldGrid) {
    if (homeWorldHeading.parentElement !== homeView) homeView.appendChild(homeWorldHeading);
    if (homeWorldGrid.parentElement !== homeView) homeView.appendChild(homeWorldGrid);
    if (homeWorldHeading.nextElementSibling !== homeWorldGrid) {
      homeWorldHeading.after(homeWorldGrid);
    }

    // Recover cards left inside the old "more worlds" disclosure by an earlier
    // declutter script. Restoring only the grid wrapper is not enough: cards
    // moved outside it remain hidden when that legacy disclosure is closed.
    // Move the existing nodes back in document order so their listeners,
    // destinations, and saved state remain intact.
    // Only reparent cards that are actually outside the grid. Moving cards
    // that are already in place creates needless DOM mutations and can wake
    // page-wide observers during startup on mobile devices.
    const destinationCards = Array.from(main.querySelectorAll(".world-card"));
    destinationCards.forEach(card => {
      if (card.parentElement !== homeWorldGrid) homeWorldGrid.appendChild(card);
    });
    main.querySelectorAll(".home-worlds-more, .home-world-grid-extra").forEach(wrapper => {
      wrapper.remove();
    });

    homeWorldHeading.hidden = false;
    homeWorldGrid.hidden = false;
    homeWorldGrid.style.setProperty("display", "grid", "important");
    homeWorldGrid.style.setProperty("content-visibility", "visible", "important");
    homeWorldGrid.querySelectorAll(".world-card").forEach(card => {
      card.hidden = false;
      card.style.setProperty("display", "flex", "important");
      card.style.setProperty("content-visibility", "visible", "important");
    });
  }

  // Keep the homepage focused on the daily experience. Seasonal reference
  // panels remain available, but are grouped behind one calm disclosure.
  if (homeView && !homeView.querySelector(".home-discovery-drawer")) {
    const secondaryIds = ["seasonal-calendar", "observatory", "mystery-mailbox"];
    const secondarySections = secondaryIds.map(id => homeView.querySelector("#" + id)).filter(Boolean);
    if (secondarySections.length) {
      const drawer = document.createElement("details");
      drawer.className = "home-discovery-drawer";
      drawer.innerHTML = `
        <summary>
          <span class="home-discovery-drawer-icon" aria-hidden="true">✧</span>
          <span><strong>More to discover</strong><small>Seasonal changes, the Observatory, and letters from the universe</small></span>
          <span class="home-discovery-drawer-chevron" aria-hidden="true">⌄</span>
        </summary>
        <div class="home-discovery-drawer-content"></div>
      `;
      const hub = homeView.querySelector("#livingUniverseHub");
      const first = secondarySections[0];
      (hub || first).insertAdjacentElement(hub ? "afterend" : "beforebegin", drawer);
      const content = drawer.querySelector(".home-discovery-drawer-content");
      secondarySections.forEach(section => content.appendChild(section));
    }
  }

  // World 11 is a dedicated dream overlay, so keep it in More destinations.
  const dreamscapeButton = document.createElement("button");
  dreamscapeButton.type = "button";
  dreamscapeButton.textContent = "☁️ The Dreamscape";
  dreamscapeButton.dataset.openDreamscape = "";
  dreamscapeButton.setAttribute("aria-label", "Open World 11: The Dreamscape");
  dreamscapeButton.title = "The Dreamscape";
  nav.appendChild(dreamscapeButton);

  // Keep the primary navigation calm. Secondary destinations live in a single
  // accessible More menu instead of stretching the dock across the screen.
  const primaryNav = new Set(["home", "map", "arcade", "community", "space"]);
  const morePanel = document.createElement("div");
  morePanel.className = "app-nav-more-panel";
  morePanel.id = "appNavMorePanel";
  morePanel.hidden = true;
  morePanel.setAttribute("role", "group");
  morePanel.setAttribute("aria-label", "More destinations");

  const moreButton = document.createElement("button");
  moreButton.type = "button";
  moreButton.className = "app-nav-more-toggle";
  moreButton.textContent = "☰ More";
  moreButton.setAttribute("aria-controls", morePanel.id);
  moreButton.setAttribute("aria-expanded", "false");
  moreButton.setAttribute("aria-haspopup", "true");

  nav.querySelectorAll("button[data-go]").forEach(button => {
    const id = button.dataset.go;
    if (primaryNav.has(id)) {
      const labels = { home: "⌂ Home", map: "✧ Map", arcade: "🎮 Play", community: "♡ Lounge", space: "My Space" };
      button.textContent = labels[id] || button.textContent;
      button.classList.add("app-nav-primary");
      return;
    }
    button.classList.add("app-nav-more-item");
    button.setAttribute("role", "menuitem");
    morePanel.appendChild(button);
  });

  dreamscapeButton.classList.add("app-nav-more-item");
  dreamscapeButton.setAttribute("role", "menuitem");
  morePanel.appendChild(dreamscapeButton);
  nav.append(moreButton, morePanel);

  function setMoreOpen(open) {
    morePanel.hidden = !open;
    moreButton.setAttribute("aria-expanded", String(open));
    moreButton.classList.toggle("active", open);
  }
  moreButton.addEventListener("click", () => setMoreOpen(morePanel.hidden));
  document.addEventListener("click", event => {
    if (!nav.contains(event.target)) setMoreOpen(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !morePanel.hidden) {
      setMoreOpen(false);
      moreButton.focus();
    }
  });
  morePanel.addEventListener("click", event => {
    if (event.target.closest("button")) setMoreOpen(false);
  });

  header.insertAdjacentElement("afterend", nav);


  // Tambayan Lounge: keep its overview compact and reveal one destination at a time.
  const loungeView = views.community;
  const loungeLayout = loungeView?.querySelector(".hangout-layout");

  if (loungeView && loungeLayout && !loungeView.querySelector(".lounge-hub")) {
    const welcome = loungeLayout.querySelector(".lounge-welcome");

    // community.js mounts Public Tambayan beside .hangout-layout. Move it
    // into the Lounge before building the destination list, otherwise the
    // lookup scoped to loungeView misses it and silently drops its tile.
    const publicPanel = document.querySelector("#publicCommunity");
    if (publicPanel && publicPanel.parentElement !== loungeLayout) {
      loungeLayout.appendChild(publicPanel);
    }
    if (publicPanel) publicPanel.hidden = true;

    // Mount the legacy Community Garden panel as a first-class Lounge destination.
    // It is nested inside an old <details> archive in the source markup, so detach
    // the panel itself before removing the archive wrapper.
    let gardenPanel = document.getElementById("communityGardenArchive");
    if (gardenPanel) {
      gardenPanel.classList.add("lounge-community-garden");
      gardenPanel.remove();
      const archive = document.querySelector(".gg-legacy-archive");
      if (archive) archive.remove();
      loungeLayout.appendChild(gardenPanel);
      gardenPanel.hidden = true;
    }

    const gatheringPanel = loungeLayout.querySelector("#communityGarden");
    const destinations = [
      {
        id: "games",
        label: "Game Corner",
        icon: "🎡",
        description: "Group games and shared challenges",
        panel: loungeLayout.querySelector("#gameCornerSocial")?.closest(".lounge-section")
      },
      {
        id: "gathering",
        label: "The Gathering Grounds",
        icon: "🏮",
        description: "Build shared community projects together",
        panel: gatheringPanel
      },
      {
        id: "garden",
        label: "Community Garden",
        icon: "🌱",
        description: "Plant, tend, and keep little moments growing",
        panel: gardenPanel || loungeLayout.querySelector("#communityGardenArchive")
      },
      {
        id: "discover",
        label: "Discovery Corner",
        icon: "🔎",
        description: "Secret hunts and little discoveries",
        panel: loungeLayout.querySelector(".lounge-discovery-corner")
      },
      {
        id: "cast",
        label: "Lounge Cast",
        icon: "🎭",
        description: "Meet the residents, build friendships, uncover stories",
        panel: loungeView.querySelector("#loungeCastExperience")
      },
      {
        id: "spaces",
        label: "Community Spaces",
        icon: "💌",
        description: "Leave a little kindness",
        panel: loungeLayout.querySelector(".shared-spaces-intro")
      },
      {
        id: "public",
        label: "Public Tambayan",
        icon: "🌍",
        description: "Posts, comments, and members",
        panel: publicPanel
      },
    ].filter(item => item.panel);

    const hub = document.createElement("section");
    hub.className = "lounge-hub";
    hub.innerHTML = `
      <div class="lounge-hub-heading">
        <p class="eyebrow">YOUR LOUNGE, YOUR PACE</p>
        <h3>Where would you like to go?</h3>
        <p>Pick a corner. The rest can wait until you need it.</p>
      </div>
      <div class="lounge-hub-grid" role="group" aria-label="Tambayan Lounge destinations">
        ${destinations.map(item => `
          <button class="lounge-hub-tile" type="button" data-lounge-open="${item.id}" aria-controls="lounge-panel-${item.id}">
            <span class="lounge-hub-icon" aria-hidden="true">${item.icon}</span>
            <span class="lounge-hub-copy"><strong>${item.label}</strong><small>${item.description}</small></span>
            <span class="lounge-hub-arrow" aria-hidden="true">↗</span>
          </button>
        `).join("")}
      </div>
    `;

    const back = document.createElement("button");
    back.type = "button";
    back.className = "lounge-back-button";
    back.textContent = "← Back to Lounge";
    back.hidden = true;
    back.addEventListener("click", () => showLoungeHub(true));

    loungeLayout.insertBefore(hub, welcome?.nextSibling || loungeLayout.firstChild);
    loungeView.querySelector(".section-heading#hangout")?.appendChild(back);

    destinations.forEach(item => {
      item.panel.id = item.panel.id || "lounge-panel-" + item.id;
      item.panel.dataset.loungePanel = item.id;
      if (item.id === "garden") item.panel.classList.add("lounge-community-garden");
      item.panel.hidden = true;
    });

    // The chat module inserts this section into the Lounge layout before this file runs.
    const onlinePanel = loungeLayout.querySelector("#onlineTambayan");

    let chatroomPage = null;
    let roomConversationLayer = null;
    if (onlinePanel) {
      onlinePanel.dataset.loungePanel = "online";
      onlinePanel.hidden = true;

      // Online Tambayan lives in its own full-screen destination, not inside
      // the Lounge layout. Its existing room list, chat UI and data stay intact.
      chatroomPage = document.createElement("section");
      chatroomPage.id = "btChatroomPage";
      chatroomPage.hidden = true;
      chatroomPage.setAttribute("aria-label", "Online Tambayan conversation");
      chatroomPage.innerHTML = `
        <div class="bt-chatroom-page-header">
          <button type="button" class="bt-chatroom-back">← Back to Tambayan Lounge</button>
          <div><strong>Online Tambayan</strong><small>Your rooms, your conversations 💜</small></div>
        </div>
      `;
      main.appendChild(chatroomPage);
      chatroomPage.appendChild(onlinePanel);

      // A room opened from Room Inbox gets its own app-level layer, separate
      // from the Chatroom page's stacking context. This lets it sit above Inbox
      // exactly like the maximized private DM window.
      roomConversationLayer = document.createElement("section");
      roomConversationLayer.id = "btRoomConversationLayer";
      roomConversationLayer.hidden = true;
      roomConversationLayer.setAttribute("aria-label", "Chatroom conversation");
      // Keep the full-screen layer outside body/app wrappers that may use
      // transforms or containment. This makes fixed positioning viewport-wide
      // on Android Chrome and installed PWA windows.
      document.documentElement.appendChild(roomConversationLayer);

      chatroomPage.querySelector(".bt-chatroom-back").addEventListener("click", () => {
        history.pushState({ view: "community" }, "", "#community");
        activateFromHash();
      });
    }

    function closeRoomConversationLayer() {
      if (roomConversationLayer) roomConversationLayer.hidden = true;
      if (onlinePanel && chatroomPage && onlinePanel.parentElement === roomConversationLayer) {
        chatroomPage.appendChild(onlinePanel);
      }
      document.body.classList.remove("bt-room-conversation-open");
    }

    function openRoomConversationLayer(roomId = "", updateUrl = false) {
      if (!roomConversationLayer || !onlinePanel || !chatroomPage) return;
      if (onlinePanel.parentElement !== roomConversationLayer) {
        roomConversationLayer.appendChild(onlinePanel);
      }
      chatroomPage.hidden = true;
      roomConversationLayer.hidden = false;
      onlinePanel.hidden = false;
      document.body.classList.add("bt-room-conversation-open", "bt-chatroom-page-open");
      if (welcome) welcome.hidden = true;
      if (updateUrl) {
        const route = roomId ? "#chatroom/" + encodeURIComponent(String(roomId)) : "#chatroom";
        history.pushState({ view: "chatroom", roomId: String(roomId || "") }, "", route);
      }
      window.scrollTo({ top: 0, behavior: "instant" });
    }

    window.__btOpenRoomConversationLayer = openRoomConversationLayer;
    window.__btCloseRoomConversationLayer = closeRoomConversationLayer;

    // One authoritative exit path for conversations opened from Room Inbox.
    // Re-home the live room panel, hide both chatroom layers, then reveal Inbox.
    function returnToRoomInbox() {
      closeRoomConversationLayer();
      if (chatroomPage) chatroomPage.hidden = true;
      document.body.classList.remove("bt-chatroom-page-open", "bt-room-conversation-open");
      if (welcome) welcome.hidden = true;
      if (typeof window.__btShowRoomInboxScreen === "function") {
        window.__btShowRoomInboxScreen();
      }
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    window.__btReturnToRoomInbox = returnToRoomInbox;

    function openChatroomPage(roomId = "", updateUrl = false) {
      if (!chatroomPage) return;
      closeRoomConversationLayer();
      // Community navigation can move #onlineTambayan back into its embedded
      // mount. Re-home it every time this full-screen destination opens so the
      // conversation never opens into an empty overlay.
      if (onlinePanel && onlinePanel.parentElement !== chatroomPage) {
        chatroomPage.appendChild(onlinePanel);
      }
      chatroomPage.hidden = false;
      if (onlinePanel) onlinePanel.hidden = false;
      document.body.classList.add("bt-chatroom-page-open");
      if (welcome) welcome.hidden = true;
      if (updateUrl) {
        const route = roomId ? "#chatroom/" + encodeURIComponent(String(roomId)) : "#chatroom";
        history.pushState({ view: "chatroom", roomId: String(roomId || "") }, "", route);
      }
      window.scrollTo({ top: 0, behavior: "instant" });
    }

    function closeChatroomPage() {
      closeRoomConversationLayer();
      if (chatroomPage) chatroomPage.hidden = true;
      document.body.classList.remove("bt-chatroom-page-open");
    }

    window.__btOpenChatroomPage = (roomId, updateUrl = false) => openChatroomPage(roomId, updateUrl);
    window.__btCloseChatroomPage = closeChatroomPage;

    function showLoungeHub(updateUrl = false) {
      if (welcome) welcome.hidden = false;
      hub.hidden = false;
      back.hidden = true;
      destinations.forEach(item => { item.panel.hidden = true; });
      const currentGardenPanel = document.getElementById("communityGardenArchive");
      if (currentGardenPanel) currentGardenPanel.hidden = true;
      loungeView.dataset.loungeOpen = "hub";
      if (updateUrl) history.pushState({ view: "community", lounge: "hub" }, "", "#community");
    }

    window.__btShowLoungeHub = showLoungeHub;

    const loungeCastBack = loungeView.querySelector("#loungeCastBackBtn");
    if (loungeCastBack && !loungeCastBack.dataset.hubBackBound) {
      loungeCastBack.dataset.hubBackBound = "true";
      loungeCastBack.addEventListener("click", () => showLoungeHub(true));
    }

    function openLoungePanel(id, updateUrl = false) {
      if (id === "online") {
        // Legacy Lounge links now lead into Public Tambayan's Chatroom tab.
        // Online Tambayan remains an internal conversation host for Room Inbox,
        // not a separate Lounge destination.
        openLoungePanel("public", updateUrl);
        requestAnimationFrame(() => {
          loungeView.querySelector('#publicCommunity [data-community-view="chatroom"]')?.click();
        });
        return;
      }
      const item = destinations.find(destination => destination.id === id);
      if (!item && id === "garden") {
        const gardenPanel = document.getElementById("communityGardenArchive");
        if (!gardenPanel) return;
        if (gardenPanel.parentElement !== loungeLayout) loungeLayout.appendChild(gardenPanel);
        gardenPanel.dataset.loungePanel = "garden";
        gardenPanel.hidden = false;
        if (welcome) welcome.hidden = true;
        hub.hidden = true;
        destinations.forEach(destination => { destination.panel.hidden = true; });
        back.hidden = false;
        loungeView.dataset.loungeOpen = "garden";
        if (updateUrl) history.pushState({ view: "community", lounge: "garden" }, "", "#community/garden");
        return;
      }
      if (!item) return;
      if (welcome) welcome.hidden = true;
      hub.hidden = true;
      destinations.forEach(destination => {
        destination.panel.hidden = destination.id !== id;
      });
      back.hidden = false;
      loungeView.dataset.loungeOpen = id;
      if (updateUrl) history.pushState({ view: "community", lounge: id }, "", "#community/" + encodeURIComponent(id));
    }
    // Allow deep links such as a selected chatroom to reveal this panel
    // without simulating a tap on a hidden Lounge tile.
    window.__btOpenLoungePanel = openLoungePanel;

    // One delegated handler powers both the overview tiles and the Shared Spaces shortcuts.
    loungeView.addEventListener("click", event => {
      const button = event.target.closest("[data-lounge-open]");
      if (button && loungeView.contains(button)) openLoungePanel(button.dataset.loungeOpen, true);
    });

    showLoungeHub();
  }

  // Reconcile the Garden entrance if the hub was created before its panel was moved.
  const communityLounge = views.community;
  const communityLoungeLayout = communityLounge?.querySelector(".hangout-layout");
  const communityGardenPanel = document.getElementById("communityGardenArchive");
  if (communityLounge && communityLoungeLayout && communityGardenPanel) {
    communityGardenPanel.classList.add("lounge-community-garden");
    const oldGardenArchive = communityGardenPanel.closest(".gg-legacy-archive");
    if (oldGardenArchive) oldGardenArchive.remove();
    if (communityGardenPanel.parentElement !== communityLoungeLayout) {
      communityLoungeLayout.appendChild(communityGardenPanel);
    }
    communityGardenPanel.dataset.loungePanel = "garden";
    communityGardenPanel.hidden = true;
    const gardenGrid = communityLounge.querySelector(".lounge-hub-grid");
    if (gardenGrid && !gardenGrid.querySelector('[data-lounge-open="garden"]')) {
      const gardenTile = document.createElement("button");
      gardenTile.type = "button";
      gardenTile.className = "lounge-hub-tile";
      gardenTile.dataset.loungeOpen = "garden";
      gardenTile.setAttribute("aria-controls", "communityGardenArchive");
      gardenTile.innerHTML = `
        <span class="lounge-hub-icon" aria-hidden="true">🌱</span>
        <span class="lounge-hub-copy"><strong>Community Garden</strong><small>Plant, tend, and keep little moments growing</small></span>
        <span class="lounge-hub-arrow" aria-hidden="true">↗</span>
      `;
      gardenGrid.appendChild(gardenTile);
    }
  }

  const chatroomPageStyle = document.createElement("style");
  chatroomPageStyle.id = "bt-chatroom-page-styles";
  chatroomPageStyle.textContent = `
    #btChatroomPage[hidden] { display:none !important; }
    #btRoomConversationLayer[hidden] { display:none !important; }
    #btRoomConversationLayer {
      position:fixed; inset:0; z-index:2147483645; display:block;
      width:100vw; height:100vh; height:100dvh; overflow:hidden;
      box-sizing:border-box; padding:0; margin:0;
      background:#171126; overscroll-behavior:contain;
    }
    body.bt-room-conversation-open { overflow:hidden !important; }
    #btRoomConversationLayer #onlineTambayan {
      position:fixed !important; inset:0 !important; z-index:1 !important;
      width:100vw !important; height:100vh !important; height:100dvh !important;
      max-width:none !important; margin:0 !important;
    }
    #btChatroomPage {
      position:fixed; inset:0; z-index:10020; overflow:auto;
      box-sizing:border-box; padding:calc(14px + env(safe-area-inset-top)) clamp(12px,2.5vw,30px) calc(24px + env(safe-area-inset-bottom));
      background:var(--bg,#120d20); color:var(--text,#fff);
      overscroll-behavior:contain;
    }
    .bt-chatroom-page-header {
      display:flex; align-items:center; gap:14px; max-width:1180px;
      margin:0 auto 12px; padding:4px 0 14px;
      border-bottom:1px solid var(--line,rgba(255,255,255,.12));
    }
    .bt-chatroom-page-header>div { display:grid; gap:3px; }
    .bt-chatroom-page-header strong { font-size:16px; }
    .bt-chatroom-page-header small { color:var(--muted,#b9aecb); font-size:11px; }
    .bt-chatroom-back {
      flex:0 0 auto; min-height:40px; padding:9px 12px; border-radius:12px;
      border:1px solid var(--line,rgba(255,255,255,.18));
      background:var(--panel,#211735); color:var(--text,#fff);
      font:inherit; font-size:12px; font-weight:800; cursor:pointer;
    }
    #btChatroomPage #onlineTambayan { max-width:1180px; margin:0 auto; }
    #btChatroomPage #onlineTambayan>.section-heading { display:none; }
    body.bt-chatroom-page-open { overflow:hidden; }
    body.bt-chatroom-page-open .app-nav { display:none !important; }
    @media(max-width:600px) {
      #btChatroomPage { padding-left:10px; padding-right:10px; }
      .bt-chatroom-page-header { align-items:flex-start; }
      .bt-chatroom-page-header>div { padding-top:3px; }
      .bt-chatroom-back { font-size:11px; padding:8px 10px; }
    }
  `;
  document.head.appendChild(chatroomPageStyle);

  const loungeStyle = document.createElement("style");
  loungeStyle.id = "lounge-hub-navigation-styles";
  loungeStyle.textContent = `
    #view-community .lounge-hub { margin: 18px 0 32px; }
    #view-community .lounge-hub-heading { margin: 0 0 16px; }
    #view-community .lounge-hub-heading h3 { margin: 5px 0; font-size: clamp(21px,3vw,27px); }
    #view-community .lounge-hub-heading > p:last-child { margin: 5px 0; color: var(--muted); font-size: 13px; }
    #view-community .lounge-hub-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 11px; }
    #view-community .lounge-hub-tile { display: grid; grid-template-columns: 44px minmax(0,1fr) 18px; align-items: center; gap: 12px; min-width: 0; min-height: 82px; padding: 15px; border: 1px solid var(--line); border-radius: 16px; background: var(--panel); color: var(--text); text-align: left; cursor: pointer; }
    #view-community .lounge-hub-tile:hover { border-color: var(--accent); background: var(--panel2); }
    #view-community .lounge-hub-icon { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 13px; background: var(--panel2); font-size: 23px; }
    #view-community .lounge-hub-copy { display: grid; gap: 4px; min-width: 0; }
    #view-community .lounge-hub-copy strong { font-size: 13px; }
    #view-community .lounge-hub-copy small { color: var(--muted); font-size: 10px; line-height: 1.4; }
    #view-community .lounge-hub-arrow { color: var(--accent); font-size: 17px; }
    #view-community .lounge-back-button { display: inline-flex; align-items: center; min-height: 40px; margin: 14px 0 4px; padding: 9px 13px; border: 1px solid var(--line); border-radius: 11px; background: var(--panel); color: var(--text); font: inherit; font-size: 12px; font-weight: 800; cursor: pointer; }
    #view-community [data-lounge-panel][hidden], #view-community .lounge-hub[hidden], #view-community .lounge-back-button[hidden], #view-community .lounge-welcome[hidden] { display: none !important; }
    #view-community .lounge-section[data-lounge-panel] { margin-top: 18px; }
    /* Give Daily Poll and Mood Garden their own full-width space. */
    #view-community .lounge-community-garden .tool-grid {
      grid-template-columns: minmax(0,1fr);
      gap: 18px;
    }
    #view-community .lounge-community-garden .tool-card {
      min-height: 150px;
      padding: 24px;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
    }
    #view-community .lounge-community-garden .tool-card > span { font-size: 32px; }
    #view-community .lounge-community-garden .tool-card h3 { margin: 12px 0 7px; font-size: 18px; }
    #view-community .lounge-community-garden .tool-card p { max-width: 48ch; line-height: 1.65; }
    #view-community #publicCommunity[data-lounge-panel] { margin-top: 0; width:100%; }
    #view-community #onlineTambayan[data-lounge-panel] { margin-top:18px; }
    /* Public Tambayan opens as a clean, full-width destination rather than a card inside the Lounge. */
    #view-community[data-lounge-open="public"]{
      position:relative;left:50%;transform:translateX(-50%);
      width:100vw;max-width:100vw;min-height:calc(100dvh - 72px);
      box-sizing:border-box;padding:0 clamp(10px,2.2vw,28px);
      margin:0;background:var(--bg,transparent);
    }
    #view-community[data-lounge-open="public"] .section-heading#hangout{margin:0;padding:0}
    #view-community[data-lounge-open="public"] .section-heading#hangout>div,
    #view-community[data-lounge-open="public"] .section-heading#hangout>.section-note{display:none}
    #view-community[data-lounge-open="public"] .lounge-back-button{margin:10px 0 8px}
    #view-community[data-lounge-open="public"] #publicCommunity{
      display:block;width:100%;max-width:none;margin:0 auto;
      padding:0 0 28px;box-sizing:border-box;
    }
    #view-community[data-lounge-open="public"] #publicCommunity .community-columns{
      display:block;width:100%;margin:0;
    }
    #view-community[data-lounge-open="public"] #publicCommunity .community-columns>aside{display:none}
    /* Remove the stacked square-card layers around the feed. Keep separation between posts with a simple divider. */
    #view-community[data-lounge-open="public"] #publicCommunity .community-panel{
      background:transparent;border:0;border-radius:0;box-shadow:none;
      padding:clamp(10px,1.8vw,22px) 0;margin:0; 
    }
    #view-community[data-lounge-open="public"] #publicCommunity .community-panel:first-child{
      padding-top:10px;padding-bottom:14px;
      border-bottom:1px solid var(--line, #ffffff20);
    }
    #view-community[data-lounge-open="public"] #publicCommunity .community-post{
      background:transparent;border:0;border-bottom:1px solid var(--line, #ffffff20);
      border-radius:0;box-shadow:none;padding:18px 0;margin:0;
    }
    #view-community[data-lounge-open="public"] #publicCommunity .community-post:last-child{border-bottom:0}
    #view-community[data-lounge-open="public"] #publicCommunity .community-tabs{
      position:sticky;top:0;z-index:5;padding:8px 0;margin:0;
      background:var(--bg, #160f26);border-bottom:1px solid var(--line, #ffffff20);
    }
    #view-community[data-lounge-open="public"] #publicCommunity .community-top h2{
      font-size:clamp(26px,4vw,38px);margin-bottom:6px;
    }
    #view-community[data-lounge-open="public"] #publicCommunity #communityFeed{
      width:100%;max-width:none;
    }
    @media(max-width:700px){
      #view-community[data-lounge-open="public"]{padding:0 12px;min-height:calc(100dvh - 64px)}
      #view-community[data-lounge-open="public"] #publicCommunity .community-panel{padding-left:0;padding-right:0}
      #view-community[data-lounge-open="public"] #publicCommunity .community-post{padding:16px 0}
      #view-community[data-lounge-open="public"] #publicCommunity .community-tabs{overflow-x:auto;flex-wrap:nowrap;scrollbar-width:none}
      #view-community[data-lounge-open="public"] #publicCommunity .community-tabs::-webkit-scrollbar{display:none}
      #view-community[data-lounge-open="public"] #publicCommunity .community-tabs button{flex:0 0 auto;white-space:nowrap}
    }
    #view-community .section-heading#hangout { scroll-margin-top: 16px; }
    @media(max-width:560px) {
      #view-community .lounge-hub-grid { grid-template-columns: 1fr; gap: 9px; }
      #view-community .lounge-hub-tile { min-height: 72px; padding: 12px; }
    }
    @media(prefers-reduced-motion:reduce) { #view-community .lounge-hub-tile { transition: none; } }
  `;
  document.head.appendChild(loungeStyle);

  const routeMap = {};

  definitions.forEach(definition => {
    definition.routes.forEach(route => {
      routeMap[route] = definition.id;
    });
  });

  function activate(viewId, updateUrl = false) {
    if (!views[viewId]) viewId = "home";

    Object.entries(views).forEach(([id, view]) => {
      view.classList.toggle("active", id === viewId);
    });

    nav.querySelectorAll("button").forEach(button => {
      const active = button.dataset.go === viewId;

      button.classList.toggle("active", active);

      if (active) {
        button.setAttribute("aria-current", "page");
      } else {
        button.removeAttribute("aria-current");
      }
    });

    if (updateUrl) {
      const definition = definitions.find(
        item => item.id === viewId
      );

      history.pushState(
        { view: viewId },
        "",
        "#" + definition.routes[0]
      );
    }

    // Switching app views can reveal a large, previously hidden DOM tree.
    // Do not animate a long page scroll at the same time: on touch devices this
    // competes with the first layout/paint of the destination and can look frozen.
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }
  // Expose the main-view switcher for cross-section actions such as opening
  // a group chat directly from the floating Private Messages inbox.
  window.__btActivateAppView = viewId => activate(viewId, true);

  nav.addEventListener("click", event => {
    const button = event.target.closest("[data-go]");

    if (!button) return;

    activate(button.dataset.go, true);
  });

  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');

    if (!link) return;

    const route = link.getAttribute("href").slice(1);
    const viewId = routeMap[route];

    if (!viewId) return;

    event.preventDefault();
    activate(viewId, true);
  });

  function activateFromHash() {
    const rawRoute = location.hash.replace(/^#/, "");
    const parts = rawRoute.split("/");
    let route = parts[0];
    let viewId = routeMap[route];

    // Chatrooms are a standalone conversation destination, independent of the Lounge.
    if (route === "chatroom") {
      if (window.__btOpenChatroomPage) {
        window.__btOpenChatroomPage(parts[1] ? decodeURIComponent(parts[1]) : "", false);
      }
      return;
    }
    if (window.__btCloseChatroomPage) window.__btCloseChatroomPage();

    // Support readable deep links for Lounge destinations, e.g. #community/public.
    if (!viewId && route === "community") viewId = "community";
    if (viewId) {
      activate(viewId);
      if (viewId === "community") {
        if (parts[1] && window.__btOpenLoungePanel) {
          const loungeId = decodeURIComponent(parts[1]);
          if (loungeId === "hub") {
            window.__btShowLoungeHub?.(false);
          } else {
            window.__btOpenLoungePanel(loungeId, false);
          }
        } else {
          // A plain #community route always means the Lounge hub.
          // This is the destination of the full-screen chatroom Back button.
          window.__btShowLoungeHub?.(false);
        }
      }
      return;
    }

    if (!document.querySelector(".app-view.active")) activate("home");
  }

  // Restore reading position only inside secondary destinations. Home must
  // always start at the top: restoring an old Home scroll offset after the
  // view is activated can land users below the Worlds heading/cards.
  const currentRoute = location.hash.replace(/^#/, "").split("/")[0];
  const isHomeRoute = !currentRoute || currentRoute === "home" || currentRoute === "worlds";
  const scrollKey = "bt:last-scroll:" + location.pathname + location.hash;
  try { history.scrollRestoration = "manual"; } catch (_) {}
  window.addEventListener("pagehide", () => {
    try {
      if (isHomeRoute) {
        sessionStorage.removeItem(scrollKey);
      } else {
        sessionStorage.setItem(
          scrollKey,
          String(window.scrollY || window.pageYOffset || 0)
        );
      }
    } catch (_) {}
  });
  window.addEventListener("pageshow", () => {
    if (isHomeRoute) {
      try { sessionStorage.removeItem(scrollKey); } catch (_) {}
      requestAnimationFrame(() => requestAnimationFrame(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      }));
      return;
    }
    let saved = null;
    try { saved = sessionStorage.getItem(scrollKey); } catch (_) {}
    if (saved !== null && Number.isFinite(Number(saved))) {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        window.scrollTo({ top: Number(saved), left: 0, behavior: "instant" });
      }));
    }
  });

  window.addEventListener("popstate", activateFromHash);
  window.addEventListener("hashchange", activateFromHash);

  activateFromHash();

})();
      
