(() => {
  "use strict";

  const state = { client: null, user: null, events: [], discoveries: [], channel: null, ready: false };
  const $ = id => document.getElementById(id);
  let realmBubble = null;
  let realmIsOpen = false;
  let bubbleMoveTimer = null;
  let lastBubbleSpot = -1;

  function setStatus(message, mode) {
    const node = $("livingUniverseConnection");
    if (!node) return;
    node.textContent = message;
    node.dataset.state = mode || "quiet";
  }

  function dateLabel(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Time to be announced";
    return date.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  }

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function getEventBuckets() {
    const now = Date.now();
    return {
      active: state.events.filter(event =>
        event.status === "active" &&
        new Date(event.starts_at).getTime() <= now &&
        new Date(event.ends_at).getTime() > now
      ),
      upcoming: state.events.filter(event =>
        event.status === "scheduled" &&
        new Date(event.starts_at).getTime() > now
      )
    };
  }

  function bubbleOverlapsFixedUI(rect) {
    return [...document.querySelectorAll("body *")].some(node => {
      if (node === realmBubble || node.closest("#livingUniverseHub")) return false;
      const style = getComputedStyle(node);
      if (style.position !== "fixed" || style.visibility === "hidden" || style.display === "none" || Number(style.opacity) === 0) return false;
      const z = Number.parseInt(style.zIndex, 10);
      if (!Number.isFinite(z) || z < 10) return false;
      const other = node.getBoundingClientRect();
      if (!other.width || !other.height) return false;
      return rect.left < other.right + 10 && rect.right > other.left - 10 &&
        rect.top < other.bottom + 10 && rect.bottom > other.top - 10;
    });
  }

  function moveRealmBubble() {
    if (!realmBubble || realmIsOpen || document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const mobile = window.innerWidth <= 600;
    const edge = 14;
    const spots = mobile ? [
      { left: edge, top: 108 },
      { right: edge, top: 108 },
      { left: edge, bottom: 104 },
      { right: edge, bottom: 104 },
      { left: edge, top: Math.round(window.innerHeight * 0.36) },
      { right: edge, top: Math.round(window.innerHeight * 0.36) }
    ] : [
      { left: 20, top: 112 },
      { right: 20, top: 112 },
      { left: 20, bottom: 24 },
      { right: 20, bottom: 24 },
      { left: 20, top: Math.round(window.innerHeight * 0.43) },
      { right: 20, top: Math.round(window.innerHeight * 0.43) }
    ];
    const order = spots.map((_, index) => index).filter(index => index !== lastBubbleSpot)
      .sort(() => Math.random() - 0.5);
    for (const index of order) {
      const spot = spots[index];
      for (const side of ["left", "right", "top", "bottom"]) realmBubble.style[side] = "auto";
      Object.entries(spot).forEach(([key, value]) => {
        realmBubble.style[key] = typeof value === "number" ? value + "px" : value;
      });
      const rect = realmBubble.getBoundingClientRect();
      const withinScreen = rect.left >= 6 && rect.top >= 6 &&
        rect.right <= window.innerWidth - 6 && rect.bottom <= window.innerHeight - 6;
      if (withinScreen && !bubbleOverlapsFixedUI(rect)) {
        lastBubbleSpot = index;
        return;
      }
    }
    for (const side of ["left", "right", "top", "bottom"]) realmBubble.style[side] = "";
  }

  function scheduleBubbleMove(delay) {
    window.clearTimeout(bubbleMoveTimer);
    bubbleMoveTimer = window.setTimeout(() => {
      moveRealmBubble();
      scheduleBubbleMove(75000 + Math.floor(Math.random() * 60000));
    }, delay);
  }

  function ensureRealmBubble() {
    if (realmBubble || !document.body) return;
    realmBubble = make("button", "secret-realm-bubble");
    realmBubble.type = "button";
    realmBubble.setAttribute("aria-controls", "livingUniverseHub");
    realmBubble.setAttribute("aria-expanded", "false");
    realmBubble.innerHTML = '<span class="secret-realm-bubble-orb" aria-hidden="true">✧</span><span class="secret-realm-bubble-copy"><strong>Secret Realm</strong><small id="secretRealmBubbleMessage">A little surprise may be waiting</small></span><span class="secret-realm-bubble-spark" aria-hidden="true">✦</span>';
    realmBubble.addEventListener("click", openRealm);
    document.body.appendChild(realmBubble);
    scheduleBubbleMove(9000);
  }

  function openRealm() {
    const hub = $("livingUniverseHub");
    if (!hub) return;
    realmIsOpen = true;
    window.clearTimeout(bubbleMoveTimer);
    hub.hidden = false;
    hub.classList.add("is-open");
    realmBubble?.setAttribute("aria-expanded", "true");
    document.body.classList.add("secret-realm-open");
    $("livingUniverseClose")?.focus({ preventScroll: true });
  }

  function closeRealm() {
    const hub = $("livingUniverseHub");
    if (!hub) return;
    realmIsOpen = false;
    hub.classList.remove("is-open");
    hub.hidden = true;
    realmBubble?.setAttribute("aria-expanded", "false");
    document.body.classList.remove("secret-realm-open");
    realmBubble?.focus({ preventScroll: true });
    scheduleBubbleMove(18000);
  }

  function updateBubble(active, upcoming) {
    ensureRealmBubble();
    const message = $("secretRealmBubbleMessage");
    if (!message) return;
    if (active.length) {
      message.textContent = active.length === 1 ? "A secret is waiting inside" : active.length + " surprises are waiting";
      realmBubble?.classList.add("has-live-event");
    } else if (upcoming.length) {
      message.textContent = "Something special is on its way";
      realmBubble?.classList.remove("has-live-event");
    } else {
      const teasers = [
        "Your daily dose of mystery",
        "A little surprise may appear today",
        "There may be something hidden nearby",
        "Check back for the next secret"
      ];
      const day = Math.floor(Date.now() / 86400000);
      message.textContent = teasers[((day % teasers.length) + teasers.length) % teasers.length];
      realmBubble?.classList.remove("has-live-event");
    }
  }

  function render() {
    const list = $("livingUniverseEvents");
    const total = $("livingUniverseDiscoveryCount");
    if (!list || !total) return;
    total.textContent = String(state.discoveries.length);
    const { active, upcoming } = getEventBuckets();
    updateBubble(active, upcoming);

    list.replaceChildren();
    if (!state.user) {
      list.appendChild(make("p", "living-universe-empty", "Sign in to explore the secrets and discoveries waiting in your universe."));
      return;
    }

    if (!active.length && !upcoming.length) {
      const empty = make("div", "living-universe-empty secret-realm-quiet");
      empty.appendChild(make("span", "living-universe-empty-icon", "✧"));
      empty.appendChild(make("strong", "", "The Realm is quiet… but never empty."));
      empty.appendChild(make("p", "", "No limited-time event is active right now. Check back for a new mystery, a hidden visitor, or a temporary doorway. The Realm changes as new events are released."));
      list.appendChild(empty);
      return;
    }

    active.forEach(event => {
      const card = make("article", "living-universe-event is-active");
      const top = make("div", "living-universe-event-top");
      top.appendChild(make("span", "living-universe-event-tag", "✦ LIVE NOW"));
      top.appendChild(make("span", "living-universe-event-world", event.world_key ? event.world_key.replace(/[-_]/g, " ") : "Across the universe"));
      card.appendChild(top);
      card.appendChild(make("h3", "", event.title || "An unusual signal"));
      card.appendChild(make("p", "living-universe-event-summary", event.summary || "Something is changing in the Tambayanverse."));
      card.appendChild(make("small", "living-universe-event-time", "Until " + dateLabel(event.ends_at)));
      const found = state.discoveries.filter(item => item.event_id === event.id).length;
      const discoveries = Array.isArray(event.payload?.discoveries) ? event.payload.discoveries.length : 0;
      if (discoveries) card.appendChild(make("div", "living-universe-event-progress", found + " of " + discoveries + " discoveries recorded"));
      list.appendChild(card);
    });

    upcoming.slice(0, 4).forEach(event => {
      const card = make("article", "living-universe-event is-upcoming");
      card.appendChild(make("span", "living-universe-event-tag", "◷ COMING SOON"));
      card.appendChild(make("h3", "", event.title || "A new surprise"));
      card.appendChild(make("p", "living-universe-event-summary", event.summary || "Something is on its way."));
      card.appendChild(make("small", "living-universe-event-time", "Opens " + dateLabel(event.starts_at)));
      list.appendChild(card);
    });
  }

  $("livingUniverseClose")?.addEventListener("click", closeRealm);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && realmIsOpen) closeRealm();
  });

  async function refresh() {
    if (!state.client || !state.user) {
      state.events = [];
      state.discoveries = [];
      render();
      return [];
    }

    const now = new Date().toISOString();
    const { data, error } = await state.client
      .from("bt_world_events")
      .select("id,slug,title,summary,world_key,event_kind,status,starts_at,ends_at,payload")
      .in("status", ["scheduled", "active"])
      .gt("ends_at", now)
      .order("starts_at", { ascending: true })
      .limit(12);

    if (error) {
      console.warn("[Living Universe] Event refresh failed:", error);
      setStatus("Signal scanner unavailable", "error");
      return state.events;
    }

    state.events = Array.isArray(data) ? data : [];
    const ids = state.events.map(event => event.id);
    if (ids.length) {
      const result = await state.client
        .from("bt_world_event_discoveries")
        .select("event_id,discovery_key")
        .eq("user_id", state.user.id)
        .in("event_id", ids);
      if (result.error) {
        console.warn("[Living Universe] Discovery refresh failed:", result.error);
      } else {
        state.discoveries = Array.isArray(result.data) ? result.data : [];
      }
    } else {
      state.discoveries = [];
    }

    setStatus("Signal scanner online", "ready");
    render();
    window.dispatchEvent(new CustomEvent("bt:living-universe-updated", {
      detail: { events: state.events.length, discoveries: state.discoveries.length }
    }));
    return state.events.slice();
  }

  async function recordDiscovery(eventId, discoveryKey, metadata) {
    if (!state.client || !state.user) throw new Error("Sign in before recording a discovery.");
    const event = state.events.find(item => item.id === eventId);
    if (!event || event.status !== "active" ||
        new Date(event.starts_at).getTime() > Date.now() ||
        new Date(event.ends_at).getTime() <= Date.now()) {
      throw new Error("This event is not active.");
    }
    const definitions = Array.isArray(event.payload?.discoveries) ? event.payload.discoveries : [];
    if (!definitions.some(item => item && item.key === discoveryKey)) {
      throw new Error("That discovery is not part of this event.");
    }

    const { error } = await state.client.from("bt_world_event_discoveries").upsert({
      event_id: eventId,
      user_id: state.user.id,
      discovery_key: discoveryKey,
      metadata: metadata && typeof metadata === "object" ? metadata : {}
    }, { onConflict: "event_id,user_id,discovery_key", ignoreDuplicates: true });

    if (error) throw error;
    await refresh();
    window.dispatchEvent(new CustomEvent("bt:living-universe-discovery", {
      detail: { eventId, discoveryKey }
    }));
    return true;
  }

  function clearRealtime() {
    if (state.channel && state.client) state.client.removeChannel(state.channel);
    state.channel = null;
  }

  function attachRealtime() {
    clearRealtime();
    if (!state.client || !state.user) return;
    state.channel = state.client.channel("bt-living-universe-" + state.user.id)
      .on("postgres_changes", { event: "*", schema: "public", table: "bt_world_events" }, () => refresh())
      .on("postgres_changes", {
        event: "*", schema: "public", table: "bt_world_event_discoveries",
        filter: "user_id=eq." + state.user.id
      }, () => refresh())
      .subscribe();
  }

  async function setUser(user) {
    const changed = state.user?.id !== user?.id;
    state.user = user || null;
    if (changed) {
      state.events = [];
      state.discoveries = [];
      clearRealtime();
    }
    if (!state.user) {
      setStatus("Waiting for your next visit", "quiet");
      render();
      return;
    }
    if (changed) attachRealtime();
    await refresh();
  }

  async function connect(attempt) {
    const client = window.tambayanSupabaseClient;
    if (!client || !client.auth) {
      if (attempt < 50) return window.setTimeout(() => connect(attempt + 1), 400);
      setStatus("Waiting for account connection", "quiet");
      return;
    }

    state.client = client;
    try {
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      await setUser(data.session?.user || null);
      client.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user || null).catch(error => console.warn("[Living Universe] Account refresh failed:", error));
      });
      state.ready = true;
    } catch (error) {
      console.warn("[Living Universe] Connection failed:", error);
      setStatus("Could not connect to the signal scanner", "error");
    }
  }

  window.BTLivingUniverse = Object.freeze({
    refresh,
    getActiveEvents() {
      const now = Date.now();
      return state.events.filter(event => event.status === "active" &&
        new Date(event.starts_at).getTime() <= now &&
        new Date(event.ends_at).getTime() > now).map(event => ({ ...event }));
    },
    getDiscoveries() { return state.discoveries.map(item => ({ ...item })); },
    recordDiscovery
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && state.user) refresh();
  });
  window.addEventListener("focus", () => { if (state.user) refresh(); });
  ensureRealmBubble();
  const hub = $("livingUniverseHub");
  if (hub) hub.hidden = true;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => connect(0), { once: true });
  } else {
    connect(0);
  }
})();
