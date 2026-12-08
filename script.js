(() => {
"use strict";

const KEY = "tambayanverse_42_progress";
const LEGACY_KEYS = [
  "tambayanverse_41_progress",
  "tambayanverse_4_progress"
];

const $ = id => document.getElementById(id);

const defaultState = () => ({
  version: 42,
  profile: { name: "Sis", avatar: "💜", profileStyle: "twilight", featuredShowcase: [], mood: "", quote: "" },
  xp: 0,
  stars: 20,
  gamesPlayed: 0,
  entries: [],
  discoveries: [],
  badges: [],
  completedMissions: [],
  lastMissionDate: "",
  lastDailyMessage: "A little progress is still progress.",
  createdAt: new Date().toISOString(),
  achievements: [],
  visited: [],
  completed: [],
  journalEntries: [],
  letters: [],
  memories: [],
  mood: "",
  reducedMotion: false,
  theme: "violet",
  ownedItems: [],
  completedCollections: [],
  equippedItems: {},
  hangoutPosts: [],
  kindPosts: [],
  labWorkshop: { creatures: [] },
  npcWorkshop: { priorities: [], habits: [], notes: [], goals: [], organizer: [], quizScore: 0, completedChallenges: [] },
  lastHangoutQuestion: ""
});

let state;
try {
  state = loadState();
} catch (error) {
  window.__BT_PROGRESS_MODULE_BOOT_ERROR = String(error?.message || error || "Initial progress state could not be loaded").slice(0, 180);
  state = defaultState();
}
let toastTimer = null;
let memoryCards = [];
let memoryOpen = [];
let memoryMatches = 0;

function safeParse(s) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

// Storage access must never prevent the account progress bridge from registering.
// A blocked or unavailable storage read is reported but does not abort this module.
let progressStorageReadError = "";
function safeStorageGet(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    progressStorageReadError = String(error?.message || error || "Storage read unavailable").slice(0, 160);
    window.__BT_PROGRESS_MODULE_STORAGE_ERROR = progressStorageReadError;
    return null;
  }
}

function loadState() {
  let current = safeParse(safeStorageGet(KEY));

  if (current?.data) current = current.data;

  if (current && typeof current === "object") {
    return normalize(current);
  }

  for (const k of LEGACY_KEYS) {
    let old = safeParse(safeStorageGet(k));

    if (old?.data) old = old.data;

    if (old && typeof old === "object") {
      const migrated = normalize(old);
      try { localStorage.setItem(KEY, JSON.stringify(migrated)); } catch (error) {
        progressStorageReadError = String(error?.message || error || "Storage write unavailable").slice(0, 160);
        window.__BT_PROGRESS_MODULE_STORAGE_ERROR = progressStorageReadError;
      }
      return migrated;
    }
  }

  return defaultState();
}

function normalize(x) {
  const d = defaultState();

  return {
    ...d,
    ...x,
    version: 42,
    profile: { ...d.profile, ...(x.profile || {}) },
    entries: Array.isArray(x.entries) ? x.entries : [],
    discoveries: Array.isArray(x.discoveries) ? x.discoveries : [],
    badges: Array.isArray(x.badges) ? x.badges : [],
    completedMissions: Array.isArray(x.completedMissions) ? x.completedMissions : [],
    achievements: Array.isArray(x.achievements) ? x.achievements : [],
    visited: Array.isArray(x.visited) ? x.visited : [],
    completed: Array.isArray(x.completed) ? x.completed : [],
    ownedItems: Array.isArray(x.ownedItems) ? x.ownedItems : [],
    completedCollections: Array.isArray(x.completedCollections) ? x.completedCollections : [],
    equippedItems: x.equippedItems && typeof x.equippedItems === "object" && !Array.isArray(x.equippedItems) ? x.equippedItems : {},
    hangoutPosts: Array.isArray(x.hangoutPosts) ? x.hangoutPosts : [],
    kindPosts: Array.isArray(x.kindPosts) ? x.kindPosts : [],
    labWorkshop: x.labWorkshop && typeof x.labWorkshop === "object" && !Array.isArray(x.labWorkshop)
      ? { creatures: Array.isArray(x.labWorkshop.creatures) ? x.labWorkshop.creatures.slice(0, 24) : [] }
      : { creatures: [] },
    npcWorkshop: x.npcWorkshop && typeof x.npcWorkshop === "object" && !Array.isArray(x.npcWorkshop)
      ? {
          priorities: Array.isArray(x.npcWorkshop.priorities) ? x.npcWorkshop.priorities.slice(0, 3) : [],
          habits: Array.isArray(x.npcWorkshop.habits) ? x.npcWorkshop.habits.slice(0, 30) : [],
          notes: Array.isArray(x.npcWorkshop.notes) ? x.npcWorkshop.notes.slice(0, 50) : [],
          goals: Array.isArray(x.npcWorkshop.goals) ? x.npcWorkshop.goals.slice(0, 30) : [],
          organizer: Array.isArray(x.npcWorkshop.organizer) ? x.npcWorkshop.organizer.slice(0, 50) : [],
          quizScore: Math.max(0, Number(x.npcWorkshop.quizScore) || 0),
          completedChallenges: Array.isArray(x.npcWorkshop.completedChallenges) ? x.npcWorkshop.completedChallenges.slice(0, 100) : []
        }
      : { priorities: [], habits: [], notes: [], goals: [], organizer: [], quizScore: 0, completedChallenges: [] }
  };
}

let activeStorageKey = KEY;
let localSaveExists = Boolean(safeStorageGet(KEY));
const ACCOUNT_OWNER_KEY = "tambayanverse_42_account_owner";

function save() {
  state.version = 42;
  localStorage.setItem(activeStorageKey, JSON.stringify(state));
  localSaveExists = true;
  render();

  window.dispatchEvent(new CustomEvent("tambayan:progress-saved", {
    detail: { progress: JSON.parse(JSON.stringify(state)) }
  }));
}
function mergeProgress(local, cloud) {
  // Combine arrays without duplicating identical entries.
  if (Array.isArray(local) || Array.isArray(cloud)) {
    const combined = [
      ...(Array.isArray(local) ? local : []),
      ...(Array.isArray(cloud) ? cloud : [])
    ];
    const seen = new Set();

    return combined.filter(item => {
      const key = JSON.stringify(item);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  // Merge objects recursively.
  if (
    local && cloud &&
    typeof local === "object" &&
    typeof cloud === "object"
  ) {
    const merged = { ...local, ...cloud };
    const keys = new Set([
      ...Object.keys(local),
      ...Object.keys(cloud)
    ]);

    for (const key of keys) {
      if (!(key in local) || !(key in cloud)) continue;

      if (
        key === "profile" &&
        local[key] && cloud[key] &&
        typeof local[key] === "object" &&
        typeof cloud[key] === "object"
      ) {
        merged[key] = { ...local[key], ...cloud[key] };
      } else if (
        key === "gameSaves" &&
        local[key] && cloud[key] &&
        typeof local[key] === "object" &&
        typeof cloud[key] === "object"
      ) {
        // Resolve each world independently using its save timestamp. This
        // preserves newer offline work while allowing a newer device save to win.
        const localGames = local[key], cloudGames = cloud[key];
        merged[key] = { ...localGames };
        for (const [gameId, cloudEntry] of Object.entries(cloudGames)) {
          const localEntry = localGames[gameId];
          const localTime = Number(localEntry?._btSavedAt) || 0;
          const cloudTime = Number(cloudEntry?._btSavedAt) || 0;
          if (!localEntry || cloudTime >= localTime) merged[key][gameId] = cloudEntry;
        }
      } else {
        merged[key] = mergeProgress(local[key], cloud[key]);
      }
    }

    return merged;
  }

  // Keep the highest numeric progress.
  if (typeof local === "number" && typeof cloud === "number") {
    return Math.max(local, cloud);
  }

  // Preserve useful local values if cloud data is empty.
  if (local !== undefined && local !== null && local !== "") {
    return local;
  }

  return cloud !== undefined ? cloud : local;
        }

// Account-aware progress bridge used by multiplayer.js.
// Each authenticated account gets a separate localStorage save.
window.tambayanProgress = {
  useAccount(userId) {
    if (!userId || typeof userId !== "string") {
      throw new Error("A valid account ID is required to load progress.");
    }

    const accountKey = KEY + "_user_" + encodeURIComponent(userId);
    this.accountProgressReady = false;
    const accountSave = safeParse(safeStorageGet(accountKey));

    activeStorageKey = accountKey;

    if (accountSave && typeof accountSave === "object") {
      state = normalize(accountSave?.data || accountSave);
      localSaveExists = true;
    } else {
      // Never assign an old shared/device save to a newly seen account.
      // Existing accounts restore their own account-specific or cloud save.
      state = defaultState();
      localSaveExists = false;
    }

    const accountMilestoneRewards = grantLevelMilestoneRewards();
    if (accountMilestoneRewards.items.length || accountMilestoneRewards.badges.length) save();
    else render();
    return JSON.parse(JSON.stringify(state));
  },

  hasLocalSave() {
    return localSaveExists && Boolean(safeStorageGet(activeStorageKey));
  },

  // Namespaced world saves live inside this account's existing cloud progress row.
  accountProgressReady: false,
  getGameSave(namespace) {
    if (!this.accountProgressReady || !/^[a-z0-9-]{1,48}$/i.test(String(namespace || ""))) return null;
    const games = state.gameSaves && typeof state.gameSaves === "object" ? state.gameSaves : {};
    if (!Object.prototype.hasOwnProperty.call(games, namespace)) return null;
    const entry = games[namespace];
    const value = entry && typeof entry === "object" && "_btSavedAt" in entry && "data" in entry
      ? entry.data
      : entry;
    return value && typeof value === "object" ? JSON.parse(JSON.stringify(value)) : null;
  },
  setGameSave(namespace, value) {
    if (!this.accountProgressReady || !/^[a-z0-9-]{1,48}$/i.test(String(namespace || "")) ||
        !value || typeof value !== "object" || Array.isArray(value)) return false;
    if (!state.gameSaves || typeof state.gameSaves !== "object" || Array.isArray(state.gameSaves)) state.gameSaves = {};
    state.gameSaves[namespace] = {
      _btSavedAt: Date.now(),
      data: JSON.parse(JSON.stringify(value))
    };
    save();
    return true;
  },

  getState() {
    return JSON.parse(JSON.stringify(state));
  },
  getStars() {
    return Math.max(0, Number(state.stars) || 0);
  },
  spendStars(amount, reason = "My Space purchase") {
    const cost = Number(amount);
    if (!this.accountProgressReady || !Number.isSafeInteger(cost) || cost <= 0 || (Number(state.stars) || 0) < cost) return false;
    state.stars -= cost;
    save();
    render();
    toast(String(reason || "My Space purchase") + " · -" + cost + " ⭐");
    return true;
  },

  getDailyDispatch() {
    return JSON.parse(JSON.stringify(state.dailyDispatch || {}));
  },

  getLabWorkshop() {
    return JSON.parse(JSON.stringify(state.labWorkshop || { creatures: [] }));
  },

  getNPCWorkshop() {
    return JSON.parse(JSON.stringify(state.npcWorkshop || { priorities: [], habits: [], notes: [], goals: [], organizer: [], quizScore: 0, completedChallenges: [] }));
  },

  setNPCWorkshop(progress) {
    if (!progress || typeof progress !== "object" || Array.isArray(progress)) return this.getNPCWorkshop();
    const current = this.getNPCWorkshop();
    state.npcWorkshop = {
      priorities: Array.isArray(progress.priorities) ? progress.priorities.slice(0, 3) : current.priorities,
      habits: Array.isArray(progress.habits) ? progress.habits.slice(0, 30) : current.habits,
      notes: Array.isArray(progress.notes) ? progress.notes.slice(0, 50) : current.notes,
      goals: Array.isArray(progress.goals) ? progress.goals.slice(0, 30) : current.goals,
      organizer: Array.isArray(progress.organizer) ? progress.organizer.slice(0, 50) : current.organizer,
      quizScore: Number.isFinite(Number(progress.quizScore)) ? Math.max(0, Number(progress.quizScore)) : current.quizScore,
      completedChallenges: Array.isArray(progress.completedChallenges) ? progress.completedChallenges.slice(0, 100) : current.completedChallenges
    };
    save();
    return this.getNPCWorkshop();
  },

  setLabWorkshop(progress) {
    if (!progress || typeof progress !== "object" || Array.isArray(progress)) {
      return this.getLabWorkshop();
    }
    state.labWorkshop = {
      creatures: Array.isArray(progress.creatures) ? progress.creatures.slice(0, 24) : []
    };
    save();
    return this.getLabWorkshop();
  },

  setDailyDispatch(progress) {
    if (!progress || typeof progress !== "object" || Array.isArray(progress)) {
      return this.getDailyDispatch();
    }
    state.dailyDispatch = progress;
    save();
    return this.getDailyDispatch();
  },

  setProfile(profile) {
    if (!profile || typeof profile !== "object") return this.getState();
    state.profile = {
      ...state.profile,
      name: String(profile.display_name || state.profile.name || "Tambay").trim().slice(0, 24),
      avatar: String(profile.avatar || state.profile.avatar || "💜").slice(0, 8)
    };
    save();
    return this.getState();
  },

  applyCloudProgress(cloudProgress) {
    if (!cloudProgress || typeof cloudProgress !== "object" || Array.isArray(cloudProgress)) {
      return this.getState();
    }

    state = localSaveExists
      ? normalize(mergeProgress(state, cloudProgress))
      : normalize(cloudProgress);

    const cloudMilestoneRewards = grantLevelMilestoneRewards();
    if (cloudMilestoneRewards.items.length || cloudMilestoneRewards.badges.length) save();
    else {
      localStorage.setItem(activeStorageKey, JSON.stringify(state));
      localSaveExists = true;
      render();
    }
    return this.getState();
  }
};

function toast(msg) {
  const t = $("toast");
  if (!t) return;

  // Restart the same toast cleanly, even when rewards arrive close together.
  if (t._btToastTimer) {
    clearTimeout(t._btToastTimer);
    t._btToastTimer = null;
  }
  t.classList.remove("show");
  t.setAttribute("aria-hidden", "false");
  t.textContent = String(msg || "");

  // Reflow restarts the entrance transition when the same toast is reused.
  void t.offsetWidth;
  t.classList.add("show");

  t._btToastTimer = window.setTimeout(() => {
    t.classList.remove("show");
    t.setAttribute("aria-hidden", "true");
    t._btToastTimer = null;
  }, 3800);
  toastTimer = t._btToastTimer;
}

function awardXP(n, reason = "") {
  const previousXP = state.xp;
  state.xp += n;

  // Award 1 Star for every new 10-XP milestone reached.
  const bonus =
    Math.floor(state.xp / 10) -
    Math.floor(previousXP / 10);

  state.stars += bonus;
  const milestoneRewards = grantLevelMilestoneRewards();

  const before = Math.floor(previousXP / 100) + 1;
  const after = Math.floor(state.xp / 100) + 1;

  if (after > before) {
    const rewardNames = milestoneRewards.items.map(item => item.name);
    const rewardNote = rewardNames.length ? " · 🎁 " + rewardNames.join(", ") : "";
    const badgeNote = milestoneRewards.badges.length ? " · 🏅 Milestone badge earned" : "";
    toast(
      `LEVEL UP! You're now level ${after} ✨` +
      (bonus ? ` +${bonus} ⭐` : "") + rewardNote + badgeNote
    );
  } else {
    toast(
      `${reason || "Nice!"} +${n} XP` +
      (bonus ? ` and ${bonus} ⭐` : "")
    );
  }

  save();
}

// Public reward bridge for Lounge add-ons.
// Keeps all XP, Star milestones, saving, and rendering in this file.
window.tambayanAwardXP = function (amount, reason = "Lounge reward!") {
  const n = Number(amount);

  if (!Number.isFinite(n) || n <= 0 || !Number.isInteger(n)) {
    console.warn("Ignored invalid Tambayan XP reward:", amount);
    return false;
  }

  awardXP(n, String(reason || "Lounge reward!"));
  return true;
};

// Shared reward bridge for Lounge add-ons.
// XP uses the normal milestone system; direct Stars are added separately.
window.tambayanApplyLoungeReward = function (rewardType, amount, reason = "Lounge reward!") {
  const n = Number(amount);

  if (!Number.isFinite(n) || n <= 0 || !Number.isInteger(n)) {
    console.warn("Ignored invalid Tambayan Lounge reward:", rewardType, amount);
    return false;
  }

  if (rewardType === "xp") {
    awardXP(n, String(reason || "Lounge reward!"));
    return true;
  }

  if (rewardType === "star" || rewardType === "stars") {
    state.stars += n;
    toast((reason || "Lounge reward!") + " +" + n + " ⭐");
    save();
    return true;
  }

  console.warn("Unsupported Tambayan Lounge reward type:", rewardType);
  return false;
};

// Allowlisted collectibles earned from Lounge rewards.
// These are inventory items, not purchasable shop items.
const loungeCollectibles = {
  rare_collectible_01: {
    icon: "💎",
    name: "Rare Tambayan Gem"
  },
  epic_collectible_01: {
    icon: "🔮",
    name: "Epic Tambayan Relic"
  },
  legendary_collectible_01: {
    icon: "👑",
    name: "Legendary Tambayan Treasure"
  }
};

// Add a collectible to the player's inventory.
// Unknown keys are rejected, and duplicate items are not added.
window.tambayanAddLoungeCollectible = function (
  key,
  reason = "Lounge collectible!"
) {
  const item = loungeCollectibles[key];

  if (!item) {
    console.warn("Unknown Lounge collectible:", key);
    return false;
  }

  if (!Array.isArray(state.ownedItems)) {
    state.ownedItems = [];
  }

  if (state.ownedItems.includes(key)) {
    return true;
  }

  state.ownedItems.push(key);
  toast(reason + " " + item.icon + " " + item.name);
  save();

  return true;
};

function level() {
  return Math.floor(state.xp / 100) + 1;
}

function addBadge(id) {
  if (!state.badges.includes(id)) {
    state.badges.push(id);
    toast("New badge unlocked! 🏅");
  }
}

function visit(id) {
  if (!state.visited.includes(id)) {
    state.visited.push(id);
    state.discoveries.push(id);

    if (state.visited.length === 1) {
      addBadge("first_world");
    }

    awardXP(5, "World discovered!");
  } else {
    save();
  }
}

function render() {
  $("starCount").textContent = state.stars;
  $("shopStars").textContent = state.stars;
  const starsValue = $("starsValue"); if (starsValue) starsValue.textContent = state.stars;
  const profileName = state.profile.name || "Sis";
  const headerName = $("accountOpen")?.querySelector(".account-chip-name");
  if (headerName) {
    const authenticated = document.documentElement.dataset.btAuthState === "signed-in";
    headerName.textContent = authenticated ? profileName : "Log in";
  }
  const welcomeNameEl = $("welcomeName");
  if (welcomeNameEl) welcomeNameEl.textContent = profileName;
  const heroName = $("profileHeroName"); if (heroName) heroName.textContent = profileName;
  const heroCard = document.querySelector("#home .profile-hero");
  if (heroCard) heroCard.dataset.profileStyle = ["twilight","rose","ocean","meadow","royal","cyber","celestial","academia","kawaii","holographic","tropical","zen"].includes(state.profile.profileStyle) ? state.profile.profileStyle : "twilight";
  heroCard.dataset.cardTheme = (state.equippedItems || {}).cardTheme || "";
  const heroBio = $("profileHeroBio"); if (heroBio) heroBio.textContent = (state.profile.bio || "").trim() || "Your introduction will live here. Tell the tambayan a little about yourself.";
  const heroMood = $("profileHeroMood");
  if (heroMood) { const mood = (state.profile.mood || "").trim(); heroMood.textContent = mood; heroMood.hidden = !mood; }
  const heroQuote = $("profileHeroQuote");
  if (heroQuote) { const quote = (state.profile.quote || "").trim(); heroQuote.textContent = quote ? "“" + quote + "”" : ""; heroQuote.hidden = !quote; }
  const heroAvatar = $("profileHeroAvatar");
  if (heroAvatar) {
    heroAvatar.dataset.frame = (state.equippedItems || {}).frame || "";
    heroAvatar.dataset.aura = (state.equippedItems || {}).aura || "";
    heroAvatar.dataset.decoration = (state.equippedItems || {}).avatar || "";
    const avatarDecoration = shopItems.find(item => item.id === (state.equippedItems || {}).avatar && item.category === "Avatars");
    const decorationBadge = document.getElementById("profileHeroDecoration");
    if (decorationBadge) {
      decorationBadge.textContent = avatarDecoration?.icon || "";
      decorationBadge.dataset.decoration = avatarDecoration?.id || "";
      decorationBadge.hidden = !avatarDecoration;
    }
    const wearableAccessory = shopItems.find(item => item.id === (state.equippedItems || {}).accessory && item.category === "Avatar Accessories");
    const accessoryBadge = document.getElementById("profileHeroAccessory");
    if (accessoryBadge) { accessoryBadge.textContent = wearableAccessory?.icon || ""; accessoryBadge.dataset.accessory = wearableAccessory?.id || ""; accessoryBadge.hidden = !wearableAccessory; }
    renderAvatarDisplay(heroAvatar);
  }
  const heroEquipped = $("profileHeroEquipped");
  if (heroEquipped) {
    heroEquipped.replaceChildren();
    const titleItem = shopItems.find(x => x.id === (state.equippedItems || {}).title);
    if (titleItem) {
      const chip = document.createElement("span"); chip.className = "profile-hero-chip";
      chip.textContent = titleItem.icon; chip.title = titleItem.name; chip.setAttribute("aria-label", titleItem.name); heroEquipped.appendChild(chip);
    }
    const badgeInfo = {
      first_world:["🌍","First World"], forbidden:["🗝️","Forbidden Secret"], first_entry:["📖","First Entry"],
      first_favorite:["💜","First Favorite"], shopper:["🛍️","First Purchase"],
      level_2_moonlit:["🌙","Moonlit Trailblazer"], level_3_comet:["☄️","Comet Chaser"],
      level_5_stardust:["✨","Stardust Explorer"], level_7_aurora:["🌈","Aurora Voyager"],
      level_10_voidlight:["🌌","Voidlight Legend"],
      collector_celestial:["🌙","Celestial Collector"], collector_chaos:["🪩","Chaos Collector"], collector_soft:["🧸","Soft Hours Collector"],
      collector_starlit:["☄️","Starlit Collector"], collector_nightsky:["🦉","Night Sky Collector"], collector_cosmos:["🌌","Grand Cosmos Collector"]
    };
    const earnedBadges = (state.badges || []).map(id => {
      const info = badgeInfo[id] || ["🏅", id.replaceAll("_", " ")];
      return { id, icon: info[0], name: info[1] };
    });
    const ownedShopBadges = (state.ownedItems || [])
      .map(id => shopItems.find(item => item.id === id && item.category === "Badges"))
      .filter(Boolean)
      .map(item => ({ id: item.id, icon: item.icon, name: item.name }));
    [...earnedBadges, ...ownedShopBadges].forEach(item => {
      const chip = document.createElement("span"); chip.className = "profile-hero-chip";
      chip.textContent = item.icon; chip.title = item.name; chip.setAttribute("aria-label", item.name);
      chip.dataset.badgeId = item.id;
      heroEquipped.appendChild(chip);
    });
    if (!heroEquipped.childElementCount) {
      const hint = document.createElement("span"); hint.className = "profile-hero-chip profile-hero-chip-empty";
      hint.textContent = "Your titles and badges will appear here"; heroEquipped.appendChild(hint);
    }
  }
  renderProfileFeaturedShowcase();
  const equipped = state.equippedItems || {};
  const titleItem = shopItems.find(item => item.id === equipped.title);
  const profileTitle = $("equippedProfileTitle");
  if (profileTitle) { profileTitle.textContent = titleItem ? titleItem.icon : ""; profileTitle.title = titleItem ? titleItem.name : ""; profileTitle.setAttribute("aria-label", titleItem ? titleItem.name : ""); }
  const headerAvatar = $("headerAvatar");
  const preview = $("avatarPreview");
  [headerAvatar, preview].forEach(el => {
    if (!el) return;
    el.dataset.frame = equipped.frame || "";
    el.dataset.aura = equipped.aura || "";
    el.dataset.decoration = equipped.avatar || "";
    renderAvatarDisplay(el);
  });
  const badgeItem = shopItems.find(item => item.id === equipped.badge);
  const badgeLabel = $("equippedProfileBadge");
  if (badgeLabel) { badgeLabel.textContent = badgeItem ? badgeItem.icon : ""; badgeLabel.title = badgeItem ? badgeItem.name : ""; badgeLabel.setAttribute("aria-label", badgeItem ? badgeItem.name : ""); }
  const showcase = $("equippedShowcase");
  if (showcase) {
    const slots = ["title","avatar","frame","aura","badge"];
    showcase.innerHTML = slots.map(slot => {
      const item = shopItems.find(x => x.id === equipped[slot]);
      return item ? `<span class="equipped-chip" title="${escapeHTML(item.name)}" aria-label="${escapeHTML(item.name)}">${item.icon}</span>` : "";
    }).filter(Boolean).join("") || '<span class="empty-state">No treasures equipped yet.</span>';
  }
  renderEquipmentOptions();
  $("levelValue").textContent = level();

  $("titleValue").textContent =
    level() >= 10
      ? "Tambayan Legend"
      : level() >= 5
      ? "Certified Main Character"
      : "Certified Tambay";

  $("xpValue").textContent = state.xp + " XP";

$("xpBar").style.width = (state.xp % 100) + "%";
$("xpNext").textContent =
  (state.xp % 100) + " / 100 XP to next level";

  $("discoveryValue").textContent = state.discoveries.length;
  $("badgeValue").textContent = state.badges.length;

  renderDiary();
  renderHangout();
  renderShop();
  renderAchievements();

  document.body.dataset.theme = state.theme || "violet";

  document.querySelectorAll(".theme-choice").forEach(b => {
    b.classList.toggle("active", b.dataset.theme === state.theme);
  });
}

function renderDiary() {
  const q = $("diarySearch").value.toLowerCase();
  const list = $("diaryList");

  const entries = [...state.entries]
    .reverse()
    .filter(e =>
      (e.title + " " + e.body + " " + e.mood)
        .toLowerCase()
        .includes(q)
    );

  if (!entries.length) {
    list.innerHTML =
      '<p class="empty-state">No entries found. Your page is waiting for its next story.</p>';
    return;
  }

  list.innerHTML = entries.map(e => `
    <article class="diary-entry">
      <div class="entry-meta">
        ${escapeHTML(e.type || "journal")} ·
        ${new Date(e.date || Date.now()).toLocaleString()} ·
        ${escapeHTML(e.mood || "")}
      </div>

      <h4>${e.favorite ? "💜 " : ""}${escapeHTML(e.title)}</h4>

      <p>${escapeHTML(e.body)}</p>

      <div class="entry-actions">
        <button data-entry="fav" data-id="${e.id}">
          ${e.favorite ? "Unfavorite" : "Favorite"}
        </button>

        <button data-entry="edit" data-id="${e.id}">Edit</button>
        <button data-entry="delete" data-id="${e.id}">Delete</button>
      </div>
    </article>
  `).join("");
}

function escapeHTML(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

/* Safe during the transition away from the old Hangout layout. */
function renderHangout() {
  const feed = $("hangoutFeed");

  if (feed) {
    feed.innerHTML = state.hangoutPosts.length
      ? state.hangoutPosts.slice().reverse().map(p => `
        <div class="feed-item">
          <b>${escapeHTML(p.name)}</b> · ${escapeHTML(p.message)}
          <small>${new Date(p.date).toLocaleString()}</small>
        </div>
      `).join("")
      : '<p class="empty-state">Wala pang nag-post. Be the first, sis.</p>';
  }

  const kindnessFeed = $("kindFeed");

  if (kindnessFeed) {
    kindnessFeed.innerHTML = state.kindPosts
      .slice()
      .reverse()
      .map(p => `<div class="kind-item">💌 ${escapeHTML(p)}</div>`)
      .join("");
  }
}

const shopItems = [
  { id:"title_star", icon:"🌟", name:"Star Child Title", desc:"A tiny celestial flex beside your name.", cost:60, rarity:"Common", category:"Titles" },
  { id:"title_delulu", icon:"🤡", name:"Delulu Royalty Title", desc:"For the proudly unserious and beautifully delusional.", cost:60, rarity:"Common", category:"Titles" },
  { id:"title_soft", icon:"🧸", name:"Softie Supreme Title", desc:"Gentle heart, legendary presence.", cost:60, rarity:"Common", category:"Titles" },
  { id:"badge_frog", icon:"🐸", name:"Frog Bestie Badge", desc:"Official confidante of the pond.", cost:100, rarity:"Rare", category:"Badges" },
  { id:"badge_chaos", icon:"🪩", name:"Chaos Icon Badge", desc:"Proof that you are the plot twist.", cost:120, rarity:"Rare", category:"Badges" },
  { id:"badge_arcade", icon:"🕹️", name:"Arcade Ace Badge", desc:"For the players who keep coming back for one more round.", cost:150, rarity:"Rare", category:"Badges" },
  { id:"badge_garden", icon:"🌱", name:"Garden Guardian Badge", desc:"A little mark for nurturing your corner of the Tambayanverse.", cost:180, rarity:"Epic", category:"Badges" },
  { id:"badge_cosmic", icon:"🪐", name:"Cosmic Explorer Badge", desc:"For those who collect wonders across the worlds.", cost:240, rarity:"Epic", category:"Badges" },
  { id:"charm_lucky", icon:"🍀", name:"Lucky Little Charm", desc:"A pocket-sized reminder that luck finds you.", cost:90, rarity:"Rare", category:"Charms" },
  { id:"key_mystery", icon:"🗝️", name:"Mystery Library Key", desc:"A keepsake from the shelves that whisper.", cost:120, rarity:"Rare", category:"Charms" },
  { id:"avatar_aurora", icon:"🦋", name:"Aurora Butterfly", desc:"A dreamy profile collectible in shifting colors.", cost:130, rarity:"Rare", category:"Avatars" },
  { id:"avatar_moonhalo", icon:"🌙", name:"Moon Halo", desc:"A moonlit halo for your profile showcase.", cost:190, rarity:"Epic", category:"Avatars" },
  { id:"frame_classic", icon:"◯", name:"Classic Circle Frame", desc:"A clean, simple outline to give every profile a finished look.", cost:0, rarity:"Common", category:"Frames", free:true },
  { id:"frame_lavender", icon:"💜", name:"Lavender Glow Frame", desc:"A soft lavender ring with a gentle glow.", cost:0, rarity:"Common", category:"Frames", free:true },
  { id:"frame_pearl", icon:"🤍", name:"Soft Pearl Frame", desc:"A delicate pearl-white border with a little shine.", cost:0, rarity:"Common", category:"Frames", free:true },
  { id:"frame_cloud", icon:"☁️", name:"Cloud Nine Frame", desc:"A soft, floating frame for your profile.", cost:220, rarity:"Epic", category:"Frames" },
  { id:"aura_nebula", icon:"🌌", name:"Nebula Aura", desc:"A cosmic glow for your collection showcase.", cost:260, rarity:"Epic", category:"Auras" },
  { id:"avatar_crown", icon:"👑", name:"Golden Crown", desc:"A royal profile collectible fit for a legend.", cost:400, rarity:"Legendary", category:"Avatars" },
  { id:"wings_phoenix", icon:"🔥", name:"Phoenix Wings", desc:"A once-in-a-universe treasure. Rise iconic.", cost:480, rarity:"Legendary", category:"Auras" },
  { id:"frame_galaxy", icon:"💫", name:"Galaxy Frame", desc:"A whole little universe around your profile.", cost:500, rarity:"Legendary", category:"Frames" },
  { id:"title_moonlit", icon:"🌙", name:"Moonlit Dreamer Title", desc:"A quiet little title for the ones who collect midnight thoughts.", cost:95, rarity:"Common", category:"Titles", minLevel:2 },
  { id:"avatar_comet", icon:"☄️", name:"Comet Companion", desc:"A bright little visitor for your profile.", cost:155, rarity:"Rare", category:"Avatars", minLevel:3 },
  { id:"title_storykeeper", icon:"📚", name:"Storykeeper Title", desc:"For the ones who leave a little story in every world.", cost:175, rarity:"Rare", category:"Titles", minLevel:4 },
  { id:"badge_nightowl", icon:"🦉", name:"Night Owl Badge", desc:"A mark for curious minds that keep exploring.", cost:185, rarity:"Rare", category:"Badges", minLevel:4 },
  { id:"avatar_sunbeam", icon:"🌞", name:"Pocket Sunbeam", desc:"A warm burst of sunshine for your profile.", cost:245, rarity:"Epic", category:"Avatars", minLevel:5 },

  { id:"accessory_lavender_clips", icon:"💎", name:"Lavender Crystal Clips", desc:"A pair of lilac crystal clips with a soft shimmer.", cost:75, rarity:"Common", category:"Avatar Accessories" },
  { id:"accessory_pearl_pins", icon:"🤍", name:"Pearl Hair Pins", desc:"Tiny pearl pins for an elegant finishing touch.", cost:90, rarity:"Common", category:"Avatar Accessories" },
  { id:"accessory_floating_butterflies", icon:"🦋", name:"Floating Butterflies", desc:"Pastel butterflies that bring a little magic to your look.", cost:130, rarity:"Rare", category:"Avatar Accessories" },
  { id:"accessory_sakura_bloom", icon:"🌸", name:"Sakura Bloom", desc:"A delicate cherry-blossom ornament.", cost:145, rarity:"Rare", category:"Avatar Accessories" },
  { id:"accessory_moonlit_ornament", icon:"🌙", name:"Moonlit Ornament", desc:"A silver crescent accent touched by moonlight.", cost:175, rarity:"Epic", category:"Avatar Accessories" },
  { id:"accessory_starlight_sprinkles", icon:"✨", name:"Starlight Sprinkles", desc:"A constellation of tiny sparkling stars.", cost:190, rarity:"Epic", category:"Avatar Accessories" },
  { id:"accessory_crystal_tiara", icon:"👑", name:"Crystal Tiara", desc:"A rose-gold tiara with a crystal finish.", cost:240, rarity:"Epic", category:"Avatar Accessories" },
  { id:"accessory_fairy_ear_wings", icon:"🧚", name:"Fairy Ear Wings", desc:"Translucent fairy-wing accents for an enchanted look.", cost:280, rarity:"Epic", category:"Avatar Accessories" },
  { id:"accessory_celestial_crown", icon:"👑", name:"Celestial Crown", desc:"A jeweled crown made for a legendary profile.", cost:380, rarity:"Legendary", category:"Avatar Accessories" },
  { id:"accessory_ethereal_prism_halo", icon:"🔮", name:"Ethereal Prism Halo", desc:"A holographic crystal halo with an otherworldly glow.", cost:450, rarity:"Legendary", category:"Avatar Accessories" },
  { id:"frame_stardust", icon:"✨", name:"Stardust Frame", desc:"A sparkling frame earned by climbing the levels.", cost:285, rarity:"Epic", category:"Frames", minLevel:5 },
  { id:"badge_mastermind", icon:"🧠", name:"Mastermind Badge", desc:"For the patient puzzle-solvers of the Tambayanverse.", cost:295, rarity:"Epic", category:"Badges", minLevel:6 },
  { id:"aura_auroraring", icon:"🌈", name:"Aurora Ring", desc:"A soft aurora glow around your profile.", cost:430, rarity:"Legendary", category:"Auras", minLevel:7 },
  { id:"frame_roseglass", icon:"🌸", name:"Roseglass Frame", desc:"A rare rosy frame for a well-travelled profile.", cost:535, rarity:"Legendary", category:"Frames", minLevel:8 },
  { id:"aura_voidlight", icon:"🌌", name:"Voidlight Aura", desc:"A deep-space glow reserved for high-level collectors.", cost:720, rarity:"Legendary", category:"Auras", minLevel:10 },

  { id:"frame_royalcrest", icon:"👑", name:"Royal Crest Frame", desc:"A sculpted gold crest with jewel-like highlights and a regal double rim.", cost:95, rarity:"Epic", category:"Frames" },
  { id:"frame_moonlace", icon:"🌙", name:"Moonlace Frame", desc:"Silver filigree, tiny moon details, and a midnight shimmer.", cost:90, rarity:"Epic", category:"Frames" },
  { id:"frame_bloomcrown", icon:"🌺", name:"Bloom Crown Frame", desc:"Layered botanical petals and a polished rose-gold edge.", cost:85, rarity:"Epic", category:"Frames" },
  { id:"frame_prism", icon:"💎", name:"Prism Heirloom Frame", desc:"A faceted crystal rim with shifting jewel tones.", cost:110, rarity:"Legendary", category:"Frames" },
  { id:"frame_starlattice", icon:"✨", name:"Starlattice Frame", desc:"A constellation lattice traced in luminous champagne gold.", cost:120, rarity:"Legendary", category:"Frames" },
  { id:"frame_obsidian", icon:"🖤", name:"Obsidian Luxe Frame", desc:"A deep black enamel rim with a fine platinum edge.", cost:130, rarity:"Legendary", category:"Frames" },
  { id:"card_original", icon:"🌷", name:"Original Tambayan Theme", desc:"The classic free profile card look, included for everyone.", cost:0, rarity:"Common", category:"Card Themes", free:true },
  { id:"card_royal", icon:"♛", name:"Royal Heirloom", desc:"Velvet-black panels, ornate gold edging, and a refined crest finish.", cost:120, rarity:"Legendary", category:"Card Themes" },
  { id:"card_rose", icon:"🌹", name:"Rosé Palace", desc:"Blush satin, rose-gold filigree, and delicate floral detailing.", cost:95, rarity:"Epic", category:"Card Themes" },
  { id:"card_celestial", icon:"🌙", name:"Celestial Luxe", desc:"A midnight observatory with silver constellations and moonlit accents.", cost:110, rarity:"Legendary", category:"Card Themes" },
  { id:"card_holographic", icon:"🪩", name:"Holographic Dream", desc:"Iridescent glass, chrome glints, and a shifting spectrum finish.", cost:115, rarity:"Legendary", category:"Card Themes" },
  { id:"card_academia", icon:"📜", name:"The Academia", desc:"Burgundy leather, aged parchment, and antique brass details.", cost:90, rarity:"Epic", category:"Card Themes" },
  { id:"card_fairy", icon:"🦋", name:"Fairy Reverie", desc:"Lavender silk, translucent wings, and a soft enchanted glow.", cost:100, rarity:"Epic", category:"Card Themes" },
  { id:"card_emerald", icon:"💚", name:"Emerald Atelier", desc:"Deep emerald lacquer, botanical engraving, and polished gold.", cost:105, rarity:"Epic", category:"Card Themes" },
  { id:"card_sakura", icon:"🌸", name:"Sakura Porcelain", desc:"Ivory porcelain, hand-painted blossoms, and rose-pink details.", cost:85, rarity:"Epic", category:"Card Themes" },
  { id:"card_noir", icon:"🖤", name:"Noir Diamond", desc:"Glossy onyx surfaces, platinum lines, and restrained luxury.", cost:135, rarity:"Legendary", category:"Card Themes" },
  { id:"card_sunlit", icon:"☀️", name:"Golden Hour Atelier", desc:"Warm champagne gradients, sunlit textures, and fine embossed accents.", cost:100, rarity:"Epic", category:"Card Themes" }
];

const levelMilestoneRewards = [
  { level: 2, itemId: "title_moonlit", badgeId: "level_2_moonlit", badgeIcon: "🌙", badgeName: "Moonlit Trailblazer" },
  { level: 3, itemId: "avatar_comet", badgeId: "level_3_comet", badgeIcon: "☄️", badgeName: "Comet Chaser" },
  { level: 5, itemId: "frame_stardust", badgeId: "level_5_stardust", badgeIcon: "✨", badgeName: "Stardust Explorer" },
  { level: 7, itemId: "aura_auroraring", badgeId: "level_7_aurora", badgeIcon: "🌈", badgeName: "Aurora Voyager" },
  { level: 10, itemId: "aura_voidlight", badgeId: "level_10_voidlight", badgeIcon: "🌌", badgeName: "Voidlight Legend" }
];

// Milestones grant existing boutique collectibles. Badge IDs make the
// grants idempotent, including after account/cloud restoration.
function grantLevelMilestoneRewards() {
  const result = { items: [], badges: [] };
  const currentLevel = level();
  levelMilestoneRewards.forEach(reward => {
    if (currentLevel < reward.level) return;
    const item = shopItems.find(entry => entry.id === reward.itemId);
    if (item && !state.ownedItems.includes(item.id)) {
      state.ownedItems.push(item.id);
      result.items.push(item);
    }
    if (!state.badges.includes(reward.badgeId)) {
      state.badges.push(reward.badgeId);
      result.badges.push(reward);
    }
  });
  return result;
}

function renderLevelMilestoneRewards() {
  const root = $("levelMilestoneRewards");
  if (!root) return;
  const currentLevel = level();
  root.innerHTML = levelMilestoneRewards.map(reward => {
    const item = shopItems.find(entry => entry.id === reward.itemId);
    const earned = state.badges.includes(reward.badgeId);
    return `
      <article class="level-reward-card ${earned ? "is-earned" : ""}">
        <div class="level-reward-card-top"><span>${item?.icon || "🎁"}</span><small>LEVEL ${reward.level}</small></div>
        <strong>${escapeHTML(item?.name || "Milestone treasure")}</strong>
        <small>${escapeHTML(item?.category || "Collectible")} · ${reward.badgeIcon} ${escapeHTML(reward.badgeName)}</small>
        <em>${earned ? "✓ Added to your collection" : currentLevel >= reward.level ? "Ready to earn" : "🔒 Reach Level " + reward.level}</em>
      </article>
    `;
  }).join("");
}

const shopSets = [
  { id:"celestial", name:"Celestial Dreamer Set", icon:"🌙", items:["title_star","avatar_moonhalo","frame_galaxy"], reward:"A complete moon-to-stars collection.", rewardStars:100, badgeReward:"collector_celestial" },
  { id:"chaos", name:"Certified Chaos Set", icon:"🪩", items:["title_delulu","badge_frog","badge_chaos"], reward:"A collection for the wonderfully chaotic.", rewardStars:100, badgeReward:"collector_chaos" },
  { id:"soft", name:"Soft Hours Set", icon:"🧸", items:["title_soft","avatar_aurora","frame_cloud"], reward:"A little collection of gentle things.", rewardStars:100, badgeReward:"collector_soft" },
  { id:"starlit", name:"Starlit Path Set", icon:"☄️", items:["title_moonlit","avatar_comet","frame_stardust"], reward:"A trail of little lights for a growing explorer.", rewardStars:60, rewardXP:40, badgeReward:"collector_starlit" },
  { id:"night_sky", name:"Night Sky Society", icon:"🦉", items:["title_storykeeper","badge_nightowl","aura_auroraring"], reward:"A collection for the curious and the quietly brilliant.", rewardStars:80, rewardXP:60, badgeReward:"collector_nightsky" },
  { id:"grand_cosmos", name:"Grand Cosmos Set", icon:"🌌", items:["badge_mastermind","frame_roseglass","aura_voidlight"], reward:"A long-term collection for dedicated universe builders.", rewardStars:120, rewardXP:100, badgeReward:"collector_cosmos" }
];

let shopFilter = "All";

function claimShopItem(itemId) {
  const item = shopItems.find(entry => entry.id === itemId);
  if (!item || state.ownedItems.includes(item.id)) return false;
  if (state.stars < item.cost || level() < (item.minLevel || 1)) return false;

  state.stars -= item.cost;
  state.ownedItems.push(item.id);
  if (!item.free) addBadge("shopper");

  try {
    save();
    toast(item.free ? `${item.name} added to your free frames! ✨` : `${item.name} unlocked! ✨`);
  } catch (error) {
    console.error("Tambayan shop save failed:", error);
    try { render(); } catch (renderError) { console.error("Tambayan shop refresh failed:", renderError); }
    toast("The frame was selected, but your progress could not be saved. Please check storage and try again.");
  }
  return true;
}

function renderShop() {
  const visibleItems = shopItems.filter(i => shopFilter === "All" || i.rarity === shopFilter);
  const currentLevel = level();
  const xpIntoLevel = Math.max(0, Number(state.xp) || 0) % 100;
  const levelLabel = $("shopLevelLabel");
  const levelProgress = $("shopLevelProgress");
  const levelText = $("shopXpText");
  const nextUnlock = $("shopNextUnlock");
  if (levelLabel) levelLabel.textContent = "LEVEL " + currentLevel;
  if (levelProgress) levelProgress.style.width = xpIntoLevel + "%";
  if (levelText) levelText.textContent = xpIntoLevel + " / 100 XP to Level " + (currentLevel + 1);
  renderLevelMilestoneRewards();
  if (nextUnlock) {
    const upcoming = shopItems.filter(item => (item.minLevel || 1) > currentLevel).sort((a,b) => a.minLevel - b.minLevel)[0];
    nextUnlock.textContent = upcoming ? "Next boutique tier: Level " + upcoming.minLevel + " · " + upcoming.name : "All current boutique tiers unlocked";
  }
  $("shopGrid").innerHTML = visibleItems.map(i => {
    const owned = state.ownedItems.includes(i.id);
    const requiredLevel = i.minLevel || 1;
    const levelLocked = currentLevel < requiredLevel;
    return `
      <article class="shop-item shop-item-${i.rarity.toLowerCase()} ${levelLocked ? "shop-item-locked" : ""} ${owned ? "shop-item-owned" : ""}">
        <div class="shop-item-top"><span>${i.icon}</span><small class="shop-rarity">${i.free ? "FREE" : i.rarity}</small></div>
        ${i.category === "Frames" ? `<div class="shop-frame-preview" data-frame="${i.id}" aria-label="${i.name} preview"><span>💜</span></div>` : i.category === "Card Themes" ? `<div class="shop-card-theme-preview" data-card-theme="${i.id}" aria-label="${i.name} preview"><span>${i.icon}</span><b>${i.name}</b><small>YOUR TAMBAYAN IDENTITY</small></div>` : i.category === "Avatar Accessories" ? `<div class="shop-avatar-accessory-preview" data-accessory="${i.id}" aria-label="${i.name} preview"><span data-accessory="${i.id}">${i.icon}</span><small>PROFILE ACCESSORY PREVIEW</small></div>` : ""}
        <h4>${i.name}</h4>
        <p>${i.desc}</p>
        <div class="shop-item-meta"><small class="shop-category">${i.category}</small><small class="shop-level-requirement">${i.free ? "✦ Free for everyone" : levelLocked ? "🔒 Unlocks at Level " + requiredLevel : requiredLevel > 1 ? "✦ Level " + requiredLevel + " treasure" : "✦ Available from Level 1"}</small></div>
        <button type="button" class="small-btn" data-buy="${i.id}" ${owned || state.stars < i.cost || levelLocked ? "disabled" : ""}>
          ${owned ? "✓ Collected" : i.free ? "＋ Claim free frame" : levelLocked ? "🔒 Reach Level " + requiredLevel : state.stars < i.cost ? "⭐ Need " + (i.cost - state.stars) + " more" : `⭐ ${i.cost} · Unlock`}
        </button>
      </article>
    `;
  }).join("");

  $("shopGrid").querySelectorAll("[data-buy]").forEach(button => {
    button.addEventListener("click", event => {
      event.preventDefault();
      claimShopItem(button.dataset.buy);
    });
  });

  document.querySelectorAll("[data-shop-filter]").forEach(button => {
    button.classList.toggle("active", button.dataset.shopFilter === shopFilter);
  });

  const ownedCount = state.ownedItems.filter(id => shopItems.some(item => item.id === id)).length;
  const totalCount = shopItems.length;
  const statsRoot = $("collectionStats");
  if (statsRoot) statsRoot.innerHTML = `<div class="collection-progress-head"><strong>${ownedCount} / ${totalCount} treasures</strong><b>${Math.round(ownedCount / totalCount * 100)}% complete</b></div><div class="collection-progress-track"><i style="width:${ownedCount / totalCount * 100}%"></i></div><small>${totalCount - ownedCount} still waiting to be discovered</small>`;

  $("collectionList").innerHTML = state.ownedItems.length
    ? state.ownedItems.map(id => {
        const shopItem = shopItems.find(x => x.id === id);
        const loungeItem = Object.prototype.hasOwnProperty.call(loungeCollectibles, id) ? loungeCollectibles[id] : null;
        const item = shopItem || loungeItem;
        return item ? `<span class="collection-pill">${item.icon} ${item.name}</span>` : "";
      }).join("")
    : '<span class="empty-state">Your collection starts here. Pick a treasure!</span>';

  const badgeRoot = $("badgeShowcase");
  if (badgeRoot) {
    const badgeInfo = {
      first_world:["🌍","First World"], forbidden:["🗝️","Forbidden Secret"], first_entry:["📖","First Entry"],
      first_favorite:["💜","First Favorite"], shopper:["🛍️","First Purchase"],
      collector_celestial:["🌙","Celestial Collector"], collector_chaos:["🪩","Chaos Collector"], collector_soft:["🧸","Soft Hours Collector"],
      collector_starlit:["☄️","Starlit Collector"], collector_nightsky:["🦉","Night Sky Collector"], collector_cosmos:["🌌","Grand Cosmos Collector"]
    };
    const earned = state.badges.map(id => ({id,info:badgeInfo[id] || ["🏅",id.replaceAll("_"," ")]}));
    badgeRoot.innerHTML = earned.length ? earned.map(({info}) => `<article class="earned-badge"><span>${info[0]}</span><b>${escapeHTML(info[1])}</b><small>UNLOCKED</small></article>`).join("") : '<p class="empty-state">Your earned badges will appear here as you explore.</p>';
  }

  const setsRoot = $("collectionSets");
  if (setsRoot) {
    setsRoot.innerHTML = shopSets.map(set => {
      const count = set.items.filter(id => state.ownedItems.includes(id)).length;
      const complete = count === set.items.length;
      const names = set.items.map(id => {
        const item = shopItems.find(x => x.id === id);
        return item ? `${state.ownedItems.includes(id) ? "✓" : "○"} ${item.name}` : "";
      }).join(" · ");
      return `
        <article class="shop-set ${complete ? "is-complete" : ""}">
          <div class="shop-set-head"><span>${set.icon}</span><strong>${set.name}</strong><b>${count}/${set.items.length}</b></div>
          <p>${set.reward}</p><small>${names}</small>
          <div class="shop-set-track"><i style="width:${count / set.items.length * 100}%"></i></div>
          <div class="shop-set-reward-preview"><span>Completion reward</span><strong>⭐ ${set.rewardStars}${set.rewardXP ? " · ✨ " + set.rewardXP + " XP" : ""} · 🏅 Collector badge</strong></div>
          <em>${complete ? (state.completedCollections.includes(set.id) ? "✦ REWARD CLAIMED" : "✦ SET COMPLETE · REWARD READY") : "Collect all three to complete this set"}</em>${complete && !state.completedCollections.includes(set.id) ? `<button class="small-btn collection-claim" type="button" data-claim-set="${set.id}">Claim collection rewards</button>` : ""}
        </article>
      `;
    }).join("");
  }
}

function renderAvatarDisplay(element, avatarOverride, photoOverride) {
  if (!element) return;
  const photo = photoOverride !== undefined ? photoOverride : (state.profile?.photo || "");
  if (photo && /^data:image\/(jpeg|png|webp);base64,/.test(photo)) {
    const img = document.createElement("img");
    img.src = photo;
    img.alt = "Profile photo";
    img.className = "profile-photo-image";
    element.replaceChildren(img);
  } else {
    element.textContent = avatarOverride || state.profile?.avatar || "💜";
  }
}


function getProfileShowcaseOptions() {
  const options = [];
  const achievementNames = {
    first:"First steps", arcade:"Arcade rookie", comfort:"Comfort seeker", lab:"Lab rat",
    library:"Mystery hunter", confession:"Open book", community:"Community spirit",
    five:"Five entries", ten:"Ten games", explorer:"World explorer"
  };
  const badgeNames = {
    first_world:["🌍","First World"], forbidden:["🗝️","Forbidden Secret"], first_entry:["📖","First Entry"],
    first_favorite:["💜","First Favorite"], shopper:["🛍️","First Purchase"],
    collector_celestial:["🌙","Celestial Collector"], collector_chaos:["🪩","Chaos Collector"],
    collector_soft:["🧸","Soft Hours Collector"], collector_starlit:["☄️","Starlit Collector"],
    collector_nightsky:["🦉","Night Sky Collector"], collector_cosmos:["🌌","Grand Cosmos Collector"]
  };
  (state.ownedItems || []).forEach(id => {
    const item = shopItems.find(entry => entry.id === id);
    if (item) options.push({ id:"item:"+id, icon:item.icon, name:item.name, detail:item.rarity+" collectible" });
  });
  (state.badges || []).forEach(id => {
    const info = badgeNames[id] || ["🏅", String(id).replaceAll("_"," ")];
    options.push({ id:"badge:"+id, icon:info[0], name:info[1], detail:"Earned badge" });
  });
  (state.achievements || []).forEach(id => {
    if (achievementNames[id]) options.push({ id:"achievement:"+id, icon:"🏆", name:achievementNames[id], detail:"Unlocked achievement" });
  });
  return options;
}

function renderProfileFeaturedControls() {
  const root = $("profileFeaturedControls");
  if (!root) return;
  const options = getProfileShowcaseOptions();
  const selected = Array.isArray(state.profile?.featuredShowcase) ? state.profile.featuredShowcase.slice(0,3) : [];
  root.innerHTML = [0,1,2].map(slot => {
    const value = selected[slot] || "";
    return '<label class="profile-featured-slot"><span>Featured spot '+(slot+1)+'</span><select data-featured-slot="'+slot+'"><option value="">Nothing pinned</option>'+
      options.map(item => '<option value="'+escapeHTML(item.id)+'" '+(value===item.id?'selected':'')+'>'+escapeHTML(item.icon+' '+item.name+' · '+item.detail)+'</option>').join('')+
      '</select></label>';
  }).join('');
}

function renderProfileFeaturedShowcase() {
  const root = $("profileFeaturedShowcase");
  if (!root) return;
  const options = getProfileShowcaseOptions();
  const pinned = Array.isArray(state.profile?.featuredShowcase) ? state.profile.featuredShowcase.slice(0,3) : [];
  const items = pinned.map(id => options.find(item => item.id === id)).filter(Boolean);
  root.replaceChildren();
  if (!items.length) {
    const empty = document.createElement("span");
    empty.className = "profile-featured-empty";
    empty.textContent = "Your favorite treasures will appear here.";
    root.appendChild(empty);
    return;
  }
  items.forEach(item => {
    const card = document.createElement("div");
    card.className = "profile-featured-card";
    const icon = document.createElement("span"); icon.className = "profile-featured-icon"; icon.textContent = item.icon;
    const name = document.createElement("strong"); name.textContent = item.name;
    const detail = document.createElement("small"); detail.textContent = item.detail;
    card.append(icon,name,detail); root.appendChild(card);
  });
}

let profileStudioDraft = null;
const identityStylesForStudio={twilight:"Twilight velvet",rose:"Rose garden",ocean:"Moonlit ocean",meadow:"Dreamy meadow",royal:"Royal prestige",cyber:"Cyber neon",celestial:"Celestial dream",academia:"Dark academia",kawaii:"Kawaii pop",holographic:"Y2K holographic",tropical:"Tropical escape",zen:"Zen minimalist"};
function getProfileStudioDraft() {
  const equipped = state.equippedItems || {};
  return {frame:equipped.frame||"",cardTheme:equipped.cardTheme||"card_original",accessory:equipped.accessory||"",identityStyle:["twilight","rose","ocean","meadow","royal","cyber","celestial","academia","kawaii","holographic","tropical","zen"].includes(state.profile.profileStyle)?state.profile.profileStyle:"twilight",avatar:equipped.avatar||"",aura:equipped.aura||"",badge:equipped.badge||""};
}
function renderProfileStudioOptions() {
  const identityStyles=[["twilight","Twilight velvet"],["rose","Rose garden"],["ocean","Moonlit ocean"],["meadow","Dreamy meadow"],["royal","Royal prestige"],["cyber","Cyber neon"],["celestial","Celestial dream"],["academia","Dark academia"],["kawaii","Kawaii pop"],["holographic","Y2K holographic"],["tropical","Tropical escape"],["zen","Zen minimalist"]];
  [["studioFrameSelect","Frames","frame"],["studioDecorationSelect","Avatars","avatar"],["studioAccessorySelect","Avatar Accessories","accessory"],["studioAuraSelect","Auras","aura"],["studioBadgeSelect","Badges","badge"]].forEach(([id,category,key]) => {
    const select=$(id); if(!select)return;
    const items=shopItems.filter(item=>item.category===category);
    select.innerHTML='<option value="">'+(key==="frame"?"No frame":"None")+'</option>'+items.map(item=>'<option value="'+escapeHTML(item.id)+'">'+escapeHTML(item.icon+" "+item.name+(item.free?" · FREE":state.ownedItems.includes(item.id)?" · Owned":" · Preview only"))+'</option>').join("");
    select.value=profileStudioDraft?.[key]||"";
  });
  const themeSelect=$("studioThemeSelect");
  if(themeSelect){
    const identityOptions=identityStyles.map(([id,name])=>'<option value="style:'+id+'">'+escapeHTML(name)+'</option>').join("");
    const cardItems=shopItems.filter(item=>item.category==="Card Themes");
    const cardOptions=cardItems.map(item=>'<option value="'+escapeHTML(item.id)+'">'+escapeHTML(item.icon+" "+item.name+(item.free?" · FREE":state.ownedItems.includes(item.id)?" · Owned":" · Preview only"))+'</option>').join("");
    themeSelect.innerHTML='<option value="">Choose a card look</option><optgroup label="Identity Appearance">'+identityOptions+'</optgroup><optgroup label="Card Themes">'+cardOptions+'</optgroup>';
    const selectedTheme=profileStudioDraft?.cardTheme;
    themeSelect.value=selectedTheme||("style:"+(profileStudioDraft?.identityStyle||"twilight"));
  }
  renderProfileStudioPreview();
  renderProfileStudioCatalogs();
}
function renderProfileStudioPreview() {
  const root=$("profileStudioPreview");if(!root)return;
  const draft=profileStudioDraft||getProfileStudioDraft();
  const itemFor=id=>shopItems.find(item=>item.id===id);
  const frame=itemFor(draft.frame),theme=itemFor(draft.cardTheme),decoration=itemFor(draft.avatar),accessory=itemFor(draft.accessory),aura=itemFor(draft.aura),badge=itemFor(draft.badge);
  root.dataset.cardTheme=draft.cardTheme||"";
  root.dataset.profileStyle=profileStudioDraft?.identityStyle||$("profileStyle")?.value||state.profile.profileStyle||"twilight";
  const avatar=$("profileStudioAvatar");avatar.dataset.frame=draft.frame||"";avatar.dataset.aura=draft.aura||"";
  renderAvatarDisplay(avatar,profileDraftAvatar||state.profile.avatar||"💜",profileDraftPhoto!==null?profileDraftPhoto:(state.profile.photo||""));
  const decorationEl=$("profileStudioAccessory");decorationEl.textContent=decoration?.icon||"";decorationEl.hidden=!decoration;const wearableEl=$("profileStudioWearableAccessory");if(wearableEl){wearableEl.textContent=accessory?.icon||"";wearableEl.dataset.accessory=accessory?.id||"";wearableEl.hidden=!accessory;}
  $("profileStudioName").textContent=($("profileName")?.value||state.profile.name||"Sis").trim()||"Sis";
  $("profileStudioTitle").textContent=itemFor((state.equippedItems||{}).title)?.name||"";
  $("profileStudioBio").textContent=($("profileBio")?.value||state.profile.bio||"").trim()||"Your little corner of the universe.";
  const badges=$("profileStudioBadges");badges.replaceChildren();
  if(badge){const chip=document.createElement("span");chip.textContent=badge.icon;chip.title=badge.name;badges.appendChild(chip);}
  (state.badges||[]).slice(0,2).forEach(id=>{const chip=document.createElement("span");chip.textContent="🏅";chip.title=String(id).replaceAll("_"," ");badges.appendChild(chip);});
  $("profileStudioFrameName").textContent=frame?frame.name:"No frame selected";
  $("profileStudioThemeName").textContent=theme?theme.name:(identityStylesForStudio[profileStudioDraft?.identityStyle]||"Original card");
  root.dataset.aura=aura?.id||"";
}
function renderProfileStudioCatalogs(){
  const identityRoot=$("studioIdentityGallery");
  const themeRoot=$("studioThemeGallery");
  const frameRoot=$("studioFrameGallery");
  const draft=profileStudioDraft||getProfileStudioDraft();
  const identityStyles=[["twilight","Twilight Velvet","🌌"],["rose","Rose Garden","🌹"],["ocean","Moonlit Ocean","🌊"],["meadow","Dreamy Meadow","🌿"],["royal","Royal Prestige","👑"],["cyber","Cyber Neon","💠"],["celestial","Celestial Dream","🌙"],["academia","Dark Academia","📜"],["kawaii","Kawaii Pop","🎀"],["holographic","Y2K Holographic","🪩"],["tropical","Tropical Escape","🌴"],["zen","Zen Minimalist","🍃"]];
  if(identityRoot) identityRoot.innerHTML=identityStyles.map(([id,name,icon])=>'<button type="button" class="studio-look-option'+(!draft.cardTheme&&draft.identityStyle===id?' is-selected':'')+'" data-studio-preview-style="'+id+'" aria-pressed="'+(!draft.cardTheme&&draft.identityStyle===id)+'"><span class="studio-theme-sample" data-profile-style="'+id+'"><i></i><b>'+icon+' '+name+'</b><small>YOUR PROFILE</small></span><strong>'+name+'</strong><small>Tap to preview</small></button>').join("");
  const themes=shopItems.filter(item=>item.category==="Card Themes");
  if(themeRoot) themeRoot.innerHTML=themes.map(item=>'<button type="button" class="studio-look-option'+(draft.cardTheme===item.id?' is-selected':'')+'" data-studio-preview-theme="'+escapeHTML(item.id)+'" aria-pressed="'+(draft.cardTheme===item.id)+'"><span class="studio-theme-sample" data-card-theme="'+escapeHTML(item.id)+'"><i></i><b>'+escapeHTML(item.icon+" "+item.name)+'</b><small>YOUR TAMBAYAN PROFILE</small></span><strong>'+escapeHTML(item.name)+'</strong><small>'+(item.free?'FREE · Included':state.ownedItems.includes(item.id)?'OWNED · Ready to equip':'PREVIEW · '+item.cost+' ⭐')+'</small></button>').join("");
  const frames=shopItems.filter(item=>item.category==="Frames");
  if(frameRoot) frameRoot.innerHTML=frames.map(item=>'<button type="button" class="studio-frame-option'+(draft.frame===item.id?' is-selected':'')+'" data-studio-preview-frame="'+escapeHTML(item.id)+'" aria-pressed="'+(draft.frame===item.id)+'"><span class="studio-frame-swatch" data-frame="'+escapeHTML(item.id)+'">'+escapeHTML(state.profile.avatar||"💜")+'</span><strong>'+escapeHTML(item.name)+'</strong><small>'+(item.free?'FREE · Included':state.ownedItems.includes(item.id)?'OWNED · Ready to equip':'PREVIEW · '+item.cost+' ⭐')+'</small></button>').join("");
}
function initProfileStudio(){profileStudioDraft=getProfileStudioDraft();if($("profileStyle"))$("profileStyle").value=profileStudioDraft.identityStyle;renderProfileStudioOptions();}
[["studioFrameSelect","frame"],["studioAuraSelect","aura"],["studioBadgeSelect","badge"]].forEach(([id,key])=>$(id)?.addEventListener("change",()=>{if(!profileStudioDraft)profileStudioDraft=getProfileStudioDraft();profileStudioDraft[key]=$(id).value;renderProfileStudioPreview();}));

$("studioDecorationSelect")?.addEventListener("change",async()=>{
  if(!profileStudioDraft)profileStudioDraft=getProfileStudioDraft();
  const itemId=$("studioDecorationSelect").value;
  const item=itemId?shopItems.find(entry=>entry.id===itemId&&entry.category==="Avatars"):null;
  if(itemId&&(!item||(!item.free&&!state.ownedItems.includes(item.id)))){
    $("studioDecorationSelect").value=state.equippedItems?.avatar||"";
    profileStudioDraft.avatar=state.equippedItems?.avatar||"";
    renderProfileStudioPreview();
    toast("Preview only — unlock this avatar decoration first to apply it.");
    return;
  }
  profileStudioDraft.avatar=itemId;
  state.equippedItems={...(state.equippedItems||{})};
  if(itemId)state.equippedItems.avatar=itemId;
  else delete state.equippedItems.avatar;
  save();
  renderProfileStudioOptions();
  await syncAppliedStudioLook();
  toast(item?item.name+" decoration applied! ✨":"Avatar decoration removed.");
});
$("studioAccessorySelect")?.addEventListener("change",async()=>{
  if(!profileStudioDraft)profileStudioDraft=getProfileStudioDraft();
  const itemId=$("studioAccessorySelect").value;
  const item=itemId?shopItems.find(entry=>entry.id===itemId&&entry.category==="Avatar Accessories"):null;
  if(itemId&&(!item||(!item.free&&!state.ownedItems.includes(item.id)))){
    $("studioAccessorySelect").value=state.equippedItems?.accessory||"";
    profileStudioDraft.accessory=state.equippedItems?.accessory||"";
    renderProfileStudioPreview();
    toast("Preview only — unlock this avatar accessory first to apply it.");
    return;
  }
  profileStudioDraft.accessory=itemId;
  state.equippedItems={...(state.equippedItems||{})};
  if(itemId)state.equippedItems.accessory=itemId;
  else delete state.equippedItems.accessory;
  save();
  renderProfileStudioOptions();
  await syncAppliedStudioLook();
  toast(item?item.name+" applied to your main profile! ✨":"Avatar accessory removed.");
});
async function syncAppliedStudioLook(){
  if(typeof window.tambayanSyncMainProfileCard!=="function")return;
  try{
    const selected=new Set(state.profile.featuredShowcase||[]);
    const featured=getProfileShowcaseOptions().filter(item=>selected.has(item.id)).map(item=>({id:item.id,icon:item.icon,name:item.name,detail:item.detail}));
    await window.tambayanSyncMainProfileCard({name:state.profile.name,avatar:state.profile.avatar,bio:state.profile.bio||"",mood:state.profile.mood||"",quote:state.profile.quote||"",profileStyle:state.profile.profileStyle||"twilight",equippedItems:state.equippedItems||{},featuredShowcase:featured});
  }catch(error){console.error("Could not sync applied Avatar Studio look:",error);toast("Your look is saved here, but online profile sync needs another try.");}
}
$("studioThemeSelect")?.addEventListener("change",async()=>{
  if(!profileStudioDraft)profileStudioDraft=getProfileStudioDraft();
  const value=$("studioThemeSelect").value;
  if(value.startsWith("style:")){
    const style=value.slice(6);
    if(!identityStylesForStudio[style])return;
    profileStudioDraft.identityStyle=style;
    profileStudioDraft.cardTheme="";
    state.profile.profileStyle=style;
    state.equippedItems=state.equippedItems||{};
    state.equippedItems.cardTheme="";
    if($("profileStyle"))$("profileStyle").value=style;
    save();
    renderProfileStudioOptions();
    await syncAppliedStudioLook();
    toast("Identity appearance applied to your main profile! ✨");
    return;
  }
  const selectedItem=shopItems.find(item=>item.id===value&&item.category==="Card Themes");
  if(!selectedItem)return;
  profileStudioDraft.cardTheme=value;
  profileStudioDraft.identityStyle=state.profile.profileStyle||"twilight";
  if($("profileStyle"))$("profileStyle").value=profileStudioDraft.identityStyle;
  if(!selectedItem.free&&!state.ownedItems.includes(selectedItem.id)){
    renderProfileStudioPreview();
    toast("Preview only — exchange for this theme first to apply it.");
    return;
  }
  state.equippedItems=state.equippedItems||{};
  state.equippedItems.cardTheme=selectedItem.id;
  save();
  renderProfileStudioOptions();
  await syncAppliedStudioLook();
  toast(selectedItem.name+" applied to your main profile! 💜");
});
$("profileStudioPreview")?.parentElement?.addEventListener("click",event=>{
  const styleButton=event.target.closest("[data-studio-preview-style]");
  const themeButton=event.target.closest("[data-studio-preview-theme]");
  const frameButton=event.target.closest("[data-studio-preview-frame]");
  if(!profileStudioDraft)profileStudioDraft=getProfileStudioDraft();
  if(styleButton){
    profileStudioDraft.identityStyle=styleButton.dataset.studioPreviewStyle;
    profileStudioDraft.cardTheme="";
    if($("studioThemeSelect"))$("studioThemeSelect").value="style:"+profileStudioDraft.identityStyle;
  }else if(themeButton){
    profileStudioDraft.cardTheme=themeButton.dataset.studioPreviewTheme;
    if($("studioThemeSelect"))$("studioThemeSelect").value=profileStudioDraft.cardTheme;
  }else if(frameButton){
    profileStudioDraft.frame=frameButton.dataset.studioPreviewFrame;
    if($("studioFrameSelect"))$("studioFrameSelect").value=profileStudioDraft.frame;
  }else return;
  renderProfileStudioPreview();
  renderProfileStudioCatalogs();
});
$("studioResetLook")?.addEventListener("click",initProfileStudio);
["profileName","profileBio"].forEach(id=>$(id)?.addEventListener("input",renderProfileStudioPreview));

function renderEquipmentOptions() {
  const slots = {
    title: ["Titles", "Choose a title"],
    avatar: ["Avatars", "Choose an avatar decoration"],
    accessory: ["Avatar Accessories", "Choose an avatar accessory"],
    frame: ["Frames", "Choose a frame"],
    aura: ["Auras", "Choose an aura"],
    badge: ["Badges", "Choose a badge"],
    cardTheme: ["Card Themes", "Choose a premium card theme"]
  };
  const root = $("equipmentOptions");
  if (!root) return;
  root.innerHTML = Object.entries(slots).map(([slot, config]) => {
    const items = shopItems.filter(item => item.category === config[0] && (state.ownedItems.includes(item.id) || item.free));
    const selected = state.equippedItems?.[slot] || "";
    return `
      <label class="equipment-slot"><span>${config[1]}</span>
        <select data-equip-slot="${slot}">
          <option value="">Nothing equipped</option>
          ${items.map(item => `<option value="${item.id}" ${selected === item.id ? "selected" : ""}>${item.icon} ${item.name}</option>`).join("")}
        </select>
      </label>
    `;
  }).join("");
}

function renderAchievements() {
  const ach = [
    ["first", "First steps"],
    ["arcade", "Arcade rookie"],
    ["comfort", "Comfort seeker"],
    ["lab", "Lab rat"],
    ["library", "Mystery hunter"],
    ["confession", "Open book"],
    ["community", "Community spirit"],
    ["five", "Five entries"],
    ["ten", "Ten games"],
    ["explorer", "World explorer"]
  ];

  $("achievementList").innerHTML = ach.map(([id, n]) => `
    <span class="chip ${state.achievements.includes(id) ? "" : "locked"}">
      ${state.achievements.includes(id) ? "🏆" : "🔒"} ${n}
    </span>
  `).join("");

  const disc = [
    "arcade",
    "comfort",
    "lab",
    "library",
    "confession",
    "community",
    "moon-message",
    "star-surprise"
  ];

  $("discoveryList").innerHTML = disc.map(id => `
    <span class="chip ${state.discoveries.includes(id) ? "" : "locked"}">
      ${state.discoveries.includes(id) ? "✦" : "🔒"}
      ${id.replaceAll("-", " ")}
    </span>
  `).join("");
}

function played() {
  state.gamesPlayed++;

  if (state.gamesPlayed >= 1) {
    state.achievements.push("arcade");
  }

  if (state.gamesPlayed >= 10) {
    state.achievements.push("ten");
  }

  awardXP(8, "Game played!");
}

function random(a) {
  return a[Math.floor(Math.random() * a.length)];
}

let profileDraftAvatar = null;
let profileDraftPhoto = null;
function openProfileEditor() {
  profileDraftAvatar = state.profile.avatar || "💜";
  profileDraftPhoto = state.profile.photo || "";
  $("profileName").value = state.profile.name || "";
  $("profileBio").value = state.profile.bio || "";
  if ($("profileMood")) $("profileMood").value = state.profile.mood || "";
  if ($("profileQuote")) $("profileQuote").value = state.profile.quote || "";
  renderProfileFeaturedControls();
  const profileStyleInput = $("profileStyle");
  if (profileStyleInput) profileStyleInput.value = ["twilight","rose","ocean","meadow","royal","cyber","celestial","academia","kawaii","holographic","tropical","zen"].includes(state.profile.profileStyle) ? state.profile.profileStyle : "twilight";
  updateAvatarSelection(profileDraftAvatar);
  const photoStatus = $("profilePhotoStatus");
  if (photoStatus) photoStatus.textContent = state.profile.photo ? "A profile photo is saved to your account." : "No profile photo uploaded yet.";
  renderEquipmentOptions();
  initProfileStudio();
  $("profileDialog").showModal();
}
$("profileOpen").onclick = openProfileEditor;
$("profileHeroEdit")?.addEventListener("click", openProfileEditor);

$("backupOpen").onclick = () =>
  $("settingsDialog").showModal();

$("saveProfile").onclick = async () => {
  state.profile.name = $("profileName").value.trim() || state.profile.name || "Sis";
  state.profile.avatar = profileDraftAvatar || state.profile.avatar || "💜";
  state.profile.photo = profileDraftPhoto !== null ? profileDraftPhoto : (state.profile.photo || "");
  state.profile.bio = $("profileBio").value.trim().slice(0, 180);
  state.profile.mood = ($("profileMood")?.value || "").trim().slice(0, 40);
  state.profile.quote = ($("profileQuote")?.value || "").trim().slice(0, 100);
  const selectedProfileStyle = $("profileStyle")?.value || "twilight";
  state.profile.profileStyle = ["twilight","rose","ocean","meadow","royal","cyber","celestial","academia","kawaii","holographic","tropical","zen"].includes(selectedProfileStyle) ? selectedProfileStyle : "twilight";
  state.profile.featuredShowcase = [0,1,2].map(slot => document.querySelector('[data-featured-slot="'+slot+'"]')?.value || "").filter((id,index,all) => id && all.indexOf(id)===index).slice(0,3);
  save();
  try {
    if (typeof window.tambayanSyncPublicProfile === "function") {
      await window.tambayanSyncPublicProfile({
        name: state.profile.name,
        avatar: state.profile.avatar,
        photo: state.profile.photo || ""
      });
    }
    if (typeof window.tambayanSyncMainProfileCard === "function") {
      const selected = new Set(state.profile.featuredShowcase || []);
      const featured = getProfileShowcaseOptions().filter(item => selected.has(item.id))
        .map(item => ({ id:item.id, icon:item.icon, name:item.name, detail:item.detail }));
      await window.tambayanSyncMainProfileCard({
        name:state.profile.name, avatar:state.profile.avatar, bio:state.profile.bio || "",
        mood:state.profile.mood || "", quote:state.profile.quote || "",
        profileStyle:state.profile.profileStyle || "twilight",
        equippedItems:state.equippedItems || {}, featuredShowcase:featured
      });
    }
    $("profileDialog").close();
    toast("Profile updated and synced! 💜");
  } catch (error) {
    console.error("Could not sync public profile:", error);
    toast("Saved on this device. Online profile sync failed — please try again.");
  }
};

$("profilePhotoInput").addEventListener("change", event => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    toast("Please choose an image file.");
    event.target.value = "";
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    toast("Please choose a photo under 8 MB.");
    event.target.value = "";
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const source = new Image();
    source.onload = () => {
      const max = 420;
      const scale = Math.min(1, max / Math.max(source.width, source.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(source.width * scale));
      canvas.height = Math.max(1, Math.round(source.height * scale));
      const ctx = canvas.getContext("2d");
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      profileDraftPhoto = canvas.toDataURL("image/jpeg", 0.76);
      renderAvatarDisplay($("avatarPreview"), profileDraftAvatar || state.profile.avatar, profileDraftPhoto);
      renderProfileStudioPreview();
      const status = $("profilePhotoStatus");
      if (status) status.textContent = "Photo ready! Tap Save profile to keep it.";
      toast("Profile photo ready! Save your profile to keep it. 📸");
    };
    source.onerror = () => toast("This photo format could not be opened. Try JPG or PNG.");
    source.src = reader.result;
  };
  reader.onerror = () => toast("Could not read that photo. Please try again.");
  reader.readAsDataURL(file);
});

$("removeProfilePhoto").onclick = () => {
  profileDraftPhoto = "";
  renderAvatarDisplay($("avatarPreview"), profileDraftAvatar || state.profile.avatar, "");
  renderProfileStudioPreview();
  $("profilePhotoStatus").textContent = "Photo removed. Your selected emoji will be used.";
  $("profilePhotoInput").value = "";
};


function updateAvatarSelection(avatar) {
  $("profileAvatar").value = avatar;
  profileDraftAvatar = avatar;
  renderAvatarDisplay($("avatarPreview"), avatar, profileDraftPhoto !== null ? profileDraftPhoto : state.profile.photo);
  renderProfileStudioPreview();

  document.querySelectorAll(".avatar-choice").forEach(button => {
    button.classList.toggle(
      "selected",
      button.dataset.avatar === avatar
    );
  });
}



document.addEventListener("click", event => {
  const button = event.target.closest(".avatar-choice");

  if (!button) return;

  event.preventDefault();
  updateAvatarSelection(button.dataset.avatar);
}, true);

// The old Daily Message button was retired. Daily encouragement now lives in Daily Dispatch.

document.querySelectorAll(".world-card").forEach(a => {
  a.addEventListener("click", () => {
    visit(a.getAttribute("href").replace("#", ""));
  });
});

$("guessBtn").onclick = () => {
  const n = Number($("guessInput").value);
  const target = Number(
    $("guessInput").dataset.target || Math.ceil(Math.random() * 10)
  );

  $("guessInput").dataset.target = target;

  if (!n || n < 1 || n > 10) {
    $("guessResult").textContent = "Pick a number from 1 to 10, sis.";
    return;
  }

  if (n === target) {
    $("guessResult").textContent =
      "Correct! The universe chose you. 🎉";

    $("guessInput").dataset.target = "";
    played();
  } else {
    $("guessResult").textContent =
      n < target ? "Higher! Try again." : "Lower! Try again.";
  }
};

// COLOR REACTION: CHROMATIC RUSH — three ways to master all ten colors.
const reactionPalette = [
  { name:"RED",hex:"#ef5350" },{ name:"BLUE",hex:"#4285f4" },{ name:"YELLOW",hex:"#f4c542" },
  { name:"GREEN",hex:"#35b86b" },{ name:"PURPLE",hex:"#9b65d6" },{ name:"ORANGE",hex:"#f28b35" },
  { name:"PINK",hex:"#ec78ad" },{ name:"CYAN",hex:"#31b8c7" },{ name:"WHITE",hex:"#f4f5f7",border:"#9aa3b2" },
  { name:"BLACK",hex:"#252936",border:"#687083" }
];
let reactionLevel=1,reactionRound=0,reactionLocked=true,reactionTarget=null;
let reactionMode="classic",reactionMistakes=0,reactionSeconds=60,reactionTimer=null,reactionFinished=false;
const reactionCard=$("reactionBtn").closest(".game-card");
reactionCard.innerHTML=`
  <div class="game-emoji">🎨</div><h3>Chromatic Rush</h3>
  <p>Ten color levels. Pick your pace, read the target, and tap the matching tile before the challenge ends.</p>
  <div class="chromatic-toolbar"><label for="reactionMode">Challenge mode
    <select id="reactionMode"><option value="classic">Classic · No timer</option><option value="sprint">Sprint · 60 seconds</option><option value="precision">Precision · 3 mistakes</option></select>
  </label><span id="reactionStatus">READY</span></div>
  <div class="color-reaction-progress" aria-live="polite"><strong id="reactionLevelLabel">LEVEL 1 / 10</strong><span id="reactionRoundLabel">ROUND 1 / 3</span><div class="color-reaction-track"><i id="reactionProgressFill"></i></div></div>
  <div class="chromatic-stats"><span>Correct<strong id="reactionCorrect">0</strong></span><span>Mistakes<strong id="reactionMistakes">0</strong></span><span id="reactionClockWrap">Time<strong id="reactionClock">—</strong></span></div>
  <p class="color-reaction-instruction" id="reactionPrompt">TAP THE COLOR</p><div class="color-reaction-target" id="reactionTarget">READY?</div>
  <div class="color-reaction-board" id="reactionBoard" aria-label="Color choices"></div>
  <p class="game-result" id="reactionResult" aria-live="polite">Choose a mode, then start your color challenge.</p>
  <button class="small-btn" id="reactionStart">Start Challenge</button>`;
function stopReactionTimer(){if(reactionTimer){clearInterval(reactionTimer);reactionTimer=null;}}
function updateReactionStats(){
  $("reactionCorrect").textContent=(reactionLevel-1)*3+reactionRound;
  $("reactionMistakes").textContent=reactionMistakes;
  $("reactionClockWrap").hidden=reactionMode!=="sprint";
  $("reactionClock").textContent=reactionMode==="sprint"?reactionSeconds+"s":"—";
  $("reactionStatus").textContent=reactionFinished?"FINISHED":reactionMode.toUpperCase();
}
function finishReaction(won,message){
  stopReactionTimer();reactionFinished=true;reactionLocked=true;$("reactionBoard").innerHTML="";
  $("reactionTarget").textContent=won?"PERFECT!":"TRY AGAIN";
  $("reactionLevelLabel").textContent=won?"ALL 10 LEVELS CLEARED":"CHALLENGE ENDED";
  $("reactionRoundLabel").textContent=won?"30 / 30":"RUN COMPLETE";
  $("reactionProgressFill").style.width=won?"100%":(((reactionLevel-1)*3+reactionRound)/30*100)+"%";
  $("reactionResult").textContent=message;$("reactionStart").textContent="Play Again";$("reactionStart").hidden=false;
  $("reactionMode").disabled=false;updateReactionStats();if(won)played();
}
function renderReactionRound(message){
  reactionLocked=false;
  const unlocked=reactionPalette.slice(0,reactionLevel),choices=[...unlocked].sort(()=>Math.random()-.5);
  reactionTarget=unlocked[Math.floor(Math.random()*unlocked.length)];
  $("reactionLevelLabel").textContent="LEVEL "+reactionLevel+" / 10";
  $("reactionRoundLabel").textContent="ROUND "+(reactionRound+1)+" / 3";
  $("reactionProgressFill").style.width=(((reactionLevel-1)*3+reactionRound)/30*100)+"%";
  $("reactionTarget").textContent=reactionTarget.name;
  $("reactionTarget").style.removeProperty("background-color");$("reactionTarget").style.removeProperty("border");
  $("reactionTarget").style.color="var(--text, #fff)";
  $("reactionBoard").innerHTML=choices.map(color=>'<button type="button" class="color-reaction-tile" data-color="'+color.name+'" aria-label="Tap '+color.name+'" style="--tile-color:'+color.hex+';--tile-border:'+(color.border||color.hex)+'"><span>'+color.name+'</span></button>').join("");
  $("reactionResult").textContent=message||"Find the matching color tile!";updateReactionStats();
}
function startReactionTest(){
  stopReactionTimer();reactionLevel=1;reactionRound=0;reactionMistakes=0;reactionSeconds=60;reactionFinished=false;
  reactionMode=$("reactionMode").value;$("reactionMode").disabled=true;$("reactionStart").hidden=true;
  renderReactionRound("Challenge started! Three correct taps clear each level.");
  if(reactionMode==="sprint")reactionTimer=setInterval(()=>{
    reactionSeconds=Math.max(0,reactionSeconds-1);updateReactionStats();
    if(reactionSeconds===0)finishReaction(false,"Time is up! You cleared "+((reactionLevel-1)*3+reactionRound)+" of 30 rounds.");
  },1000);
}
$("reactionStart").addEventListener("click",startReactionTest);
$("reactionMode").addEventListener("change",()=>{$("reactionResult").textContent="Mode changed. Start when you're ready!";$("reactionStatus").textContent=$("reactionMode").value.toUpperCase();});
$("reactionBoard").addEventListener("click",event=>{
  const tile=event.target.closest("[data-color]");if(!tile||reactionLocked||reactionFinished)return;
  if(tile.dataset.color!==reactionTarget.name){
    reactionMistakes++;if(reactionMode==="sprint")reactionSeconds=Math.max(0,reactionSeconds-3);updateReactionStats();
    tile.classList.add("color-reaction-wrong");
    if(reactionMode==="precision"&&reactionMistakes>=3){finishReaction(false,"Three mistakes! You reached level "+reactionLevel+". Try Precision again.");return;}
    if(reactionMode==="sprint"&&reactionSeconds===0){finishReaction(false,"Time is up! Wrong taps cost three seconds. Try another run.");return;}
    reactionLocked=true;$("reactionResult").textContent=reactionMode==="sprint"?"Not quite! −3 seconds. Take another look.":"Not quite! The target was "+reactionTarget.name+". Try again.";
    setTimeout(()=>{if(!reactionFinished){tile.classList.remove("color-reaction-wrong");renderReactionRound("New target! Keep your focus.");}},550);return;
  }
  reactionLocked=true;tile.classList.add("color-reaction-correct");reactionRound++;
  if(reactionRound>=3&&reactionLevel>=10){finishReaction(true,reactionMode==="sprint"?"All 30 rounds cleared with "+reactionSeconds+" seconds left! +XP":"You mastered all ten colors and cleared 30 rounds! +XP");return;}
  if(reactionRound>=3){reactionLevel++;reactionRound=0;setTimeout(()=>{if(!reactionFinished)renderReactionRound("Level "+reactionLevel+" unlocked! "+reactionPalette[reactionLevel-1].name+" joins the set.");},420);}
  else setTimeout(()=>{if(!reactionFinished)renderReactionRound("Correct! Next color…");},350);
});
updateReactionStats();

/* Legacy Memory Match initializer removed. The single configured implementation lives below. */

const wyr = [
  [
    "Would you rather read minds or see the future?",
    "Read minds",
    "See the future"
  ],
  [
    "Would you rather have unlimited snacks or unlimited naps?",
    "Unlimited snacks",
    "Unlimited naps"
  ],
  [
    "Would you rather be famous or peacefully rich?",
    "Famous",
    "Peacefully rich"
  ],
  [
    "Would you rather relive your best day or skip your worst day?",
    "Relive the best",
    "Skip the worst"
  ]
];

function newWyr() {
  let x = random(wyr);

  $("wyrQuestion").textContent = x[0];
  $("wyrA").textContent = x[1];
  $("wyrB").textContent = x[2];
  $("wyrResult").textContent =
    "Walang wrong answer. May judgment lang.";
}

["wyrA", "wyrB"].forEach(id => {
  $(id).onclick = () => {
    $("wyrResult").textContent =
      "Choice locked in. Panindigan mo 'yan, sis. 💅";

    played();
    newWyr();
  };
});

$("promptBtn").onclick = () => {
  $("promptResult").textContent = random([
    "Truth: What's a tiny thing you pretend doesn't bother you?",
    "Dare: Give yourself one genuine compliment.",
    "Truth: What's your most harmless delusion?",
    "Dare: Drink some water. Yes, that's the dare."
  ]);

  played();
};

$("coinBtn").onclick = () => {
  $("coinResult").textContent = random([
    "HEADS! Take the chance. 🪙",
    "TAILS! Maybe rest first. 🪙"
  ]);

  played();
};

/* NEW ARCADE GAMES: 7–12 */

const rpsChoices = ["rock", "paper", "scissors"];

document.querySelector(".game-grid").addEventListener("click", e => {
  const button = e.target.closest("[data-rps]");
  if (!button) return;

  const player = button.dataset.rps;
  if (!rpsChoices.includes(player)) return;

  const computer = random(rpsChoices);
  let result;

  if (player === computer) {
    result = `It's a draw! You both chose ${player}.`;
  } else if (
    (player === "rock" && computer === "scissors") ||
    (player === "paper" && computer === "rock") ||
    (player === "scissors" && computer === "paper")
  ) {
    result = `You win! ${player} beats ${computer}. 🎉`;
  } else {
    result = `Computer wins! ${computer} beats ${player}. Try again!`;
  }

  $("rpsResult").textContent = result;
  played();
});

// QUICK MATH: MATH QUEST
const mathModes = {
  easy: { label: "WARM-UP", range: 12 },
  medium: { label: "FOCUSED", range: 20 },
  hard: { label: "EXPERT", range: 30 }
};
let mathAnswer = 0;
let mathHintText = "";
let mathSolved = false;
let mathSolvedCount = 0;
let mathStreak = 0;
let mathBestStreak = 0;
let mathAttempts = 0;
let mathMode = "easy";
const mathModeSelect = $("mathMode");
const mathMeta = $("mathMeta");
const mathInput = $("mathInput");

function mathInt(max) { return Math.floor(Math.random() * max) + 1; }

function buildMathProblem() {
  const mode = mathMode;
  const limit = mathModes[mode].range;
  let a, b, c, expression, answer, hint;
  if (mode === "easy") {
    const op = random(["+", "−"]);
    a = mathInt(limit); b = mathInt(limit);
    if (op === "−" && b > a) [a,b] = [b,a];
    answer = op === "+" ? a+b : a-b;
    expression = a + " " + op + " " + b + " = ?";
    hint = op === "+" ? "Combine the two numbers. You can split the tens and ones." : "Count up from the smaller number, or subtract the ones and tens.";
  } else if (mode === "medium") {
    const op = random(["+", "−", "×", "÷"]);
    if (op === "+") { a=mathInt(limit); b=mathInt(limit); answer=a+b; }
    if (op === "−") { a=mathInt(limit); b=mathInt(limit); if(b>a)[a,b]=[b,a]; answer=a-b; }
    if (op === "×") { a=mathInt(12); b=mathInt(12); answer=a*b; }
    if (op === "÷") { b=mathInt(12); answer=mathInt(12); a=b*answer; }
    expression = a + " " + op + " " + b + " = ?";
    hint = op === "×" ? "Think of multiplication as equal groups." : op === "÷" ? "Ask how many times the second number fits into the first." : op === "+" ? "Add the place values, then combine." : "Find the difference between the two numbers.";
  } else {
    const type = random(["multiply-add", "brackets", "square", "divide-add"]);
    if (type === "multiply-add") { a=mathInt(15); b=mathInt(12); c=mathInt(20); answer=a*b+c; expression=a+" × "+b+" + "+c+" = ?"; hint="Follow order of operations: multiply before adding."; }
    if (type === "brackets") { a=mathInt(12); b=mathInt(12); c=mathInt(10); answer=(a+b)*c; expression="("+a+" + "+b+") × "+c+" = ?"; hint="Solve inside the brackets first, then multiply."; }
    if (type === "square") { a=mathInt(15); b=mathInt(20); answer=a*a+b; expression=a+"² + "+b+" = ?"; hint="Square the first number (multiply it by itself), then add."; }
    if (type === "divide-add") { b=mathInt(12); c=mathInt(20); a=b*mathInt(12); answer=a/b+c; expression=a+" ÷ "+b+" + "+c+" = ?"; hint="Divide first, then add the final number."; }
  }
  return { expression, answer, hint };
}

function updateMathMeta() {
  mathMeta.textContent = mathModes[mathMode].label + " · SOLVED " + mathSolvedCount + " · STREAK " + mathStreak + " · BEST " + mathBestStreak;
}

function newMathQuestion() {
  const problem = buildMathProblem();
  mathAnswer = problem.answer;
  mathHintText = problem.hint;
  mathSolved = false;
  mathInput.value = "";
  mathInput.disabled = false;
  $("mathCheck").disabled = false;
  $("mathQuestion").textContent = problem.expression;
  $("mathResult").textContent = "Solve the problem. Take your time — hints are optional.";
  $("mathHint").textContent = "Need a hint?";
  updateMathMeta();
}

function checkMathAnswer() {
  if (mathSolved) return;
  const raw = mathInput.value.trim();
  if (!raw || !Number.isFinite(Number(raw))) {
    $("mathResult").textContent = "Enter a number first.";
    return;
  }
  mathAttempts++;
  if (Number(raw) === mathAnswer) {
    mathSolved = true;
    mathSolvedCount++;
    mathStreak++;
    mathBestStreak = Math.max(mathBestStreak, mathStreak);
    $("mathResult").textContent = "Correct! You solved it. 🧠✨ +8 XP";
    mathInput.disabled = true;
    $("mathCheck").disabled = true;
    played();
    updateMathMeta();
  } else {
    mathStreak = 0;
    $("mathResult").textContent = "Not quite — try another approach. Your streak has reset.";
    updateMathMeta();
  }
}

$("mathCheck").onclick = checkMathAnswer;
$("mathNew").onclick = newMathQuestion;
$("mathHint").onclick = () => {
  if (mathSolved) return;
  $("mathResult").textContent = "Hint: " + mathHintText;
  $("mathHint").textContent = "Hint revealed";
};
mathModeSelect.addEventListener("change", () => {
  mathMode = mathModeSelect.value;
  newMathQuestion();
});
mathInput.addEventListener("keydown", event => {
  if (event.key === "Enter") checkMathAnswer();
});
newMathQuestion();

const scrambleWords = [
  {word:"RAINBOW",level:"easy",category:"NATURE",clue:"A colorful arc that can appear after rain."},
  {word:"GALAXY",level:"easy",category:"SPACE",clue:"A huge collection of stars, gas, and dust."},
  {word:"SUNSHINE",level:"easy",category:"NATURE",clue:"Bright light and warmth from the Sun."},
  {word:"KARAOKE",level:"easy",category:"MUSIC",clue:"Sing along to music with the lyrics on screen."},
  {word:"BUTTERFLY",level:"easy",category:"ANIMALS",clue:"An insect with large, often colorful wings."},
  {word:"PINEAPPLE",level:"easy",category:"FOOD",clue:"A tropical fruit with a spiky crown."},
  {word:"MIDNIGHT",level:"easy",category:"TIME",clue:"The middle of the night; 12:00 AM."},
  {word:"TAMBAYAN",level:"easy",category:"COMMUNITY",clue:"A cozy place where friends hang out."},
  {word:"COMPASS",level:"medium",category:"TRAVEL",clue:"A tool that points toward magnetic north."},
  {word:"WHISPER",level:"medium",category:"SOUND",clue:"To speak very softly."},
  {word:"JOURNEY",level:"medium",category:"TRAVEL",clue:"A trip from one place to another."},
  {word:"PUZZLING",level:"medium",category:"MYSTERY",clue:"Confusing or difficult to understand."},
  {word:"FIREWORK",level:"medium",category:"CELEBRATION",clue:"A bright explosive display in the sky."},
  {word:"NOTEBOOK",level:"medium",category:"OBJECTS",clue:"A book of blank or lined pages for writing."},
  {word:"DAYDREAM",level:"medium",category:"IMAGINATION",clue:"A pleasant series of thoughts while awake."},
  {word:"TREASURE",level:"medium",category:"ADVENTURE",clue:"Valuable things that might be hidden or buried."},
  {word:"LABYRINTH",level:"hard",category:"ADVENTURE",clue:"A complicated maze of paths."},
  {word:"ECLIPSE",level:"hard",category:"SPACE",clue:"When one celestial body blocks the light of another."},
  {word:"QUICKSAND",level:"hard",category:"NATURE",clue:"Loose wet sand that can swallow objects."},
  {word:"BLUEPRINT",level:"hard",category:"DESIGN",clue:"A detailed technical plan or drawing."},
  {word:"WHIRLWIND",level:"hard",category:"WEATHER",clue:"A rapidly rotating column of air."},
  {word:"KALEIDOSCOPE",level:"hard",category:"OBJECTS",clue:"A tube that creates changing colorful patterns."},
  {word:"CONSTELLATION",level:"hard",category:"SPACE",clue:"A recognized pattern of stars in the night sky."},
  {word:"SERENDIPITY",level:"hard",category:"VOCABULARY",clue:"Finding something wonderful by happy accident."},
  {word:"METAMORPHOSIS",level:"hard",category:"SCIENCE",clue:"A major change in form during an animal's life."}
];
let scrambleAnswer = "",scramblePuzzle=null,scrambleLastWord="",scrambleSolved=0,scrambleStreak=0,scrambleHintUsed=false,scrambleFinished=false;
const scrambleLevel=$("scrambleLevel"),scrambleHint=$("scrambleHint"),scrambleMeta=$("scrambleMeta");
function shuffleWord(word) {
  const letters=word.split("");
  let result=word;
  for(let attempt=0;attempt<12&&result===word;attempt++){
    for(let i=letters.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[letters[i],letters[j]]=[letters[j],letters[i]];}
    result=letters.join("");
  }
  if(result===word)result=word.slice(1)+word[0];
  return result.split("").join(" · ");
}
function newScramble() {
  const level=scrambleLevel?.value||"all";
  let pool=scrambleWords.filter(item=>level==="all"||item.level===level);
  if(pool.length>1)pool=pool.filter(item=>item.word!==scrambleLastWord);
  scramblePuzzle=random(pool);scrambleAnswer=scramblePuzzle.word;scrambleLastWord=scrambleAnswer;
  scrambleFinished=false;scrambleHintUsed=false;
  $("scrambleWord").textContent=shuffleWord(scrambleAnswer);
  $("scrambleInput").value="";$("scrambleInput").disabled=false;
  $("scrambleCheck").disabled=false;$("scrambleCheck").textContent="Guess";
  $("scrambleNew").textContent="Skip / New ↻";scrambleHint.disabled=false;
  scrambleMeta.textContent=scramblePuzzle.level.toUpperCase()+" · "+scramblePuzzle.category+" · "+scrambleAnswer.length+" LETTERS";
  scrambleHint.textContent="Need a hint?";
  $("scrambleResult").textContent="Unscramble the letters. Hints are optional.";
}
function useScrambleHint(){
  if(!scramblePuzzle||scrambleFinished||scrambleHintUsed)return;
  scrambleHintUsed=true;scrambleHint.disabled=true;
  scrambleHint.textContent="Hint used";
  $("scrambleResult").textContent=scramblePuzzle.clue+" First letter: "+scrambleAnswer[0]+".";
}
function checkScramble(){
  if(scrambleFinished)return;
  const guess=$("scrambleInput").value.trim().toUpperCase().replace(/[^A-Z]/g,"");
  if(!guess){$("scrambleResult").textContent="Type your answer first!";return;}
  if(guess===scrambleAnswer){
    scrambleFinished=true;scrambleSolved++;
    scrambleStreak++;
    $("scrambleResult").textContent="Correct! "+(scrambleHintUsed?"Solved with a hint.":"Solved without a hint!")+" ✨";
    $("scrambleCheck").disabled=true;$("scrambleInput").disabled=true;scrambleHint.disabled=true;
    $("scrambleNew").textContent="Next word ↻";
    $("scrambleMeta").textContent=scramblePuzzle.level.toUpperCase()+" · "+scramblePuzzle.category+" · Streak: "+scrambleStreak+" · Solved: "+scrambleSolved;
    played();
  }else{
    scrambleStreak=0;
    $("scrambleResult").textContent="Not quite. Check the letters and try again!";
    $("scrambleMeta").textContent=scramblePuzzle.level.toUpperCase()+" · "+scramblePuzzle.category+" · Streak reset · Solved: "+scrambleSolved;
  }
}
$("scrambleCheck").onclick=checkScramble;
$("scrambleNew").onclick=newScramble;
scrambleHint.onclick=useScrambleHint;
scrambleLevel.onchange=()=>{scrambleLastWord="";newScramble();};
$("scrambleInput").addEventListener("keydown",event=>{if(event.key==="Enter")checkScramble();});

const emojiPuzzles = [
  {level:"easy",category:"EVERYDAY",clue:"A drink made by pouring coffee over ice.",visual:"🧊 + ☕",answers:["iced coffee"]},
  {level:"easy",category:"NATURE",clue:"A colorful arc that appears in the sky after rain.",visual:"🌧️ + 🌈",answers:["rainbow"]},
  {level:"easy",category:"NATURE",clue:"A flower that follows the sun and has a bright yellow face.",visual:"☀️ + 🌻",answers:["sunflower"]},
  {level:"easy",category:"ANIMALS",clue:"A small insect that glows at night.",visual:"🔥 + 🪰",answers:["firefly"]},
  {level:"easy",category:"FOOD",clue:"A tropical fruit with a spiky crown.",visual:"🍍",answers:["pineapple"]},
  {level:"easy",category:"SPACE",clue:"The natural object that lights up the night sky.",visual:"🌙",answers:["moon"]},
  {level:"easy",category:"EVERYDAY",clue:"A sweet frozen treat on a stick.",visual:"🍦 + 🥶",answers:["ice cream"]},
  {level:"easy",category:"ANIMALS",clue:"A sea creature shaped like the sky's twinkling lights.",visual:"⭐ + 🐟",answers:["starfish"]},
  {level:"medium",category:"EXPRESSIONS",clue:"A phrase for very heavy rain.",visual:"🌧️ + 🐱 + 🐶",answers:["raining cats and dogs"]},
  {level:"medium",category:"CELEBRATION",clue:"A celebration held for someone's birth each year.",visual:"🎂 + 🎉",answers:["birthday party"]},
  {level:"medium",category:"TRAVEL",clue:"A bag you carry on your back while traveling.",visual:"🎒 + 🧳",answers:["travel bag","backpack"]},
  {level:"medium",category:"EXPRESSIONS",clue:"When someone reveals a secret too early.",visual:"🐈 + 👜",answers:["let the cat out of the bag","cat out of the bag"]},
  {level:"medium",category:"FOOD",clue:"A sweet snack made with fruit and a baked base.",visual:"🍎 + 🥧",answers:["apple pie"]},
  {level:"medium",category:"WEATHER",clue:"A storm with strong rotating winds.",visual:"🌪️ + ⛈️",answers:["thunderstorm","storm"]},
  {level:"medium",category:"EXPRESSIONS",clue:"A phrase meaning that something is extremely easy.",visual:"🧩 + 🧸",answers:["piece of cake"]},
  {level:"medium",category:"MUSIC",clue:"A performance where people sing along to recorded music.",visual:"🎤 + 📺",answers:["karaoke"]},
  {level:"hard",category:"EXPRESSIONS",clue:"A phrase meaning two people think in the same way.",visual:"🧠 + 🧠 + ➡️",answers:["great minds think alike","minds think alike"]},
  {level:"hard",category:"EXPRESSIONS",clue:"A phrase for a situation that has both good and bad sides.",visual:"☁️ + 🥈",answers:["every cloud has a silver lining","silver lining"]},
  {level:"hard",category:"EXPRESSIONS",clue:"A phrase meaning to reveal a hidden truth.",visual:"💡 + 🧺",answers:["shed light","bring to light"]},
  {level:"hard",category:"SCIENCE",clue:"The process by which a caterpillar changes into a butterfly.",visual:"🐛 + 🦋",answers:["metamorphosis"]},
  {level:"hard",category:"SPACE",clue:"A group of stars forming a recognizable pattern.",visual:"✨ + 🔗 + 🌌",answers:["constellation"]},
  {level:"hard",category:"EXPRESSIONS",clue:"A phrase meaning to be very happy.",visual:"🌙 + 7️⃣",answers:["over the moon"]},
  {level:"hard",category:"EXPRESSIONS",clue:"A phrase meaning to face a difficult task bravely.",visual:"🐂 + 🪄 + 🏬",answers:["take the bull by the horns","bull by the horns"]},
  {level:"hard",category:"VOCABULARY",clue:"A happy accident that leads to a valuable discovery.",visual:"🍀 + 🔎 + 🎁",answers:["serendipity"]}
];
let emojiPuzzle=null,emojiLastKey="",emojiSolved=0,emojiStreak=0,emojiHintUsed=false,emojiFinished=false;
const emojiLevel=$("emojiLevel"),emojiHint=$("emojiHint"),emojiMeta=$("emojiMeta");
const normalizeEmojiAnswer=value=>String(value||"").toLowerCase().replace(/[^a-z0-9]/g,"");
function newEmojiPuzzle(){
  const level=emojiLevel?.value||"all";
  let pool=emojiPuzzles.filter(item=>level==="all"||item.level===level);
  if(pool.length>1)pool=pool.filter(item=>item!==emojiPuzzle);
  emojiPuzzle=random(pool);emojiLastKey=emojiPuzzle.visual;
  emojiFinished=false;emojiHintUsed=false;
  $("emojiClue").textContent=emojiPuzzle.visual;
  $("emojiInput").value="";$("emojiInput").disabled=false;
  $("emojiCheck").disabled=false;$("emojiCheck").textContent="Decode";
  $("emojiNew").textContent="Skip / Next ↻";emojiHint.disabled=false;emojiHint.textContent="Need a clue?";
  emojiMeta.textContent=emojiPuzzle.level.toUpperCase()+" · "+emojiPuzzle.category+" · "+emojiSolved+" SOLVED";
  $("emojiResult").textContent="Decode the picture clue. Spaces and punctuation won't matter.";
}
function useEmojiHint(){
  if(!emojiPuzzle||emojiFinished||emojiHintUsed)return;
  emojiHintUsed=true;emojiHint.disabled=true;emojiHint.textContent="Clue revealed";
  $("emojiResult").textContent=emojiPuzzle.clue+" (Hint used — no penalty.)";
}
function checkEmojiPuzzle(){
  if(emojiFinished)return;
  const guess=normalizeEmojiAnswer($("emojiInput").value);
  if(!guess){$("emojiResult").textContent="Enter your answer first!";return;}
  const correct=emojiPuzzle.answers.some(answer=>normalizeEmojiAnswer(answer)===guess);
  if(correct){
    emojiFinished=true;emojiSolved++;emojiStreak++;
    $("emojiResult").textContent="Decoded! "+(emojiHintUsed?"Good use of the clue.":"Solved without a clue!")+" 🧩✨";
    $("emojiInput").disabled=true;$("emojiCheck").disabled=true;emojiHint.disabled=true;$("emojiNew").textContent="Next puzzle ↻";
    emojiMeta.textContent=emojiPuzzle.level.toUpperCase()+" · "+emojiPuzzle.category+" · Streak: "+emojiStreak+" · Solved: "+emojiSolved;
    played();
  }else{
    emojiStreak=0;
    $("emojiResult").textContent="Not quite. Look at how the pictures combine and try again!";
    emojiMeta.textContent=emojiPuzzle.level.toUpperCase()+" · "+emojiPuzzle.category+" · Streak reset · Solved: "+emojiSolved;
  }
}
$("emojiCheck").onclick=checkEmojiPuzzle;
$("emojiNew").onclick=newEmojiPuzzle;
emojiHint.onclick=useEmojiHint;
emojiLevel.onchange=newEmojiPuzzle;
$("emojiInput").addEventListener("keydown",event=>{if(event.key==="Enter")checkEmojiPuzzle();});

// HIGHER OR LOWER: NUMBER HUNT
const higherModes = {
  chill: { min: 1, max: 50, tries: 8, label: "CHILL" },
  classic: { min: 1, max: 100, tries: 7, label: "CLASSIC" },
  expert: { min: 1, max: 250, tries: 8, label: "EXPERT" },
  genius: { min: 1, max: 500, tries: 9, label: "GENIUS" }
};
let higherAnswer = 0;
let higherFinished = false;
let higherAttempts = 0;
let higherMode = "classic";
let higherHistory = [];
let higherStreak = 0;
let higherBestStreak = 0;
const higherInput = $("higherInput");
const higherModeSelect = $("higherMode");
const higherMeta = $("higherMeta");
const higherHistoryView = $("higherHistory");

function renderHigherHistory() {
  if (!higherHistory.length) {
    higherHistoryView.innerHTML = '<span class="higher-history-empty">Your guesses will appear here.</span>';
    return;
  }
  higherHistoryView.innerHTML = higherHistory.map((item, index) =>
    '<div class="higher-history-row"><span>Guess ' + (index + 1) + '</span><strong>' +
    item.value + '</strong><span>' + item.clue + '</span></div>'
  ).join("");
}

function newHigherNumber() {
  const config = higherModes[higherMode] || higherModes.classic;
  higherAnswer = Math.floor(Math.random() * (config.max - config.min + 1)) + config.min;
  higherFinished = false;
  higherAttempts = 0;
  higherHistory = [];
  higherInput.min = String(config.min);
  higherInput.max = String(config.max);
  higherInput.placeholder = config.min + "–" + config.max + " · " + config.tries + " tries";
  higherInput.value = "";
  higherInput.disabled = false;
  $("higherCheck").disabled = false;
  $("higherResult").textContent = "A secret number is locked between " + config.min + " and " + config.max + ". Find it before your guesses run out.";
  higherMeta.textContent = config.label + " · " + config.tries + " GUESSES · STREAK " + higherStreak + " · BEST " + higherBestStreak;
  renderHigherHistory();
}

function checkHigherNumber() {
  if (higherFinished) return;
  const config = higherModes[higherMode] || higherModes.classic;
  const raw = higherInput.value.trim();
  const value = Number(raw);
  if (!raw || !Number.isInteger(value) || value < config.min || value > config.max) {
    $("higherResult").textContent = "Enter a whole number from " + config.min + " to " + config.max + ".";
    return;
  }
  if (higherHistory.some(item => item.value === value)) {
    $("higherResult").textContent = "You already tried " + value + ". Choose a different number.";
    return;
  }
  higherAttempts++;
  let clue = "";
  if (value === higherAnswer) {
    higherFinished = true;
    higherStreak++;
    higherBestStreak = Math.max(higherBestStreak, higherStreak);
    clue = "FOUND IT!";
    $("higherResult").textContent = "Number found! It was " + higherAnswer + ". Brilliant deduction! 🎉 +8 XP";
    higherInput.disabled = true;
    $("higherCheck").disabled = true;
    played();
  } else {
    const distance = Math.abs(value - higherAnswer);
    const temperature = distance <= 5 ? "Very hot" : distance <= 12 ? "Warm" : distance <= 25 ? "Cool" : "Cold";
    clue = (value < higherAnswer ? "Higher ↑" : "Lower ↓") + " · " + temperature;
    higherHistory.push({ value, clue });
    if (higherAttempts >= config.tries) {
      higherFinished = true;
      higherStreak = 0;
      $("higherResult").textContent = "Out of guesses! The hidden number was " + higherAnswer + ". Start a fresh hunt and try again.";
      higherInput.disabled = true;
      $("higherCheck").disabled = true;
    } else {
      $("higherResult").textContent = clue + " · " + (config.tries - higherAttempts) + " guesses left.";
    }
  }
  if (value === higherAnswer) higherHistory.push({ value, clue });
  higherMeta.textContent = config.label + " · " + higherAttempts + "/" + config.tries + " GUESSES · STREAK " + higherStreak + " · BEST " + higherBestStreak;
  renderHigherHistory();
  higherInput.value = "";
}

$("higherCheck").onclick = checkHigherNumber;
$("higherNew").onclick = newHigherNumber;
higherModeSelect.addEventListener("change", () => {
  higherMode = higherModeSelect.value;
  newHigherNumber();
});
higherInput.addEventListener("keydown", event => {
  if (event.key === "Enter") checkHigherNumber();
});
newHigherNumber();

const colorSets = [
  ["red", "yellow", "blue"],
  ["green", "purple", "orange", "red"],
  ["blue", "blue", "yellow", "green"],
  ["purple", "orange", "red", "yellow", "blue"]
];

const colorEmojis = {
  red: "🔴",
  yellow: "🟡",
  blue: "🔵",
  green: "🟢",
  purple: "🟣",
  orange: "🟠",
  cyan: "🔷"
};

let colorAnswer = [];
let colorPlaybackId = 0;
let colorSequenceBusy = false;

function newColorSequence() {
  const runId = ++colorPlaybackId;
  colorAnswer = random(colorSets).slice();
  colorSequenceBusy = true;
  $("colorSequence").textContent = "";
  $("colorInput").value = "";
  $("colorInput").disabled = true;
  $("colorCheck").disabled = true;
  $("colorResult").textContent =
    "Watch carefully — each color will flash one at a time.";
  $("colorNew").disabled = true;
  $("colorNew").textContent = "Watch sequence…";
  let index = 0;

  function showNextColor() {
    if (runId !== colorPlaybackId) return;
    if (index >= colorAnswer.length) {
      $("colorSequence").textContent = "";
      colorSequenceBusy = false;
      $("colorInput").disabled = false;
      $("colorCheck").disabled = false;
      $("colorInput").focus();
      $("colorNew").disabled = false;
      $("colorNew").textContent = "New sequence ↻";
      $("colorResult").textContent =
        "Your turn! Type the color names in the exact order.";
      return;
    }

    const color = colorAnswer[index++];
    $("colorSequence").textContent = colorEmojis[color];
    $("colorSequence").setAttribute("aria-label", "Color flash " + index);
    setTimeout(() => {
      if (runId !== colorPlaybackId) return;
      $("colorSequence").textContent = "";
      setTimeout(showNextColor, 220);
    }, 650);
  }

  setTimeout(showNextColor, 350);
}

$("colorCheck").onclick = () => {
  if (colorSequenceBusy) return;
  const guess = $("colorInput").value
    .trim()
    .toLowerCase()
    .split(/[\s,]+/)
    .filter(Boolean);

  if (!guess.length) {
    $("colorResult").textContent = "Type the colors in order first!";
    return;
  }

  if (guess.join(" ") === colorAnswer.join(" ")) {
    $("colorResult").textContent = "Perfect memory! Color champion! 🎨";
    played();
    $("colorInput").disabled = true;
    $("colorCheck").disabled = true;
    $("colorNew").disabled = false;
    $("colorNew").textContent = "Next sequence →";
  } else {
    $("colorResult").textContent =
      "Not quite! The sequence was " +
      colorAnswer.map(color => color.toUpperCase()).join(" → ") +
      ". Press New sequence to try again.";
    $("colorInput").disabled = true;
    $("colorCheck").disabled = true;
    $("colorNew").disabled = false;
    $("colorNew").textContent = "Try again ↻";
  }
};

$("colorNew").onclick = newColorSequence;

/* Prepare one question for each new game when the page loads. */
newMathQuestion();
newScramble();
newEmojiPuzzle();
newHigherNumber();
$("colorInput").disabled = true;
$("colorCheck").disabled = true;
$("colorNew").textContent = "Start challenge";
$("colorSequence").textContent = "Press Start";

const breathSteps = ["Breathe in gently for 4 counts.", "Hold softly for 4 counts. No strain.", "Breathe out slowly for 6 counts.", "Rest for a moment. You can begin again whenever you want."];
let breathIndex = 0;
$("breathNext").onclick = () => { breathIndex = (breathIndex + 1) % breathSteps.length; $("breathStep").textContent = breathSteps[breathIndex]; $("breathProgress").textContent = "STEP " + (breathIndex + 1) + " OF 4"; $("breathNext").textContent = breathIndex === 3 ? "Start another round" : "Next breathing step"; };
const groundingSteps = ["Notice 5 things you can see around you.", "Notice 4 things you can physically feel.", "Notice 3 things you can hear.", "Notice 2 things you can smell.", "Notice 1 thing you can taste, or one slow breath."];
let groundingIndex = 0;
$("groundingNext").onclick = () => { groundingIndex = (groundingIndex + 1) % groundingSteps.length; $("groundingList").textContent = groundingSteps[groundingIndex]; $("groundingNext").textContent = groundingIndex === 4 ? "Begin again" : "Next grounding step"; };
$("kindNoteBtn").onclick = () => { $("kindNoteText").textContent = random(["Unclench your jaw and let your shoulders drop for a moment.", "Take a sip of water and give yourself a small pause.", "Put on one song that matches the mood you need right now.", "Send a simple hello to someone who makes you feel safe.", "Look away from the screen and let your eyes rest for a few breaths.", "Make your next task smaller: choose just one tiny first step.", "Find a comfortable position and notice what your body is touching."]); };
$("comfortJournal").oninput = () => { $("comfortCharCount").textContent = $("comfortJournal").value.length + " / 1000"; };
$("comfortClear").onclick = () => { $("comfortJournal").value = ""; $("comfortCharCount").textContent = "0 / 1000"; };
$("comfortBtn").onclick = () => {
  $("comfortText").textContent = random([
    "You don't have to earn rest.",
    "You can start again without hating who you were yesterday.",
    "Your feelings deserve space, even when they are messy.",
    "You are allowed to choose peace without explaining yourself.",
    "You are doing better than your anxious thoughts say."
  ]);

  visit("comfort");
  state.achievements.push("comfort");
  save();
};

$("deluluRange").oninput = () => {
  const n = Number($("deluluRange").value);

  $("deluluValue").textContent =
    n < 25
      ? `${n}% — grounded queen`
      : n < 50
      ? `${n}% — hopeful but aware`
      : n < 75
      ? `${n}% — cautiously delusional`
      : `${n}% — delulu is the solulu`;
};

$("deluluRange").onchange = () => {
  visit("lab");
  state.achievements.push("lab");
  save();
};

$("excuseBtn").onclick = () => {
  $("excuseText").textContent = random([
    "My social battery filed for bankruptcy.",
    "I was emotionally buffering.",
    " Mercury is in Gatorade. I cannot explain.",
    "My bed and I had an important meeting.",
    "I had to protect my peace and my snacks."
  ]);

  visit("lab");
};

$("dramaBtn").onclick = () => {
  $("dramaText").textContent = random([
    "THIS IS A HISTORICAL EVENT. CALL THE ARCHIVES.",
    "I need a fainting couch and a glass of water.",
    "The audacity has entered the building.",
    "Cue the rain, the violin, and my slow-motion exit."
  ]);

  visit("lab");
};

$("complimentBtn").onclick = () => {
  $("complimentText").textContent = random([
    "Compliment: Your presence is a whole comfort playlist. 💜",
    "Roast: You overthink like it's a full-time job. 🤡",
    "Compliment: You make ordinary moments feel special. ✨",
    "Roast: Your delulu has its own postal address."
  ]);

  visit("lab");
};

$("fortuneBtn").onclick = () => {
  $("fortuneText").textContent = random([
        "Someone's silence is about to tell you everything you need to know.",
    "An unexpected invitation may lead to a story worth remembering. Don't dismiss it too quickly.",
    "The thing you've been waiting for is taking its time. Thankfully, so are you.",
    "A familiar name may cross your path again. This time, you'll see things differently."
  ]);
    $("fortuneText").classList.remove("revealed");
  void $("fortuneText").offsetWidth;
  $("fortuneText").classList.add("revealed");

  visit("library");
  state.achievements.push("library");
  save();
};

$("courtBtn").onclick = () => {
  const verdict = $("courtText");

  verdict.classList.remove("revealed");
  void verdict.offsetWidth;

  verdict.textContent = random([
    "VERDICT: Not guilty. You were just being iconic.",
    "VERDICT: Guilty of entertaining nonsense. Sentence: log off.",
    "The court finds you innocent, but your screenshots are suspicious.",
    "Case dismissed. The judge needs a snack break."
  ]);

  verdict.classList.add("revealed");

  visit("library");
};

$("frogBtn").onclick = () => {
  const frog = $("frogText");

  frog.classList.remove("revealed");
  void frog.offsetWidth;

  frog.textContent = random([
    "RIBBIT. The tea is hot but your peace is hotter.",
    "The frog says: don't text them. Text your bestie.",
    "Ribbit: someone is watching your stories. Let them.",
    "The frog has no advice. Just vibes and damp skin."
  ]);

  frog.classList.add("revealed");

  visit("library");
};

$("universeBtn").onclick = () => {
  const universe = $("universeText");

  universe.classList.remove("revealed");
  void universe.offsetWidth;

  universe.textContent = random([
    "YES. But use your brain too.",
    "NO. Protect your peace.",
    "THE SIGNS ARE UNCLEAR. Ask again after a snack.",
    "MOST LIKELY. Stop asking the universe and take a step."
  ]);

  universe.classList.add("revealed");

  visit("library");
};

$("machineBtn").onclick = () => {
  const machine = $("machineText");

  machine.classList.remove("revealed");
  void machine.offsetWidth;

  machine.textContent = random([
    "🫶 LAMBING! You deserve softness today.",
    "👋 SAMPAL! Wake up, the standards are on the floor.",
    "💜 LAMBING! Virtual hug, no explanation needed.",
    "🎰 JACKPOT: Both. Sampal sa delusion, lambing sa sarili."
  ]);

  machine.classList.add("revealed");

  visit("library");
};

$("forbiddenBtn").onclick = () => {
  const lines = [
    "You pressed it. The frog has filed a complaint.",
    "The forbidden button has chosen you. Unfortunately.",
    "Achievement unlocked: Walang self-control. 💀",
    "The universe said 'behave' and you said 'no'."
  ];

  $("forbiddenText").textContent = random(lines);

  addBadge("forbidden");
  awardXP(5, "Forbidden discovery!");

  if (!state.discoveries.includes("star-surprise")) {
    state.discoveries.push("star-surprise");
  }

  save();
};

$("excuseBtn").addEventListener("click", () =>
  state.achievements.push("lab")
);

$("fortuneBtn").addEventListener("click", () =>
  state.achievements.push("library")
);

$("diaryForm").onsubmit = e => {
  e.preventDefault();

  const entry = {
    id: "entry_" + Date.now() + "_" +
      Math.random().toString(36).slice(2, 7),
    title: $("entryTitle").value.trim(),
    body: $("entryBody").value.trim(),
    mood: $("entryMood").value,
    type: $("entryType").value,
    favorite: false,
    date: new Date().toISOString()
  };

  if (!entry.title || !entry.body) return;

  state.entries.push(entry);

  state.journalEntries =
    state.entries.filter(x => x.type === "journal");

  state.letters =
    state.entries.filter(x => x.type === "letter");

  state.memories =
    state.entries.filter(x => x.type === "memory");

  addBadge("first_entry");

  if (state.entries.length >= 5) {
    state.achievements.push("five");
  }

  $("diaryForm").reset();

  awardXP(10, "Thought saved!");
};

$("diarySearch").oninput = renderDiary;

$("diaryList").onclick = e => {
  const b = e.target.closest("[data-entry]");

  if (!b) return;

  const item = state.entries.find(x => x.id === b.dataset.id);

  if (!item) return;

  if (b.dataset.entry === "delete") {
    if (confirm("Delete this entry?")) {
      state.entries = state.entries.filter(x => x.id !== item.id);
    }
  }

  if (b.dataset.entry === "fav") {
    item.favorite = !item.favorite;

    if (item.favorite) {
      addBadge("first_favorite");
    }
  }

  if (b.dataset.entry === "edit") {
    const title = prompt("Edit title:", item.title);

    if (title === null) return;

    const body = prompt("Edit your thoughts:", item.body);

    if (body === null) return;

    item.title = title;
    item.body = body;
  }

  state.journalEntries =
    state.entries.filter(x => x.type === "journal");

  state.letters =
    state.entries.filter(x => x.type === "letter");

  state.memories =
    state.entries.filter(x => x.type === "memory");

  save();
};

/* The old local-only Hangout form and daily-question handlers are retired.
   The shared Kindness Wall is managed by kindness.js, so script.js must not
   attach a competing local-only handler to its button. */

// One equipment handler for every slot. Keep this on the equipment panel so
// rerendering the options cannot trigger a second competing document handler.
$("equipmentOptions").onchange = e => {
  const select = e.target.closest("[data-equip-slot]");
  if (!select) return;
  const slot = select.dataset.equipSlot;
  const categories = { title:"Titles", avatar:"Avatars", accessory:"Avatar Accessories", frame:"Frames", aura:"Auras", badge:"Badges", cardTheme:"Card Themes" };
  const expectedCategory = categories[slot];
  if (!expectedCategory) return;
  const itemId = select.value;
  const item = itemId ? shopItems.find(entry =>
    entry.id === itemId &&
    entry.category === expectedCategory &&
    (state.ownedItems.includes(entry.id) || entry.free === true)
  ) : null;
  if (itemId && !item) {
    select.value = state.equippedItems?.[slot] || "";
    toast("You need to own this accessory before equipping it.");
    return;
  }
  state.equippedItems = { ...(state.equippedItems || {}) };
  if (itemId) state.equippedItems[slot] = itemId;
  else delete state.equippedItems[slot];
  save();
  renderEquipmentOptions();
  void syncAppliedStudioLook();
  toast(item ? item.name + " equipped! ✨" : "Equipment updated.");
};

$("shopFilters").onclick = e => {
  const button = e.target.closest("[data-shop-filter]");
  if (!button) return;
  shopFilter = button.dataset.shopFilter;
  renderShop();
};

// Shop claim buttons receive direct handlers when each card is rendered above.

$("collectionSets").addEventListener("click", e => {
  const button = e.target.closest("[data-claim-set]");
  if (!button) return;
  const set = shopSets.find(item => item.id === button.dataset.claimSet);
  if (!set || state.completedCollections.includes(set.id) || !set.items.every(id => state.ownedItems.includes(id))) return;
  state.completedCollections.push(set.id);
  state.stars += set.rewardStars;
  addBadge(set.badgeReward);
  if (set.rewardXP) awardXP(set.rewardXP, set.name + " completed!");
  else save();
  toast(`${set.name} completed! +${set.rewardStars} stars${set.rewardXP ? " · +" + set.rewardXP + " XP" : ""} and a collector badge! ✨`);
});

$("themeOptions").onclick = e => {
  const b = e.target.closest("[data-theme]");

  if (!b) return;

  state.theme = b.dataset.theme;

  save();
  toast("Theme updated! 💜");
};

$("exportBtn").onclick = () => {
  const payload = {
    app: "Bading Tambayan 4.2",
    exportedAt: new Date().toISOString(),
    data: state
  };

  const blob = new Blob(
    [JSON.stringify(payload, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download =
    `bading-tambayan-backup-${new Date().toISOString().slice(0, 10)}.json`;

  document.body.appendChild(a);
  a.click();
  a.remove();

  URL.revokeObjectURL(url);

  $("backupStatus").textContent =
    "Backup exported! Keep the .json file somewhere safe.";

  toast("Your backup is ready! 💾");
};

$("importFile").onchange = async e => {
  const file = e.target.files[0];

  if (!file) return;

  try {
    const parsed = safeParse(await file.text());
    const data = parsed?.data || parsed;

    if (
      !data ||
      typeof data !== "object" ||
      !Array.isArray(data.entries)
    ) {
      throw new Error("Invalid backup");
    }

    if (!confirm(
      "Importing will replace this device's current progress and, while signed in, sync the imported save to your account on other devices. Export a backup first. Continue?"
    )) {
      return;
    }

    state = normalize(data);

    save();

    $("backupStatus").textContent =
      "Backup imported successfully!";

    toast("Progress restored! 💜");

  } catch (err) {
    $("backupStatus").textContent =
      "That file doesn't look like a valid Bading Tambayan backup.";

    toast("Import failed. Please choose a valid JSON backup.");
  }

  e.target.value = "";
};

$("resetBtn").onclick = () => {
  if (!confirm(
    "This will erase all progress for this account on this device and sync the reset to your account in the cloud. Other devices will receive the reset too. This cannot be undone unless you have a backup. Continue?"
  )) {
    return;
  }

  state = defaultState();

  save();

  $("backupStatus").textContent = "Local progress reset.";

  toast("Fresh start. Ingat, sis.");
};

function initialMigrate() {
  if (!state.visited.length && state.discoveries.length) {
    state.visited = state.discoveries.filter(x =>
      [
        "arcade",
        "comfort",
        "lab",
        "library",
        "confession",
        "community"
      ].includes(x)
    );
  }
}


// CHAOS ARCADE — expanded banks and harder repeatable rounds.
wyr.push(
["Would you rather lose every message you sent for a year or publish every unsent draft?","Lose sent messages","Publish every draft"],
["Would you rather know exactly when someone lies or know why they lie?","Know when","Know why"],
["Would you rather pause time for 10 seconds or rewind it for 10 seconds?","Pause","Rewind"],
["Would you rather have perfect memory or perfect focus?","Perfect memory","Perfect focus"],
["Would you rather solve a 100-piece mystery with one clue or a 10-piece mystery with misleading clues?","One clue","Misleading clues"],
["Would you rather detect every pattern or remember every detail?","Detect patterns","Remember details"],
["Would you rather explore the deepest ocean or outer space for a year?","Ocean","Outer space"],
["Would you rather face one difficult truth now or five small surprises later?","One truth","Five surprises"],
["Would you rather always arrive 20 minutes early or 10 minutes late?","Early","Late"],
["Would you rather be famous for something you made or respected for something you did?","Something I made","Something I did"]
);
scrambleWords.push("OBSERVATORY","CONTRADICTION","LABYRINTH","CONSTELLATION","ARCHIPELAGO","PHOTOGRAPHY","PERSEVERANCE","METAMORPHOSIS","PARADOX","EQUILIBRIUM","REFLECTION","BLUEPRINT","DISCOVERY","ATMOSPHERE","ENIGMATIC","HYPOTHESIS");
emojiPuzzles.push(
{clue:"🧠 + 🌪️",answer:"brainstorm"},{clue:"⏰ + 💣",answer:"time bomb"},{clue:"📚 + 🐛",answer:"bookworm"},
{clue:"🌙 + 💡",answer:"moonlight"},{clue:"🕵️ + 🔍",answer:"private eye"},{clue:"🌧️ + 🧥",answer:"raincoat"},
{clue:"🎭 + 🎬",answer:"drama queen"},{clue:"🗝️ + 🧩",answer:"key piece"},{clue:"🌊 + 🐴",answer:"seahorse"},
{clue:"🔥 + 🪨",answer:"firestone"},{clue:"🐝 + 🏠",answer:"beehive"},{clue:"🌍 + 🏃",answer:"world tour"}
);
colorSets.push(["red","cyan","purple","yellow","green","orange"],["blue","green","red","purple","orange","yellow","cyan"],["orange","blue","yellow","green","purple","red","cyan","orange"]);
$("guessInput").min="1"; $("guessInput").max="50"; $("guessInput").placeholder="1–50 · 7 tries";
$("guessBtn").onclick=()=>{
 const input=$("guessInput"), n=Number(input.value);
 if(!input.dataset.target){input.dataset.target=String(Math.ceil(Math.random()*50));input.dataset.attempts="0";}
 const target=Number(input.dataset.target);
 if(!Number.isInteger(n)||n<1||n>50){$("guessResult").textContent="Choose a whole number from 1 to 50.";return;}
 const tries=Number(input.dataset.attempts||0)+1;input.dataset.attempts=String(tries);
 if(n===target){$("guessResult").textContent="Correct! You cracked it in "+tries+" attempts. 🎉";input.dataset.target="";input.dataset.attempts="";played();}
 else if(tries>=7){$("guessResult").textContent="Out of tries! The number was "+target+". Start a fresh round.";input.dataset.target="";input.dataset.attempts="";}
 else $("guessResult").textContent=(n<target?"Higher":"Lower")+" · "+(7-tries)+" tries left.";
};
const memoryModes = {
 easy: { label: "COZY", pairs: 6, columns: 3 },
 classic: { label: "CLASSIC", pairs: 8, columns: 4 },
 expert: { label: "EXPERT", pairs: 10, columns: 5 }
};
const memoryIconPool = ["🌙","💜","🐸","⭐","🦋","🍓","🪩","🌷","🧿","🍀","🪻","🍄","🦊","🌈","🍒","🐝"];
let memoryMode = "classic";
let memoryMoves = 0;
let memoryStartedAt = 0;
let memoryClock = null;
let memoryLocked = false;
let memoryMismatchTimer = null;
let memoryBestByMode = { easy: null, classic: null, expert: null };
function memoryFormatTime(seconds) {
 const mins = Math.floor(seconds / 60);
 return mins + ":" + String(seconds % 60).padStart(2, "0");
}
function memoryUpdateStats() {
 const elapsed = memoryStartedAt ? Math.floor((Date.now() - memoryStartedAt) / 1000) : 0;
 $("memoryMoves").textContent = String(memoryMoves);
 $("memoryTime").textContent = memoryFormatTime(elapsed);
 $("memoryBest").textContent = memoryBestByMode[memoryMode] == null ? "—" : memoryBestByMode[memoryMode] + " moves";
 $("memoryMeta").textContent = memoryModes[memoryMode].label + " · " + memoryMatches + " / " + memoryModes[memoryMode].pairs + " PAIRS";
}
function memoryStartClock() {
 if (memoryClock || memoryStartedAt) return;
 memoryStartedAt = Date.now();
 memoryClock = window.setInterval(memoryUpdateStats, 1000);
 memoryUpdateStats();
}
function setupMemory() {
 if (memoryMismatchTimer) window.clearTimeout(memoryMismatchTimer);
 if (memoryClock) window.clearInterval(memoryClock);
 memoryMismatchTimer = null;
 memoryClock = null;
 memoryLocked = false;
 memoryMode = $("memoryMode").value;
 const mode = memoryModes[memoryMode];
 const icons = memoryIconPool.slice(0, mode.pairs);
 memoryCards = [...icons, ...icons].sort(() => Math.random() - 0.5);
 memoryOpen = [];
 memoryMatches = 0;
 memoryMoves = 0;
 memoryStartedAt = 0;
 const board = $("memoryBoard");
 board.style.gridTemplateColumns = "repeat(" + mode.columns + ", minmax(0, 1fr))";
 board.dataset.mode = memoryMode;
 board.innerHTML = memoryCards.map((_, i) =>
  '<button class="memory-card" type="button" data-card="' + i + '" aria-label="Card ' + (i + 1) + ', face down">?</button>'
 ).join("");
 $("memoryResult").textContent = "Flip two cards and find a matching pair.";
 memoryUpdateStats();
}
$("memoryBoard").onclick = e => {
 const b = e.target.closest("[data-card]");
 if (!b || b.disabled || memoryLocked || memoryOpen.length === 2) return;
 const i = Number(b.dataset.card);
 if (!Number.isInteger(i) || i < 0 || i >= memoryCards.length) return;
 memoryStartClock();
 b.textContent = memoryCards[i];
 b.setAttribute("aria-label", "Card " + (i + 1) + ", " + memoryCards[i]);
 b.disabled = true;
 memoryOpen.push({ i, b });
 if (memoryOpen.length !== 2) return;
 memoryMoves++;
 memoryUpdateStats();
 const [first, second] = memoryOpen;
 if (memoryCards[first.i] === memoryCards[second.i]) {
  [first, second].forEach(card => {
   card.b.classList.add("matched");
   card.b.setAttribute("aria-label", "Matched pair, " + memoryCards[card.i]);
  });
  memoryMatches++;
  memoryOpen = [];
  memoryUpdateStats();
  if (memoryMatches === memoryModes[memoryMode].pairs) {
   if (memoryClock) window.clearInterval(memoryClock);
   memoryClock = null;
   const elapsed = Math.floor((Date.now() - memoryStartedAt) / 1000);
   if (memoryBestByMode[memoryMode] == null || memoryMoves < memoryBestByMode[memoryMode]) {
    memoryBestByMode[memoryMode] = memoryMoves;
   }
   memoryUpdateStats();
   $("memoryResult").textContent = "Board cleared in " + memoryMoves + " moves and " + memoryFormatTime(elapsed) + "! Memory master! 🧠";
   played();
  } else {
   $("memoryResult").textContent = memoryMatches + " / " + memoryModes[memoryMode].pairs + " pairs found. Keep going!";
  }
 } else {
  memoryLocked = true;
  $("memoryResult").textContent = "Not a match — take another look.";
  memoryMismatchTimer = window.setTimeout(() => {
   [first, second].forEach(card => {
    card.b.textContent = "?";
    card.b.disabled = false;
    card.b.setAttribute("aria-label", "Card " + (card.i + 1) + ", face down");
   });
   memoryOpen = [];
   memoryLocked = false;
   memoryMismatchTimer = null;
   $("memoryResult").textContent = memoryMatches + " / " + memoryModes[memoryMode].pairs + " pairs found. Try again!";
  }, 700);
 }
};
$("memoryMode").onchange = setupMemory;
$("memoryReset").onclick = setupMemory;
var chaosMathRound=0;
function newMathQuestion(){
 const hard=chaosMathRound>=3, op=random(hard?["+","-","×","÷"]:["+","-","×"]);
 let a=Math.floor(Math.random()*(hard?70:12))+(hard?15:1), b=Math.floor(Math.random()*(hard?24:12))+(hard?2:1);
 if(op==="-"&&b>a)[a,b]=[b,a];
 if(op==="÷"){b=Math.floor(Math.random()*11)+2;const q=Math.floor(Math.random()*12)+2;a=b*q;mathAnswer=q;}
 else if(op==="+")mathAnswer=a+b;else if(op==="-")mathAnswer=a-b;else mathAnswer=a*b;
 $("mathQuestion").textContent=String(a)+" "+op+" "+b+" = ?";$("mathInput").value="";
 $("mathResult").textContent=hard?"ADVANCED ROUND · Exact division is included.":"Warm-up · Three correct answers unlock advanced math.";
}
$("mathCheck").onclick=()=>{
 const value=$("mathInput").value.trim();if(!value){$("mathResult").textContent="Enter your answer first.";return;}
 if(Number(value)===mathAnswer){chaosMathRound++;$("mathResult").textContent="Correct! Round "+chaosMathRound+" cleared.";played();newMathQuestion();}
 else $("mathResult").textContent="Not quite. Check the operation and try again.";
};
higherAttempts=0;
function newHigherNumber(){
 higherAnswer=Math.floor(Math.random()*100)+1;higherFinished=false;higherAttempts=0;
 $("higherInput").min="1";$("higherInput").max="100";$("higherInput").placeholder="1–100 · 7 tries";$("higherInput").value="";
 $("higherResult").textContent="I'm thinking of a number from 1 to 100. You have 7 guesses.";
}
$("higherCheck").onclick=()=>{
 if(higherFinished){$("higherResult").textContent="Start a new round to play again.";return;}
 const input=$("higherInput"),v=Number(input.value);
 if(!input.value.trim()||!Number.isInteger(v)||v<1||v>100){$("higherResult").textContent="Enter a whole number from 1 to 100.";return;}
 higherAttempts++;
 if(v===higherAnswer){higherFinished=true;$("higherResult").textContent="Correct! Found in "+higherAttempts+" guesses. 🎉";played();}
 else if(higherAttempts>=7){higherFinished=true;$("higherResult").textContent="No guesses left. The number was "+higherAnswer+".";}
 else $("higherResult").textContent=(v<higherAnswer?"Higher":"Lower")+" · "+(7-higherAttempts)+" guesses left.";
};
$("higherNew").onclick=newHigherNumber;
const extraTruthDares=[
"Truth: Which tiny decision do you overthink most?","Dare: Describe your mood using only a movie title.",
"Truth: What harmless hill will you defend forever?","Dare: Give your future self a 10-word pep talk.",
"Truth: What are you secretly competitive about?","Dare: Invent a dramatic headline for your day.",
"Truth: What skill do you wish people noticed?","Dare: Make up a two-line theme song for your life.",
"Truth: What is your oddly specific pet peeve?","Dare: Name three things in your room as if they were suspects.",
"Truth: What compliment do you still remember?","Dare: Explain your favorite snack like a luxury product.",
"Truth: What topic can make you talk for an hour?","Dare: Create a slogan for your current life chapter."
];
$("promptBtn").onclick=()=>{$("promptResult").textContent=random(extraTruthDares);played();};
$("coinBtn").onclick=()=>{$("coinResult").textContent=random(["HEADS! 🪙","TAILS! 🪙","HEADS! Choose curiosity over assumption.","TAILS! Trust the evidence, not the first impression.","HEADS! Try a tiny, reversible experiment.","TAILS! A pause is also a decision."]);played();};
initialMigrate();
const initialMilestoneRewards = grantLevelMilestoneRewards();
if (initialMilestoneRewards.items.length || initialMilestoneRewards.badges.length) save();
else render();
newWyr();
setupMemory();

})();
