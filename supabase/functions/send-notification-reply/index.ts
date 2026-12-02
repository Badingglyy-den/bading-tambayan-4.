import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: cors });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey);
    const body = await request.json();
    const token = typeof body.token === "string" ? body.token : "";
    const content = typeof body.text === "string" ? body.text.trim() : "";
    if (!/^[a-f0-9]{64}$/.test(token) || !content || content.length > 2000) {
      return json({ error: "Invalid reply or expired authorization" }, 400);
    }

    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
    const tokenHash = Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("");
    const { data: capability, error: lookupError } = await admin
      .from("notification_reply_tokens")
      .select("recipient_id,target_type,target_id,expires_at,used_at")
      .eq("token_hash", tokenHash).maybeSingle();
    if (lookupError || !capability || capability.used_at ||
        new Date(capability.expires_at).getTime() <= Date.now()) {
      return json({ error: "This reply action has expired. Open the conversation to reply." }, 410);
    }

    const recipientId = capability.recipient_id as string;
    const targetId = String(capability.target_id);
    if (capability.target_type === "room") {
      const { data: membership, error: membershipError } = await admin.from("room_members")
        .select("user_id").eq("room_id", targetId).eq("user_id", recipientId).maybeSingle();
      if (membershipError || !membership) return json({ error: "Room access is no longer available." }, 403);
    } else if (capability.target_type === "dm") {
      const { data: participant, error: participantError } = await admin.from("dm_participants")
        .select("user_id").eq("conversation_id", targetId).eq("user_id", recipientId).maybeSingle();
      if (participantError || !participant) return json({ error: "Conversation access is no longer available." }, 403);
    } else {
      return json({ error: "Unsupported reply destination." }, 400);
    }

    // Atomically consume the capability before inserting, preventing replay or parallel sends.
    const { data: claimed, error: claimError } = await admin.from("notification_reply_tokens")
      .update({ used_at: new Date().toISOString() })
      .eq("token_hash", tokenHash).is("used_at", null).gt("expires_at", new Date().toISOString())
      .select("token_hash").maybeSingle();
    if (claimError || !claimed) return json({ error: "This reply action has already been used." }, 409);

    const row = capability.target_type === "room"
      ? { room_id: targetId, user_id: recipientId, content }
      : { conversation_id: targetId, sender_id: recipientId, content };
    const table = capability.target_type === "room" ? "messages" : "dm_messages";
    const { error: insertError } = await admin.from(table).insert(row);
    if (insertError) {
      console.error("Notification reply insert failed:", insertError.message);
      return json({ error: "Reply could not be sent. Open the conversation to try again." }, 500);
    }

    return json({ sent: true });
  } catch (error) {
    console.error("send-notification-reply failed:", error);
    return json({ error: "Reply could not be sent." }, 500);
  }
});
