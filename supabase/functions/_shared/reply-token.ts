// Short-lived, recipient-scoped capabilities used only by Android notification replies.
export async function createReplyTokens(
  admin: any,
  recipientIds: string[],
  targetType: "room" | "dm",
  targetId: string
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const uniqueRecipients = [...new Set(recipientIds.filter(Boolean))];
  if (!uniqueRecipients.length) return result;

  // Opportunistically remove expired capabilities so this table stays small.
  const { error: cleanupError } = await admin.from("notification_reply_tokens")
    .delete().lt("expires_at", new Date().toISOString());
  if (cleanupError) {
    console.warn("Could not clean expired notification reply capabilities:", cleanupError.message);
  }

  const rows = await Promise.all(uniqueRecipients.map(async (recipientId) => {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    const token = Array.from(bytes, value => value.toString(16).padStart(2, "0")).join("");
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
    const tokenHash = Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("");
    result.set(recipientId, token);
    return {
      token_hash: tokenHash,
      recipient_id: recipientId,
      target_type: targetType,
      target_id: targetId,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    };
  }));

  const { error } = await admin.from("notification_reply_tokens").insert(rows);
  if (error) {
    console.warn("Could not create notification reply capabilities:", error.message);
    return new Map();
  }
  return result;
}
