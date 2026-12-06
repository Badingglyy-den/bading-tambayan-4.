(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  let client = null, user = null, channel = null, rows = [], open = false;
  let authSyncQueue = Promise.resolve();

  const style = document.createElement("style");
  style.textContent = [
    ".bt-notif-launcher{position:relative;display:inline-flex;align-items:center;gap:7px;border:1px solid rgba(190,160,235,.28);border-radius:13px;padding:9px 12px;background:rgba(93,65,130,.16);color:inherit;font:inherit;font-weight:800;cursor:pointer}",
    ".bt-notif-launcher .bt-notif-count{display:none;min-width:18px;height:18px;padding:0 5px;border-radius:99px;background:#ed5c91;color:#fff;font-size:11px;line-height:18px;text-align:center}",
    ".bt-notif-launcher .bt-notif-count.show{display:inline-block}",
    ".bt-notif-panel{position:fixed;z-index:10050;top:76px;right:12px;width:min(390px,calc(100vw - 24px));max-height:min(72vh,620px);display:none;flex-direction:column;overflow:hidden;border:1px solid rgba(190,160,235,.35);border-radius:18px;background:#17112b;color:#f8f2ff;box-shadow:0 18px 55px rgba(0,0,0,.42)}",
    ".bt-notif-panel.open{display:flex}",
    ".bt-notif-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:15px 16px;border-bottom:1px solid rgba(220,190,255,.15)}",
    ".bt-notif-head strong{font-size:16px}.bt-notif-head button{border:0;background:transparent;color:#d9baff;font-weight:800;cursor:pointer}",
    ".bt-notif-list{overflow:auto;padding:7px}",
    ".bt-notif-item{display:block;width:100%;padding:12px;border:0;border-radius:12px;background:transparent;color:inherit;text-align:left;cursor:pointer}",
    ".bt-notif-item:hover{background:rgba(180,130,255,.12)}.bt-notif-item.unread{background:rgba(157,108,226,.14)}",
    ".bt-notif-item strong{display:block;font-size:13px;line-height:1.35}.bt-notif-item p{margin:4px 0;color:#d3c8e2;font-size:12px;line-height:1.45}",
    ".bt-notif-item small{color:#a99bbd;font-size:10px}.bt-notif-empty{padding:28px 15px;text-align:center;color:#c6b7d9;font-size:13px}",
    ".bt-notif-actor{display:flex;align-items:center;gap:8px;margin:0 0 6px;color:#e8dcfa;font-size:11px;font-weight:800}.bt-notif-actor-avatar{width:27px;height:27px;flex:0 0 27px;display:grid;place-items:center;overflow:hidden;border-radius:50%;background:rgba(190,160,235,.2);font-size:15px}.bt-notif-actor-avatar img{width:100%;height:100%;object-fit:cover}",
    ".bt-notif-dot{display:inline-block;width:7px;height:7px;margin-right:6px;border-radius:50%;background:#f07db0;vertical-align:middle}",
    ".bt-notification-focus{outline:3px solid rgba(238,151,204,.9)!important;box-shadow:0 0 0 7px rgba(238,151,204,.18)!important;transition:box-shadow .25s ease}",
    "@media(max-width:600px){.bt-notif-panel{top:66px;right:8px;width:calc(100vw - 16px);max-height:70vh}.bt-notif-launcher{padding:8px 9px}.bt-notif-label{display:none}}"
  ].join("");
  document.head.appendChild(style);

  function relativeTime(value) {
    const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
    if (seconds < 60) return "Just now";
    if (seconds < 3600) return Math.floor(seconds / 60) + "m ago";
    if (seconds < 86400) return Math.floor(seconds / 3600) + "h ago";
    if (seconds < 604800) return Math.floor(seconds / 86400) + "d ago";
    return new Date(value).toLocaleDateString();
  }
  function unreadCount() { return rows.filter(row => !row.read_at).length; }
  function paintCount() {
    const count = $("btNotifCount");
    if (!count) return;
    const n = unreadCount();
    count.textContent = n > 99 ? "99+" : String(n);
    count.classList.toggle("show", n > 0);
    $("btNotificationsLauncher")?.setAttribute("aria-label", n ? "Notifications, " + n + " unread" : "Notifications");
  }
  function render() {
    const list = $("btNotifList");
    if (!list) return;
    list.replaceChildren();
    if (!user) {
      const empty = document.createElement("div");
      empty.className = "bt-notif-empty";
      empty.textContent = "Sign in to see your notifications.";
      list.appendChild(empty); paintCount(); return;
    }
    if (!rows.length) {
      const empty = document.createElement("div");
      empty.className = "bt-notif-empty";
      empty.textContent = "You're all caught up. No notifications yet. 💜";
      list.appendChild(empty); paintCount(); return;
    }
    rows.forEach(row => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "bt-notif-item" + (row.read_at ? "" : " unread");
      const actor = document.createElement("div");
      actor.className = "bt-notif-actor";
      const actorAvatar = document.createElement("span");
      actorAvatar.className = "bt-notif-actor-avatar";
      if (row.actor_photo_url) {
        const image = document.createElement("img");
        image.src = row.actor_photo_url;
        image.alt = "";
        actorAvatar.appendChild(image);
      } else actorAvatar.textContent = row.actor_avatar || "💜";
      const actorName = document.createElement("span");
      actorName.textContent = row.actor_display_name || row.actor_name || "A tambay friend";
      actor.append(actorAvatar, actorName);
      const heading = document.createElement("strong");
      heading.textContent = (row.read_at ? "" : "● ") + (row.title || "Bading Tambayan");
      const body = document.createElement("p");
      body.textContent = row.body || "";
      const time = document.createElement("small");
      time.textContent = relativeTime(row.created_at);
      item.append(actor, heading, body, time);
      item.addEventListener("click", () => openNotification(row));
      list.appendChild(item);
    });
    paintCount();
  }
  async function load() {
    if (!client || !user) { rows = []; render(); return; }
    // The homepage Alerts center is reserved for Public Tambayan activity.
    // Main-profile DM notifications stay in the separate DM inbox and never
    // appear in this list or affect its unread badge.
    const { data, error } = await client.from("notifications")
      .select("id,actor_id,actor_name,type,entity_type,entity_id,title,body,target_url,read_at,created_at")
      .eq("recipient_id", user.id)
      .not("type", "in", "(feedback_update)")
      .order("created_at", { ascending: false }).limit(60);
    if (error) { console.warn("Public Tambayan alerts could not load:", error); return; }
    rows = data || [];
    await hydrateActorProfiles();
    render();
  }
  async function hydrateActorProfiles() {
    if (!client || !user || !rows.length) return;
    const actorIds = [...new Set(rows.map(row => row.actor_id).filter(Boolean))];
    if (!actorIds.length) return;
    const dmActorIds = [...new Set(rows
      .filter(row => row.type === "dm_message" || row.type === "dm_reaction")
      .map(row => row.actor_id).filter(Boolean))];
    const [mainResult, communityResult, chatResult] = await Promise.all([
      dmActorIds.length
        ? client.from("profiles").select("user_id,display_name,avatar,photo_url").in("user_id", dmActorIds)
        : Promise.resolve({ data: [], error: null }),
      client.from("community_members").select("user_id,display_name,avatar").in("user_id", actorIds),
      client.from("chat_profiles").select("user_id,display_name,avatar").in("user_id", actorIds)
    ]);
    if (mainResult.error) console.warn("Could not load main profiles for DM alerts:", mainResult.error);
    if (communityResult.error) console.warn("Could not load Public Tambayan profiles:", communityResult.error);
    if (chatResult.error) console.warn("Could not load fallback chat profiles:", chatResult.error);

    const mainById = new Map((mainResult.data || []).map(profile => [profile.user_id, profile]));
    const socialById = new Map();
    for (const profile of chatResult.data || []) socialById.set(profile.user_id, profile);
    for (const profile of communityResult.data || []) socialById.set(profile.user_id, profile);

    rows = rows.map(row => {
      const isDm = row.type === "dm_message" || row.type === "dm_reaction";
      const profile = isDm ? mainById.get(row.actor_id) : socialById.get(row.actor_id);
      if (!profile) return row;
      const photoUrl = String(profile.photo_url || (/^https:\/\//i.test(String(profile.avatar || "")) ? profile.avatar : ""));
      const avatarValue = photoUrl ? "💜" : String(profile.avatar || "💜");
      return Object.assign({}, row, {
        actor_display_name: profile.display_name || row.actor_name || "A tambay friend",
        actor_avatar: avatarValue,
        actor_photo_url: photoUrl
      });
    });
  }
  async function markRead(id) {
    if (!client || !user) return;
    const stamp = new Date().toISOString();
    const { error } = await client.from("notifications").update({ read_at: stamp })
      .eq("id", id).eq("recipient_id", user.id).is("read_at", null);
    if (!error) rows = rows.map(row => row.id === id ? Object.assign({}, row, { read_at: stamp }) : row);
  }
  async function openNotification(row) {
    await markRead(row.id); render();

    // Older notification rows may still contain the generic Online Tambayan
    // URL. Resolve the destination from the message itself so old and new
    // alerts both open the originating room or private conversation.
    const dmTypes = ["dm_message", "dm_reaction"];
    const roomTypes = ["chat_message", "chat_reaction"];
    let destination = null;
    const messageId = String(row.entity_id || "");
    if (row.type === "room_join" && messageId) {
      destination = { key: "openRoom", id: messageId };
    }

    if (messageId && dmTypes.includes(row.type)) {
      const { data, error } = await client.from("dm_messages")
        .select("id,conversation_id").eq("id", messageId).maybeSingle();
      if (error) console.warn("Could not resolve DM notification destination:", error);
      if (data?.conversation_id) destination = { key: "openDm", id: data.conversation_id };
    } else if (messageId && roomTypes.includes(row.type)) {
      const { data, error } = await client.from("messages")
        .select("id,room_id").eq("id", messageId).maybeSingle();
      if (error) console.warn("Could not resolve chatroom notification destination:", error);
      if (data?.room_id) destination = { key: "openRoom", id: data.room_id };
    }

    let target;
    try { target = new URL(row.target_url || "./", location.href); }
    catch (_) { target = new URL("./", location.href); }
    const appBase = new URL("./", location.href);
    if (target.origin !== location.origin || !target.pathname.startsWith(appBase.pathname)) {
      // Community/feedback rows may contain the canonical live-site URL even
      // when the notification is opened from a preview installation.
      const canonicalOrigin = "https://badingglyy-den.github.io";
      const canonicalBasePath = "/bading-tambayan-4./";
      const isCanonicalAppLink =
        target.origin === canonicalOrigin && target.pathname.startsWith(canonicalBasePath);
      if (isCanonicalAppLink) {
        const mappedTarget = new URL(appBase.href);
        mappedTarget.search = target.search;
        mappedTarget.hash = target.hash;
        target = mappedTarget;
      } else {
        target = new URL(appBase.href);
      }
    }

    // Older room alerts may already contain openRoom even when the message
    // lookup is unavailable (for example, a deleted or no-longer-visible message).
    if (!destination && roomTypes.includes(row.type)) {
      const legacyRoomId = target.searchParams.get("openRoom");
      if (legacyRoomId) destination = { key: "openRoom", id: legacyRoomId };
    }

    // DM conversations are opened by the DM dock on the normal app view.
    // Do not route their page hash to Community/Online: that would also open
    // the Online Tambayan page behind the private conversation.
    if (dmTypes.includes(row.type)) {
      if (destination) {
        target.search = "";
        target.searchParams.set("openDm", String(destination.id));
        target.searchParams.set("openMessage", messageId);
      }
      // Keep an existing openDm query when message lookup is unavailable,
      // but remove the stale #community/online route from older DM alerts.
      target.hash = "";
    } else if (destination) {
      // Chatroom alerts open the standalone conversation page, not the Lounge.
      target.search = "";
      target.searchParams.set(destination.key, String(destination.id));
      if (roomTypes.includes(row.type) && messageId) {
        target.searchParams.set("openMessage", messageId);
      } else {
        target.searchParams.delete("openMessage");
      }
      target.hash = "chatroom/" + encodeURIComponent(String(destination.id));
    }
    location.href = target.href;
  }
  async function markAllRead() {
    if (!client || !user || !unreadCount()) return;
    const stamp = new Date().toISOString();
    const visibleIds = rows.map(row => row.id).filter(Boolean);
    if (!visibleIds.length) return;
    const { error } = await client.from("notifications").update({ read_at: stamp })
      .eq("recipient_id", user.id).in("id", visibleIds).is("read_at", null);
    if (error) { console.warn("Could not mark notifications read:", error); return; }
    rows = rows.map(row => row.read_at ? row : Object.assign({}, row, { read_at: stamp }));
    render();
  }
  const launcher = document.createElement("button");
  launcher.type = "button";
  launcher.id = "btNotificationsLauncher";
  launcher.className = "bt-notif-launcher";
  launcher.innerHTML = '<span aria-hidden="true">🔔</span><span class="bt-notif-label">Alerts</span><b class="bt-notif-count" id="btNotifCount">0</b>';
  launcher.setAttribute("aria-expanded", "false");
  launcher.setAttribute("aria-controls", "btNotifPanel");
  const actions = document.querySelector(".top-actions");
  const inbox = $("btDmLauncher");
  if (actions) actions.insertBefore(launcher, inbox || actions.firstChild);

  const panel = document.createElement("section");
  panel.id = "btNotifPanel";
  panel.className = "bt-notif-panel";
  panel.setAttribute("aria-label", "Notification center");
  panel.innerHTML = '<div class="bt-notif-head"><strong>Notifications</strong><button type="button" id="btNotifReadAll">Mark all read</button></div><div class="bt-notif-list" id="btNotifList"><div class="bt-notif-empty">Loading notifications…</div></div>';
  document.body.appendChild(panel);
  launcher.addEventListener("click", async event => {
    event.stopPropagation();
    open = !open;
    panel.classList.toggle("open", open);
    launcher.setAttribute("aria-expanded", String(open));
    if (open) await load();
  });
  panel.addEventListener("click", event => event.stopPropagation());
  document.addEventListener("click", () => {
    open = false; panel.classList.remove("open"); launcher.setAttribute("aria-expanded", "false");
  });
  $("btNotifReadAll").addEventListener("click", markAllRead);

  async function syncNotificationSession(session) {
    const nextUser = session?.user || null;
    const nextUserId = nextUser?.id || null;

    // Repeated INITIAL_SESSION / TOKEN_REFRESHED events for the same account
    // must not create a second channel with the same topic.
    if (user?.id === nextUserId && channel) {
      user = nextUser;
      return;
    }

    if (channel) {
      const oldChannel = channel;
      channel = null;
      try { await client.removeChannel(oldChannel); }
      catch (error) { console.warn("Could not replace the notifications listener:", error); }
    }

    user = nextUser;
    rows = [];
    render();
    if (!nextUserId) return;

    await load();
    if (user?.id !== nextUserId) return;

    const topic = "bt-notifications-" + nextUserId;
    // Recover from a stale channel left by an earlier script instance.
    const existing = client.getChannels?.().find(item => item.topic === "realtime:" + topic);
    if (existing) {
      await client.removeChannel(existing);
      if (channel === existing) channel = null;
    }

    const nextChannel = client.channel(topic)
      .on("postgres_changes", {
        event: "*", schema: "public", table: "notifications",
        filter: "recipient_id=eq." + nextUserId
      }, () => load())
      .subscribe((state, error) => {
        if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
          console.warn("Public Tambayan notification listener:", state, error || "");
        }
      });
    channel = nextChannel;
  }

  function queueNotificationSession(session) {
    authSyncQueue = authSyncQueue
      .then(() => syncNotificationSession(session))
      .catch(error => console.warn("Could not synchronize notification session:", error));
    return authSyncQueue;
  }

  async function attach() {
    if (!window.tambayanSupabaseClient) { setTimeout(attach, 300); return; }
    client = window.tambayanSupabaseClient;

    // Register first so an auth event cannot race the initial getSession call.
    client.auth.onAuthStateChange((_event, session) => {
      queueNotificationSession(session);
    });

    const { data, error } = await client.auth.getSession();
    if (error) console.warn("Could not read the notification session:", error);
    await queueNotificationSession(data?.session || null);

    const params = new URLSearchParams(location.search);
    const openedNotification = params.get("openNotificationId");
    if (openedNotification) {
      await markRead(openedNotification);
      await load();
      const cleanUrl = new URL(location.href);
      cleanUrl.searchParams.delete("openNotificationId");
      history.replaceState(history.state, "", cleanUrl.href);
    }
  }
  attach();

  // Called after the originating database action succeeds. The database trigger
  // creates the durable inbox row; this function only asks the server to push it.
  window.btPushActivityNotification = async function(type, entityType, entityId) {
    if (!client || !user || !entityId) return;
    try {
      let query = client.from("notifications").select("id")
        .eq("actor_id", user.id).eq("type", type).eq("entity_type", entityType)
        .order("created_at", { ascending: false }).limit(1);
      if (type === "feedback_update") query = query.like("entity_id", String(entityId) + ":%");
      else query = query.eq("entity_id", String(entityId));
      const { data, error } = await query.maybeSingle();
      if (error || !data?.id) return;
      let senderEndpoint = null;
      if ("serviceWorker" in navigator && "PushManager" in window) {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        senderEndpoint = subscription?.endpoint || null;
      }
      const { error: pushError } = await client.functions.invoke("send-activity-push", {
        body: { notification_id: data.id, sender_endpoint: senderEndpoint }
      });
      if (pushError) console.warn("Activity push request failed:", pushError);
    } catch (error) {
      console.warn("Activity push could not be requested:", error);
    }
  };

  window.addEventListener("beforeunload", () => {
    if (channel && client) client.removeChannel(channel);
  });
})();
