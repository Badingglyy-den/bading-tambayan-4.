(() => {
  "use strict";

  const ROOT_ID = "livingUniverseHub";
  const state = { client: null, user: null, events: [], discoveries: [], channel: null, ready: false };
  const $ = id => document.getElementById(id);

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

  function render() {
    const list = $("livingUniverseEvents");
    const total = $("livingUniverseDiscoveryCount");
    if (!list || !total) return;
    total.textContent = String(state.discoveries.length);

    list.replaceChildren();
    if (!state.user) {
      list.appendChild(make("p", "living-universe-empty", "Sign in to see the signals and discoveries waiting in your universe."));
      return;
    }

    const now = Date.now();
    const active = state.events.filter(event =>
      event.status === "active" &&
      new Date(event.starts_at).getTime() <= now &&
      new Date(event.ends_at).getTime() > now
    );
    const upcoming = state.events.filter(event =>
      event.status === "scheduled" &&
      new Date(event.starts_at).getTime() > now
    );

    if (!active.length && !upcoming.length) {
      const empty = make("div", "living-universe-empty");
      empty.appendChild(make("span", "living-universe-empty-icon", "✧"));
      empty.appendChild(make("strong", "", "The universe is quiet… for now."));
      empty.appendChild(make("p", "", "The signal scanner is awake. When a new event appears, it will show up here."));
      list.appendChild(empty);
      return;
    }

    active.forEach(event => {
      const card = make("article", "living-universe-event is-active");
      const top = make("div", "living-universe-event-top");
      top.appendChild(make("span", "living-universe-event-tag", "✦ LIVE SIGNAL"));
      top.appendChild(make("span", "living-universe-event-world", event.world_key ? event.world_key.replace(/[-_]/g, " ") : "Across the universe"));
      card.appendChild(top);
      card.appendChild(make("h3", "", event.title || "An unusual signal"));
      card.appendChild(make("p", "living-universe-event-summary", event.summary || "Something is changing in the Tambayanverse."));
      card.appendChild(make("small", "living-universe-event-time", "Ends " + dateLabel(event.ends_at)));
      const found = state.discoveries.filter(item => item.event_id === event.id).length;
      const discoveries = Array.isArray(event.payload?.discoveries) ? event.payload.discoveries.length : 0;
      if (discoveries) card.appendChild(make("div", "living-universe-event-progress", found + " of " + discoveries + " discoveries recorded"));
      list.appendChild(card);
    });

    upcoming.slice(0, 2).forEach(event => {
      const card = make("article", "living-universe-event is-upcoming");
      card.appendChild(make("span", "living-universe-event-tag", "◷ UPCOMING"));
      card.appendChild(make("h3", "", event.title || "A new signal"));
      card.appendChild(make("p", "living-universe-event-summary", event.summary || "Something is on its way."));
      card.appendChild(make("small", "living-universe-event-time", "Begins " + dateLabel(event.starts_at)));
      list.appendChild(card);
    });
  }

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
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => connect(0), { once: true });
  } else {
    connect(0);
  }
})();
