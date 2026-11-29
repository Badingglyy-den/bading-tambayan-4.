/* THE ENCHANTED ATLAS · Phase 1 entrance and sanctuary preview */
(() => {
  "use strict";
  const overlay = document.getElementById("enchantedAtlasOverlay");
  if (!overlay || overlay.dataset.ready === "1") return;
  overlay.dataset.ready = "1";
  const KEY = "bt_enchanted_atlas_v1";
  const $ = id => overlay.querySelector("#" + id);
  const entrance = $("atlasEntrance");
  const hub = $("atlasHub");
  const continueBtn = $("atlasContinue");
  const notice = $("atlasNotice");
  let save = { version: 1, entered: false, lastScreen: "entrance", travelerTitle: "Atlas Traveler" };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const old = JSON.parse(raw);
      if (old && old.version === 1) save = { ...save, ...old };
    }
  } catch (_) {}
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (_) {}
  }
  function travelerName() {
    const profile = document.getElementById("profileHeroName");
    return (profile && profile.textContent.trim()) || "Wandering Traveler";
  }
  function showEntrance() {
    entrance.hidden = false;
    hub.hidden = true;
    save.lastScreen = "entrance";
    persist();
  }
  function enterSanctuary() {
    entrance.hidden = true;
    hub.hidden = false;
    save.entered = true;
    save.lastScreen = "sanctuary";
    save.travelerName = travelerName();
    persist();
    const name = $("atlasTravelerName");
    if (name) name.textContent = save.travelerName;
  }
  function openAtlas() {
    overlay.hidden = false;
    document.body.classList.add("atlas-open");
    document.documentElement.style.overflow = "hidden";
    if (save.entered && save.lastScreen === "sanctuary") enterSanctuary();
    else showEntrance();
  }
  function closeAtlas() {
    overlay.hidden = true;
    document.body.classList.remove("atlas-open");
    document.documentElement.style.overflow = "";
  }
  document.querySelectorAll("[data-open-enchanted-atlas]").forEach(button => {
    button.addEventListener("click", event => { event.preventDefault(); openAtlas(); });
  });
  $("atlasBegin").addEventListener("click", enterSanctuary);
  $("atlasContinue").addEventListener("click", enterSanctuary);
  $("atlasBackToEntrance").addEventListener("click", showEntrance);
  $("atlasClose").addEventListener("click", closeAtlas);
  overlay.addEventListener("click", event => {
    if (event.target === overlay) closeAtlas();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !overlay.hidden) closeAtlas();
  });
  if (save.entered) continueBtn.hidden = false;
  overlay.querySelectorAll("[data-atlas-realm]").forEach(button => {
    button.addEventListener("click", () => {
      const realm = button.dataset.atlasRealm;
      const messages = {
        fairywilds: "<strong>The Fairywilds · First realm to awaken.</strong> Its enchanted paths are waiting for the exploration engine. The portal is marked for our first playable realm.",
        moonveil: "<strong>The Moonveil Kingdom · Dormant.</strong> Ancient moon magic stirs behind this sealed gate. It will awaken as the Atlas expands.",
        abyssal: "<strong>The Abyssal Kingdom · Dormant.</strong> The ocean lights are visible, but the tide has not yet opened the way.",
        draconic: "<strong>The Draconic Dominion · Dormant.</strong> A distant roar echoes beyond the mountain portal.",
        celestial: "<strong>The Celestial Expanse · Dormant.</strong> The highest gate will open when the other realms have shared their stories."
      };
      notice.innerHTML = messages[realm] || "A new mystery is waiting beyond this portal.";
    });
  });
  window.EnchantedAtlas = { open: openAtlas, close: closeAtlas, getSave: () => ({ ...save }) };
})();
