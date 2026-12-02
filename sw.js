const CACHE_NAME = "bading-tambayan-shell-v86";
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
    data: { notificationType: payload.notificationType || (payload.conversationId ? "dm" : (payload.roomId ? "chatroom" : null)), roomId: payload.roomId || null, conversationId: payload.conversationId || null, messageId: payload.messageId || null, notificationId: payload.notificationId || null, url: payload.url || "./" }
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();

  const data = event.notification.data || {};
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

  // Notification type is authoritative and the two destinations are exclusive.
  // A DM must never inherit a room route, even from an old or mixed URL.
  const isDmNotification = data.notificationType === "dm" || !!data.conversationId;
  const isRoomNotification = !isDmNotification &&
    (data.notificationType === "chatroom" || !!data.roomId);
  if (isDmNotification && data.conversationId) {
    target.searchParams.delete("openRoom");
    target.searchParams.set("openDm", String(data.conversationId));
    if (data.messageId) target.searchParams.set("openMessage", String(data.messageId));
  } else if (isRoomNotification && data.roomId) {
    target.searchParams.delete("openDm");
    target.searchParams.set("openRoom", String(data.roomId));
    if (data.messageId) target.searchParams.set("openMessage", String(data.messageId));
  }
  if (data.notificationId) target.searchParams.set("openNotificationId", String(data.notificationId));

  const targetUrl = target.href;
  event.waitUntil((async () => {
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