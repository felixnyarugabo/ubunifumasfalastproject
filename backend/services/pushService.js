import "dotenv/config";
import { createRequire } from "node:module";
import pool from "../config/db.js";
const require = createRequire(import.meta.url);
const webPush = require("web-push");
const publicKey = process.env.VAPID_PUBLIC_KEY;
const privateKey = process.env.VAPID_PRIVATE_KEY;
const subject = process.env.VAPID_SUBJECT;
if (publicKey && privateKey && subject) {
  webPush.setVapidDetails(subject, publicKey, privateKey);
} else {
  console.error("Push notifications: VAPID environment variables are missing.");
}
export function getPublicVapidKey() {
  return publicKey || null;
}
export async function sendPushToUser(userId, payload, conversationId = null) {
  if (!publicKey || !privateKey || !subject) {
    console.error("Push notifications are not configured.");
    return [];
  }
  try {
    const [subscriptions] = await pool.execute(
      `SELECT id, endpoint, p256dh_key, auth_key
       FROM push_subscriptions
       WHERE user_id = ?
       AND (conversation_id IS NULL OR conversation_id = ?)`,
      [userId, conversationId]
    );
    const results = await Promise.allSettled(
      subscriptions.map(async (subscription) => {
        try {
          await webPush.sendNotification(
            {
              endpoint: subscription.endpoint,
              keys: {
                p256dh: subscription.p256dh_key,
                auth: subscription.auth_key,
              },
            },
            JSON.stringify(payload)
          );
        } catch (error) {
          if (error.statusCode === 404 || error.statusCode === 410) {
            await pool.execute(
              "DELETE FROM push_subscriptions WHERE id = ?",
              [subscription.id]
            );
          } else {
            console.error("Push notification error:", error.message);
          }
        }
      })
    );
    return results;
  } catch (error) {
    console.error("Could not send push notifications:", error.message);
    return [];
  }
}
