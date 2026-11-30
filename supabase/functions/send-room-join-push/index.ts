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
    const tokenMatch = authHeader.match(/^Bearer\\s+(.+)$/i);
    if (!tokenMatch) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: cors });

    const jwks = createRemoteJWKSet(new URL(supabaseUrl + "/auth/v1/.well-known/jwks.json"));
    let userId: string;
    try {
      const { payload } = await jwtVerify(tokenMatch[1], jwks, {
        issuer: supabaseUrl + "/auth/v1", audience: "authenticated"
      });
      if (typeof payload.sub !== "string") throw new Error("JWT subject missing");
      const { data, error } = await admin.auth.admin.getUserById(payload.sub);
      if (error || !data.user || data.user.is_anonymous) throw new Error("Signed-in account required");
      userId = data.user.id;
    } catch {
      return new Response(JSON.stringify({ error: "A signed-in account is required" }), { status: 401, headers: cors });
    }

    const { room_id, sender_endpoint } = await request.json();
    if (!room_id) return new Response(JSON.stringify({ error: "Missing room_id" }), { status: 400, headers: cors });

    const { data: membership, error: membershipError } = await admin.from("room_members")
      .select("user_id").eq("room_id", room_id).eq("user_id", userId).maybeSingle();
    if (membershipError || !membership) {
      return new Response(JSON.stringify({ error: "Not a member of this room" }), { status: 403, headers: cors });
    }

    const [{ data: room }, { data: sender }, { data: members, error: membersError }] = await Promise.all([
      admin.from("rooms").select("room_name").eq("id", room_id).single(),
      admin.from("chat_profiles").select("display_name").eq("user_id", userId).maybeSingle(),
      admin.from("room_members").select("user_id").eq("room_id", room_id).neq("user_id", userId)
    ]);
    if (membersError) throw membersError;
    const recipientIds = (members || []).map(row => row.user_id);
    if (!recipientIds.length) return new Response(JSON.stringify({
      sent: 0, attempted: 0, failed: 0, recipientMembers: 0, registeredRecipientDevices: 0
    }), { headers: cors });

    const { data: subscriptions, error: subscriptionsError } = await admin
      .from("push_subscriptions").select("user_id,endpoint,subscription").in("user_id", recipientIds);
    if (subscriptionsError) throw subscriptionsError;

    const eventId = "room-join-" + crypto.randomUUID();
    const subject = Deno.env.get("VAPID_SUBJECT") || "https://badingglyy-den.github.io/bading-tambayan-4./";
    const payload = JSON.stringify({
      title: room?.room_name || "Bading Tambayan",
      body: (sender?.display_name || "Someone") + " joined your chatroom 🎉",
      roomId: String(room_id),
      eventId,
      url: new URL("./?openRoom=" + encodeURIComponent(String(room_id)), subject).toString()
    });
    const delivery = await deliverPushBatch(admin, subscriptions || [], sender_endpoint || "", payload);
    return new Response(JSON.stringify({ ...delivery, recipientMembers: recipientIds.length }), { headers: cors });
  } catch (error) {
    console.error("send-room-join-push failed:", error);
    return new Response(JSON.stringify({ error: "Room join notification failed" }), { status: 500, headers: cors });
  }
});
