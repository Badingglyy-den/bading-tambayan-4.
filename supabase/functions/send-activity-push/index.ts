import { createClient } from "npm:@supabase/supabase-js@2";
import { deliverPushBatch } from "../_shared/push.ts";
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
    const admin = createClient(supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const authHeader = request.headers.get("Authorization") || "";
    const tokenMatch = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!tokenMatch) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: cors });

    const jwks = createRemoteJWKSet(new URL(supabaseUrl + "/auth/v1/.well-known/jwks.json"));
    const { payload } = await jwtVerify(tokenMatch[1], jwks, {
      issuer: supabaseUrl + "/auth/v1", audience: "authenticated"
    });
    if (typeof payload.sub !== "string") return new Response(JSON.stringify({ error: "Invalid session" }), { status: 401, headers: cors });
    const { data: account, error: accountError } = await admin.auth.admin.getUserById(payload.sub);
    if (accountError || !account.user || account.user.is_anonymous) {
      return new Response(JSON.stringify({ error: "A signed-in account is required" }), { status: 401, headers: cors });
    }

    const { notification_id, sender_endpoint } = await request.json();
    if (!notification_id) return new Response(JSON.stringify({ error: "Missing notification_id" }), { status: 400, headers: cors });
    const { data: note, error: noteError } = await admin.from("notifications")
      .select("id,recipient_id,actor_id,title,body,target_url")
      .eq("id", notification_id).single();
    if (noteError || !note || note.actor_id !== account.user.id) {
      return new Response(JSON.stringify({ error: "Notification not found or sender mismatch" }), { status: 403, headers: cors });
    }

    const { data: subscriptions, error: subscriptionsError } = await admin.from("push_subscriptions")
      .select("user_id,endpoint,subscription").eq("user_id", note.recipient_id);
    if (subscriptionsError) throw subscriptionsError;
    if (!subscriptions?.length) return new Response(JSON.stringify({
      sent: 0, attempted: 0, failed: 0, registeredRecipientDevices: 0
    }), { headers: cors });

    const payloadJson = JSON.stringify({
      title: note.title || "Bading Tambayan",
      body: note.body || "You have a new notification.",
      notificationId: String(note.id),
      url: note.target_url || "https://badingglyy-den.github.io/bading-tambayan-4./"
    });
    const delivery = await deliverPushBatch(
      admin, subscriptions, typeof sender_endpoint === "string" ? sender_endpoint : "", payloadJson
    );
    return new Response(JSON.stringify(delivery), { headers: cors });
  } catch (error) {
    console.error("send-activity-push failed:", error);
    return new Response(JSON.stringify({ error: "Activity push delivery failed" }), { status: 500, headers: cors });
  }
});
