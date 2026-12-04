const CACHE_NAME = "bading-tambayan-shell-v114";
const APP_SHELL = ["./", "./index.html", "./manifest.webmanifest", "./app-icon.svg", "./app-icon.png", "./app-icon-192.png", "./apple-touch-icon.png"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key.startsWith("bading-tambayan-shell-") && key !== CACHE_NAME)
        .map(key => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Keep the latest page online-first; use its cached shell only when offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put("./index.html", copy));
        }
        return response;
      }).catch(() => caches.match("./index.html"))
    );
    return;
  }

  // Cache same-origin static assets only. Supabase and external services are untouched.
  if (/\.(?:css|js|svg|png|jpg|jpeg|webp|woff2?)$/i.test(url.pathname) ||
      url.pathname.endsWith("manifest.webmanifest")) {
    // Serve a previously downloaded asset immediately, while refreshing it
    // quietly in the background. A cache miss still waits for the network.
    // HTML navigation remains network-first above so deployments are discovered
    // promptly; query-string versioning on assets also gives new files new keys.
    const refreshPromise = caches.open(CACHE_NAME).then(cache =>
      fetch(request).then(response => {
        if (response && response.ok && response.type === "basic") {
          const copy = response.clone();
          return cache.put(request, copy).then(() => response);
        }
        return response;
      })
    ).catch(() => null);

    event.waitUntil(refreshPromise.then(() => {}));
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      return (await refreshPromise) || Response.error();
    })());
  }
});

// Keep a short, device-local message history so rapid messages in the same
// conversation can be displayed together in one Android Chrome notification.
function messageKeySafe(value) {
  return String(value).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80) || String(Date.now());
}

function openNotificationThreadDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("bt-notification-threads", 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("threads")) db.createObjectStore("threads");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open notification history"));
  });
}

async function appendNotificationMessage(payload, priorMessages = []) {
  const threadKey = payload.conversationId
    ? "dm:" + String(payload.conversationId)
    : payload.roomId ? "room:" + String(payload.roomId) : null;
  if (!threadKey) return null;

  const now = Date.now();
  const messageId = String(payload.messageId || now);
  const messageText = String(payload.body || "You have a new message.")
    .replace(/\s+/g, " ").slice(0, 180);
  const db = await openNotificationThreadDb();

  return new Promise((resolve, reject) => {
    let summary = null;
    const transaction = db.transaction("threads", "readwrite");
    const store = transaction.objectStore("threads");
    const request = store.get(threadKey);

    request.onsuccess = () => {
      // Merge IndexedDB history with the currently visible notification's
      // saved previews. This recovers the thread even if local storage was
      // cleared or a previous push completed before its DB write.
      const previous = [
        ...(Array.isArray(request.result) ? request.result : []),
        ...(Array.isArray(priorMessages) ? priorMessages : [])
      ];
      const byId = new Map();
      previous.forEach(item => {
        if (item && item.id && typeof item.at === "number" &&
            now - item.at <= 10 * 60 * 1000) byId.set(String(item.id), item);
      });
      if (!byId.has(messageId)) {
        byId.set(messageId, { id: messageId, text: messageText, at: now });
      }
      const bounded = Array.from(byId.values())
        .sort((a, b) => a.at - b.at)
        .slice(-30);
      store.put(bounded, threadKey);
      summary = { threadKey, messages: bounded, count: bounded.length };
    };

    transaction.oncomplete = () => {
      db.close();
      resolve(summary);
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error || new Error("Could not update notification history"));
    };
    transaction.onabort = () => {
      db.close();
      reject(transaction.error || new Error("Notification history update was aborted"));
    };
  });
}

async function clearNotificationThread(threadKey) {
  if (!threadKey) return;
  const db = await openNotificationThreadDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("threads", "readwrite");
    transaction.objectStore("threads").delete(threadKey);
    transaction.oncomplete = () => {
      db.close();
      resolve();
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error || new Error("Could not clear notification history"));
    };
    transaction.onabort = () => {
      db.close();
      reject(transaction.error || new Error("Notification history clear was aborted"));
    };
  });
}

self.addEventListener("push", event => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (_) {
    payload = { body: event.data?.text() || "You have a new chat message." };
  }

  const title = payload.title || "Bading Tambayan";
  const options = {
    body: payload.body || "You have a new message.",
    icon: "./app-icon.svg",
    badge: "./app-icon.svg",
    tag: payload.notificationId ? "tambayan-notification-" + payload.notificationId : (payload.eventId ? "tambayan-event-" + payload.eventId : (payload.messageId ? "tambayan-message-" + payload.messageId : (payload.roomId ? "tambayan-room-" + payload.roomId : "tambayan-chat"))),
    // Re-alert Android when a new private message replaces/updates a notification.
    renotify: true,
    silent: false,
    vibrate: [180, 100, 180],
    data: { roomId: payload.roomId || null, conversationId: payload.conversationId || null, messageId: payload.messageId || null, notificationId: payload.notificationId || null, url: payload.url || "./" }
  };

  // Chromium Android supports text actions; do not alter Apple/iOS notifications.
  const ua = self.navigator?.userAgent || "";
  const isAndroidChrome = /Android/i.test(ua) && /Chrome\/\d+/i.test(ua) &&
    !/EdgA|OPR|SamsungBrowser/i.test(ua);
  if (isAndroidChrome) {
    // Use one notification tag per conversation, for both DMs and chatrooms.
    if (payload.conversationId) options.tag = "bt-dm-" + payload.conversationId;
    else if (payload.roomId) options.tag = "tambayan-room-" + payload.roomId;
    options.timestamp = Date.now();
  }
  if (isAndroidChrome && payload.replyToken && payload.replyEndpoint) {
    options.actions = [{
      action: "reply",
      title: "Reply",
      type: "text",
      placeholder: "Write a reply..."
    }];
    options.data = Object.assign({}, options.data, {
      replyToken: payload.replyToken,
      replyEndpoint: payload.replyEndpoint
    });
  }

  event.waitUntil((async () => {
    if (!isAndroidChrome || (!payload.conversationId && !payload.roomId)) {
      await self.registration.showNotification(title, options);
      return;
    }

    // Keep the immediate alert separate until the old conversation notification
    // has been read. Reusing the thread tag here would erase its saved previews.
    const threadKey = payload.conversationId
      ? "dm:" + String(payload.conversationId)
      : "room:" + String(payload.roomId);
    const threadTag = options.tag;
    const messageId = String(payload.messageId || Date.now());
    const now = Date.now();
    const messageText = String(payload.body || "You have a new message.")
      .replace(/\s+/g, " ").slice(0, 180);
    const immediateTag = "bt-push-" + messageKeySafe(messageId);
    const immediateOptions = Object.assign({}, options, {
      tag: immediateTag,
      data: Object.assign({}, options.data, { threadKey })
    });

    // The user sees an alert immediately; no IndexedDB or notification lookup
    // is allowed to delay this first visible notification.
    await self.registration.showNotification(title, immediateOptions);

    let enhancementAllowed = true;
    let timeoutId;
    const enhancement = (async () => {
      let priorMessages = [];
      try {
        const existing = await self.registration.getNotifications({ tag: threadTag });
        priorMessages = existing.flatMap(notification =>
          Array.isArray(notification.data?.threadMessages)
            ? notification.data.threadMessages
            : []
        );
      } catch (error) {
        console.warn("Could not read the existing conversation notification:", error);
      }
      if (!enhancementAllowed) return;

      let thread = null;
      try {
        thread = await appendNotificationMessage(payload, priorMessages);
      } catch (storageError) {
        console.warn("Notification history storage unavailable; using visible notification history:", storageError);
        const byId = new Map(priorMessages
          .filter(item => item && item.id && typeof item.at === "number" &&
            now - item.at <= 10 * 60 * 1000)
          .map(item => [String(item.id), item]));
        if (!byId.has(messageId)) {
          byId.set(messageId, { id: messageId, text: messageText, at: now });
        }
        const messages = Array.from(byId.values())
          .sort((a, b) => a.at - b.at).slice(-30);
        thread = { threadKey, messages, count: messages.length };
      }
      if (!enhancementAllowed) return;

      if (!thread) thread = {
        threadKey,
        messages: [{ id: messageId, text: messageText, at: now }],
        count: 1
      };
      const visible = thread.messages.slice(-3);
      const earlierCount = Math.max(0, thread.count - visible.length);
      const groupedOptions = Object.assign({}, options, {
        tag: threadTag,
        renotify: false,
        timestamp: now,
        body: (earlierCount ? "+" + earlierCount + " earlier · " : "") +
          visible.map(item => item.text).join("  •  "),
        data: Object.assign({}, options.data, {
          threadKey,
          threadCount: thread.count,
          threadMessages: thread.messages,
          lastMessageAt: now
        })
      });
      if (thread.count > 1) groupedOptions.title = title + " · " + thread.count + " messages";

      // One canonical notification per conversation. Different conversation IDs
      // use different tags and therefore remain separate.
      await self.registration.showNotification(groupedOptions.title || title, groupedOptions);
      const temporary = await self.registration.getNotifications({ tag: immediateTag });
      temporary.forEach(notification => notification.close());
    })();

    // If optional history work stalls, still collapse the alert to the canonical
    // conversation tag after a short budget. This preserves one notification per
    // conversation, even when the local history database is unavailable.
    try {
      const result = await Promise.race([
        enhancement.then(() => "complete"),
        new Promise(resolve => {
          timeoutId = setTimeout(() => resolve("timeout"), 1200);
        })
      ]);
      if (timeoutId) clearTimeout(timeoutId);
      if (result === "timeout") {
        enhancementAllowed = false;
        const fallbackOptions = Object.assign({}, options, {
          tag: threadTag,
          renotify: false,
          timestamp: now,
          data: Object.assign({}, options.data, {
            threadKey,
            threadCount: 1,
            threadMessages: [{ id: messageId, text: messageText, at: now }],
            lastMessageAt: now
          })
        });
        await self.registration.showNotification(title, fallbackOptions);
        const temporary = await self.registration.getNotifications({ tag: immediateTag });
        temporary.forEach(notification => notification.close());
      }
    } catch (error) {
      if (timeoutId) clearTimeout(timeoutId);
      console.warn("Could not finalize grouped chat notification:", error);
    }
  })());
});

self.addEventListener("notificationclick", event => {
  event.notification.close();

  const data = event.notification.data || {};

  // Android Chrome returns typed text on the notificationclick event.
  // A failed/expired reply falls back to the exact DM or room.
  const replyText = typeof event.reply === "string" ? event.reply.trim() : "";
  if (event.action === "reply" && replyText && data.replyToken && data.replyEndpoint) {
    event.waitUntil((async () => {
      try {
        const endpoint = new URL(data.replyEndpoint);
        if (endpoint.protocol !== "https:" ||
            endpoint.hostname !== "lieisalrqexbqvgjwekv.supabase.co" ||
            endpoint.pathname !== "/functions/v1/send-notification-reply") {
          throw new Error("Invalid reply endpoint");
        }
        const response = await fetch(endpoint.href, {
          method: "POST",
          mode: "cors",
          credentials: "omit",
          headers: {
            "Content-Type": "application/json",
            "apikey": "sb_publishable_sDPQI0S05ykOaMye6_CrzA_zMOskR0P"
          },
          body: JSON.stringify({ token: data.replyToken, text: replyText.slice(0, 2000) })
        });
        if (!response.ok) throw new Error("Reply request failed: " + response.status);
        // Send first. Notification-history cleanup is optional and must never
        // delay a background inline reply while the app is closed.
        if (data.threadKey) {
          try { await clearNotificationThread(data.threadKey); } catch (cleanupError) {
            console.warn("Reply sent, but notification history could not be cleared:", cleanupError);
          }
        }
      } catch (error) {
        console.warn("Notification reply could not be sent; opening the conversation:", error);
        const fallback = new URL(self.registration.scope);
        if (data.conversationId) {
          fallback.searchParams.set("openDm", String(data.conversationId));
        } else if (data.roomId) {
          fallback.searchParams.set("openRoom", String(data.roomId));
        }
        if (data.messageId) fallback.searchParams.set("openMessage", String(data.messageId));
        await self.clients.openWindow(fallback.href);
      }
    })());
    return;
  }

  const appScope = self.registration.scope;
  let target;

  try {
    // Resolve relative links against the installed app path, not the domain root.
    target = new URL(data.url || appScope, appScope);
  } catch (_) {
    target = new URL(appScope);
  }

  // Keep notification links inside this installed version of the app.
  // Activity rows currently store the canonical GitHub Pages URL, but a
  // notification may be received by a Cloudflare preview installation.
  const scopeUrl = new URL(appScope);
  const canonicalOrigin = "https://badingglyy-den.github.io";
  const canonicalBasePath = "/bading-tambayan-4./";
  if (target.origin !== scopeUrl.origin || !target.pathname.startsWith(scopeUrl.pathname)) {
    const isCanonicalAppLink =
      target.origin === canonicalOrigin && target.pathname.startsWith(canonicalBasePath);
    if (isCanonicalAppLink) {
      const mappedTarget = new URL(appScope);
      mappedTarget.search = target.search;
      mappedTarget.hash = target.hash;
      target = mappedTarget;
    } else {
      target = new URL(appScope);
    }
  }

  // A DM destination takes priority; never open a room behind a private message.
  if (data.conversationId) {
    target.searchParams.delete("openRoom");
    target.searchParams.set("openDm", String(data.conversationId));
  } else if (data.roomId) {
    target.searchParams.delete("openDm");
    target.searchParams.set("openRoom", String(data.roomId));
  }
  if (data.messageId) target.searchParams.set("openMessage", String(data.messageId));
  if (data.notificationId) target.searchParams.set("openNotificationId", String(data.notificationId));

  const targetUrl = target.href;
  event.waitUntil((async () => {
    if (data.threadKey) {
      try { await clearNotificationThread(data.threadKey); } catch (_) {}
    }
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });

    for (const client of clients) {
      if (client.url.startsWith(appScope) && "focus" in client) {
        try {
          // Bring the installed app to the foreground before changing its URL.
          // On Android, navigating first can update the hidden PWA window while
          // leaving the notification shade visible; focusing first avoids that.
          await client.focus();

          if ("navigate" in client) {
            const navigated = await client.navigate(targetUrl);
            if (navigated) {
              await client.focus();
              return;
            }
          }
        } catch (_) {
          // If focusing or navigating an existing app window fails, open the target below.
        }
      }
    }

    // Reliable fallback for Android/iOS when an existing window cannot be navigated.
    return self.clients.openWindow(targetUrl);
  })());
});
