# Bading Tambayan chat push setup

The website-side push subscription and service-worker handlers are ready. True notifications while the app is fully closed require the Supabase database table and Edge Function below. GitHub Pages cannot deploy these backend resources.

## 1. Create the subscription table

In Supabase Dashboard → SQL Editor → New query, paste and run the contents of:

`supabase/migrations/202611280001_chat_push_subscriptions.sql`

This creates a private per-user subscription table with row-level security. It does not modify player progress, stars, inventory, chat messages, or room membership.

## 2. Deploy both Edge Functions

Deploy both functions with JWT verification enabled:

- `send-chat-push` — source: `supabase/functions/send-chat-push/index.ts`
- `send-dm-push` — source: `supabase/functions/send-dm-push/index.ts`

Both functions use the shared helper at `supabase/functions/_shared/push.ts`. Deploy them with the Supabase CLI so the shared folder is included, rather than pasting only the individual `index.ts` file into the Dashboard editor.

The functions validate the signed-in sender and verify room membership or private-conversation participation before sending to opted-in recipient devices.

## 3. Enable secure notification replies

Run the additional SQL migration:

`supabase/migrations/202612020001_notification_reply_tokens.sql`

Deploy the two existing authenticated push functions normally, including their shared imports:

`supabase functions deploy send-chat-push`

`supabase functions deploy send-dm-push`

Deploy the new reply endpoint with JWT verification disabled because it authenticates each request using its own one-time, recipient-scoped capability token (not a Supabase user session):

`supabase functions deploy send-notification-reply --no-verify-jwt`

Use the Supabase CLI from the repository root so the shared helper imports are included.

The reply endpoint uses the existing Supabase service-role secret inside the Edge Function only. No new secret is required. Reply capabilities are random, recipient-scoped, expire after 10 minutes, are single-use, and are checked against current room/conversation membership before a message is inserted.

Android Chrome can show a text-entry Reply action. Other browsers keep their existing notification behavior. Apple Web Push endpoints receive the original notification payload without reply tokens; the iOS service-worker notification options and tap-to-open path remain unchanged.

## 4. Add Edge Function secrets

In Supabase Dashboard → Edge Functions → Secrets, add:

- `VAPID_PUBLIC_KEY`: the public key shown in the website's `multiplayer.js` as `PUSH_VAPID_PUBLIC_KEY`
- `VAPID_PRIVATE_KEY`: the matching private key supplied by the project owner; keep it secret and never commit it to GitHub
- `VAPID_SUBJECT`: `https://badingglyy-den.github.io/bading-tambayan-4./`

Supabase provides the project URL, anon key, and service-role key to Edge Functions automatically.

## 5. Enable on each device

After the SQL migration and function are deployed, open Bading Tambayan, sign in, open Online Tambayan, and tap **Enable chat notifications**.

On iPhone, first add the website to the Home Screen in Safari, then launch the installed Bading Tambayan icon and enable notifications from inside Online Tambayan. iOS web push requires iOS/iPadOS 16.4 or later and a Home Screen web app.

## Notes

- Each friend must opt in on each device.
- Notifications are sent for new text, photo, and voice messages in private conversations, and for new text/photo messages in chatrooms.
- These are Web Push notifications for supported browsers and installed PWAs. They do not, by themselves, power the separate native Android floating chat head. That requires a Firebase Cloud Messaging (FCM) integration and a Firebase Android app configuration; this is a separate remaining release task.
- Push delivery requires an internet connection and permission from the device/browser.
- Existing in-page unread counts and foreground chat remain available.
- If the backend setup is not complete, the push button can register a subscription but messages cannot be delivered while the app is closed.
