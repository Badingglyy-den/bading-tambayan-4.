import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5.9.6";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (request.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: cors });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const publicKey = Deno.env.get("VAPID_PUBLIC_KEY")!;
    const privateKey = Deno.env.get("VAPID_PRIVATE_KEY")!;
    const subject = Deno.env.get("VAPID_SUBJECT") || "https://badingglyy-den.github.io/bading-tambayan-4./";
    const admin = createClient(supabaseUrl, serviceKey);
    const authHeader = request.headers.get("Authorization") || "";
    const tokenMatch = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!tokenMatch) {
      console.warn("PUSH_AUTH: missing bearer token", { hasAuthorizationHeader: !!authHeader });
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: cors });
    }

    // Verify the JWT signature and expiry using this project's public signing keys.
    // Then confirm the account still exists, without requiring its session row to exist.
    const jwks = createRemoteJWKSet(new URL(supabaseUrl + "/auth/v1/.well-known/jwks.json"));
    let authenticatedUserId: string;
    try {
      const { payload } = await jwtVerify(tokenMatch[1], jwks, {
        issuer: supabaseUrl + "/auth/v1",
        audience: "authenticated"
      });
      if (typeof payload.sub !== "string") throw new Error("JWT subject is missing");
      const { data: userResult, error: userLookupError } = await admin.auth.admin.getUserById(payload.sub);
      if (userLookupError || !userResult.user || userResult.user.is_anonymous) {
        throw new Error(userLookupError?.message || "Account not found or is anonymous");
      }
      authenticatedUserId = userResult.user.id;
    } catch (error) {
      console.warn("PUSH_AUTH: JWT/account validation failed", {
        error: error?.message || String(error)
      });
      return new Response(JSON.stringify({ error: "A signed-in account is required" }), { status: 401, headers: cors });
    }

    const { room_id, message_id, sender_endpoint } = await request.json();
    if (!room_id || !message_id) return new Response(JSON.stringify({ error: "Missing room_id or message_id" }), { status: 400, headers: cors });

    const { data: message, error: messageError } = await admin
      .from("messages").select("id,room_id,user_id,content")
      .eq("id", message_id).eq("room_id", room_id).single();
    if (messageError || !message || message.user_id !== authenticatedUserId) {
      console.warn("PUSH_DIAG: message authorization failed", {
        messageFound: !!message,
        queryError: messageError?.message || null,
        senderMatches: !!message && message.user_id === authenticatedUserId
      });
      return new Response(JSON.stringify({ error: "Message not found or sender mismatch" }), { status: 403, headers: cors });
    }

    const { data: membership, error: membershipError } = await admin.from("room_members")
      .select("user_id").eq("room_id", room_id).eq("user_id", authenticatedUserId).maybeSingle();
    if (membershipError || !membership) {
      console.warn("PUSH_DIAG: room membership check failed", {
        membershipFound: !!membership,
        queryError: membershipError?.message || null
      });
      return new Response(JSON.stringify({ error: "Not a member of this room" }), { status: 403, headers: cors });
    }

    const { data: room } = await admin.from("rooms").select("room_name").eq("id", room_id).single();
    const { data: sender } = await admin.from("chat_profiles").select("display_name").eq("user_id", authenticatedUserId).maybeSingle();
    const { data: members, error: membersError } = await admin.from("room_members")
      .select("user_id").eq("room_id", room_id).neq("user_id", authenticatedUserId);
    if (membersError) throw membersError;

    const recipientIds = (members || []).map((row) => row.user_id);
    if (!recipientIds.length) return new Response(JSON.stringify({
      sent: 0, attempted: 0, failed: 0, recipientMembers: 0, registeredRecipientDevices: 0
    }), { headers: cors });

    const { data: subscriptions, error: subscriptionsError } = await admin
      .from("push_subscriptions").select("user_id,endpoint,subscription")
      .in("user_id", recipientIds);
    if (subscriptionsError) throw subscriptionsError;

    // A push endpoint can be stale or associated with another account on the same device.
    // Never send the sender's current browser/device endpoint a notification for its own message.
    const senderEndpoint = typeof sender_endpoint === "string" ? sender_endpoint : "";
    const recipientSubscriptions = (subscriptions || []).filter((row) =>
      !senderEndpoint || row.endpoint !== senderEndpoint
    );

    webpush.setVapidDetails(subject, publicKey, privateKey);
    const rawContent = String(message.content || "");
    const preview = rawContent.startsWith("[[PHOTO]]") ? "sent a photo 📷" :
      rawContent.startsWith("[[VOICE]]") ? "sent a voice message 🎙️" : rawContent.slice(0, 110);
    const payload = JSON.stringify({
      title: room?.room_name || "Bading Tambayan",
      body: (sender?.display_name || "A tambay friend") + ": " + preview,
      roomId: String(room_id),
      messageId: String(message.id),
      url: new URL("./?openRoom=" + encodeURIComponent(String(room_id)), subject).toString()
    });

    let sent = 0;
    let failed = 0;
    await Promise.all(recipientSubscriptions.map(async (row) => {
      try {
        await webpush.sendNotification(row.subscription, payload, { TTL: 60, urgency: "high" });
        sent += 1;
      } catch (error) {
        failed += 1;
        if (error?.statusCode === 404 || error?.statusCode === 410) {
          await admin.from("push_subscriptions").delete().eq("endpoint", row.endpoint);
        } else {
          console.warn("Push delivery failed:", error?.statusCode || error?.message);
        }
      }
    }));

    return new Response(JSON.stringify({
      sent,
      attempted: recipientSubscriptions.length,
      failed,
      recipientMembers: recipientIds.length,
      registeredRecipientDevices: (subscriptions || []).length
    }), { headers: cors });
  } catch (error) {
    console.error("send-chat-push failed:", error);
    return new Response(JSON.stringify({ error: "Push delivery failed" }), { status: 500, headers: cors });
  }
});
