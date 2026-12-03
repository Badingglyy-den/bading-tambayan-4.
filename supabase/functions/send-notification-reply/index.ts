import { createClient } from "npm:@supabase/supabase-js@2";
import { deliverPushBatch } from "../_shared/push.ts";
import { createReplyTokens } from "../_shared/reply-token.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "apikey, content-type",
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

    // Atomically claim this one-time capability before inserting the message.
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

    // Notify the other members normally and issue fresh reply capabilities.
    const recipientQuery = capability.target_type === "room"
      ? admin.from("room_members").select("user_id").eq("room_id", targetId).neq("user_id", recipientId)
      : admin.from("dm_participants").select("user_id").eq("conversation_id", targetId).neq("user_id", recipientId);
    const profileQuery = capability.target_type === "room"
      ? admin.from("chat_profiles").select("display_name").eq("user_id", recipientId).maybeSingle()
      : admin.from("profiles").select("display_name").eq("user_id", recipientId).maybeSingle();
    const [{ data: recipients, error: recipientsError }, { data: sender }] = await Promise.all([
      recipientQuery, profileQuery
    ]);
    if (recipientsError) throw recipientsError;
    const recipientIds = (recipients || []).map((item: { user_id: string }) => item.user_id);
    if (recipientIds.length) {
      const { data: subscriptions, error: subscriptionsError } = await admin
        .from("push_subscriptions").select("user_id,endpoint,subscription").in("user_id", recipientIds);
      if (subscriptionsError) throw subscriptionsError;
      let roomName: string | null = null;
      if (capability.target_type === "room") {
        const { data: room, error: roomError } = await admin.from("rooms")
          .select("room_name").eq("id", targetId).maybeSingle();
        if (roomError) throw roomError;
        roomName = room?.room_name || null;
      }
      const subscribedUserIds = [...new Set((subscriptions || []).map((row: { user_id: string }) => row.user_id))];
      const replyTokens = await createReplyTokens(admin, subscribedUserIds, capability.target_type, targetId);
      const replyEndpoint = supabaseUrl + "/functions/v1/send-notification-reply";
      const preview = content.slice(0, 110);
      const payloadForRecipient = (recipient: { user_id: string; endpoint: string }) => JSON.stringify({
        title: capability.target_type === "room"
          ? (roomName || "Bading Tambayan")
          : "Private message from " + (sender?.display_name || "A tambay friend"),
        body: capability.target_type === "room"
          ? (sender?.display_name || "A tambay friend") + ": " + preview
          : preview,
        roomId: capability.target_type === "room" ? targetId : null,
        conversationId: capability.target_type === "dm" ? targetId : null,
        ...(recipient.endpoint.includes("push.apple.com") ? {} : {
          replyToken: replyTokens.get(recipient.user_id) || null,
          replyEndpoint
        }),
        url: capability.target_type === "room"
          ? new URL("./?openRoom=" + encodeURIComponent(targetId), "https://badingglyy-den.github.io/bading-tambayan-4./").toString()
          : "https://badingglyy-den.github.io/bading-tambayan-4./"
      });
      await deliverPushBatch(admin, subscriptions || [], "", payloadForRecipient);
    }

    return json({ sent: true });
  } catch (error) {
    console.error("send-notification-reply failed:", error);
    return json({ error: "Reply could not be sent." }, 500);
  }
});
