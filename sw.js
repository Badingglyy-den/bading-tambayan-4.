const CACHE_NAME = "bading-tambayan-shell-v87";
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
    // Network-first: always try to load the newest app assets, then fall back
    // to the cached copy only when offline. This prevents installed apps from
    // staying stuck on old JavaScript or CSS after a deployment.
    event.respondWith(
      fetch(request).then(response => {
        if (response && response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(() => caches.match(request))
    );
  }
});

// Keep a short, device-local message history so rapid messages in the same
// conversation can be displayed together in one Android Chrome notification.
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

async function appendNotificationMessage(payload) {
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
      const previous = Array.isArray(request.result) ? request.result : [];
      const recent = previous.filter(item =>
        item && typeof item.at === "number" && now - item.at <= 10 * 60 * 1000
      );
      if (!recent.some(item => item.id === messageId)) {
        recent.push({ id: messageId, text: messageText, at: now });
      }
      const bounded = recent.slice(-30);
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
    if (isAndroidChrome && (payload.conversationId || payload.roomId)) {
      try {
        const thread = await appendNotificationMessage(payload);
        if (thread) {
          const visible = thread.messages.slice(-3);
          const earlierCount = Math.max(0, thread.count - visible.length);
          options.body = (earlierCount ? "+" + earlierCount + " earlier message(s)\n" : "") +
            visible.map(item => item.text).join("\n");
          options.data = Object.assign({}, options.data, {
            threadKey: thread.threadKey,
            threadCount: thread.count
          });
        }
      } catch (error) {
        // If local history is unavailable, still deliver the normal single-message alert.
        console.warn("Could not bundle chat notification previews:", error);
      }
    }
    await self.registration.showNotification(title, options);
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
      if (data.threadKey) {
        try { await clearNotificationThread(data.threadKey); } catch (_) {}
      }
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
