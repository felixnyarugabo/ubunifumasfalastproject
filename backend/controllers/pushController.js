
import crypto from "crypto";
import pool from "../config/db.js";
import { getPublicVapidKey } from "../services/pushService.js";

export const getPushPublicKey = (req, res) => {
  const publicKey = getPublicVapidKey();

  if (!publicKey) {
    return res.status(503).json({
      success: false,
      message: "Push notifications are not configured."
    });
  }

  return res.json({
    success: true,
    publicKey
  });
};

export const savePushSubscription = async (req, res) => {
  try {
    const userId = Number(req.user.id);
    const subscription = req.body;

    const endpoint = subscription?.endpoint;
    const p256dh = subscription?.keys?.p256dh;
    const auth = subscription?.keys?.auth;

    if (
      typeof endpoint !== "string" ||
      !endpoint.startsWith("https://") ||
      typeof p256dh !== "string" ||
      typeof auth !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid browser push subscription."
      });
    }

    const endpointHash = crypto
      .createHash("sha256")
      .update(endpoint)
      .digest("hex");

    await pool.query(
      `INSERT INTO push_subscriptions
       (user_id, conversation_id, endpoint, endpoint_hash, p256dh_key, auth_key)
       VALUES (?, NULL, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         user_id = VALUES(user_id),
         conversation_id = NULL,
         endpoint = VALUES(endpoint),
         p256dh_key = VALUES(p256dh_key),
         auth_key = VALUES(auth_key),
         updated_at = CURRENT_TIMESTAMP`,
      [userId, endpoint, endpointHash, p256dh, auth]
    );

    return res.status(201).json({
      success: true,
      message: "Browser notifications enabled."
    });
  } catch (error) {
    console.error("Save push subscription error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not save notification subscription."
    });
  }
};

export const removePushSubscription = async (req, res) => {
  try {
    const userId = Number(req.user.id);
    const endpoint = req.body?.endpoint;

    if (typeof endpoint !== "string" || !endpoint) {
      return res.status(400).json({
        success: false,
        message: "Subscription endpoint is required."
      });
    }

    const endpointHash = crypto
      .createHash("sha256")
      .update(endpoint)
      .digest("hex");

    await pool.query(
      `DELETE FROM push_subscriptions
       WHERE user_id = ? AND endpoint_hash = ?`,
      [userId, endpointHash]
    );

    return res.json({
      success: true,
      message: "Browser notifications disabled."
    });
  } catch (error) {
    console.error("Remove push subscription error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not remove notification subscription."
    });
  }
};
