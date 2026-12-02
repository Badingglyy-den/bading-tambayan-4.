import webpush from "npm:web-push@3.6.7";

/**
 * Shared Web Push delivery for private messages and chatrooms.
 * Both notification types use the same VAPID configuration, endpoint
 * filtering, stale-subscription cleanup, and delivery diagnostics.
 */
export async function deliverPushBatch(
  admin: any,
  subscriptions: any[],
  senderEndpoint: string,
  payload: string | ((recipientUserId: string) => string)
) {
  const publicKey = Deno.env.get("VAPID_PUBLIC_KEY")!;
  const privateKey = Deno.env.get("VAPID_PRIVATE_KEY")!;
  const subject = Deno.env.get("VAPID_SUBJECT") ||
    "https://badingglyy-den.github.io/bading-tambayan-4./";

  webpush.setVapidDetails(subject, publicKey, privateKey);

  const recipients = (subscriptions || []).filter((row) =>
    !senderEndpoint || row.endpoint !== senderEndpoint
  );

  let sent = 0;
  let failed = 0;

  await Promise.all(recipients.map(async (row) => {
    try {
      const recipientPayload = typeof payload === "function" ? payload(row.user_id) : payload;
      await webpush.sendNotification(row.subscription, recipientPayload, {
        TTL: 60,
        urgency: "high"
      });
      sent += 1;
    } catch (error) {
      failed += 1;
      if (error?.statusCode === 404 || error?.statusCode === 410) {
        const { error: cleanupError } = await admin
          .from("push_subscriptions")
          .delete()
          .eq("endpoint", row.endpoint);
        if (cleanupError) {
          console.warn("Could not remove expired push subscription:", cleanupError.message);
        }
      } else {
        console.warn("Push delivery failed:", error?.statusCode || error?.message);
      }
    }
  }));

  return {
    sent,
    attempted: recipients.length,
    failed,
    registeredRecipientDevices: (subscriptions || []).length
  };
}
