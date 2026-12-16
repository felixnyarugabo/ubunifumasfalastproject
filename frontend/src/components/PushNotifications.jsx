
import { useState } from "react";

const API_URL = "http://localhost:5000/api/messaging";

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);

  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);

  return Uint8Array.from(
    [...rawData].map((character) => character.charCodeAt(0))
  );
}

function PushNotifications({ token }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [enabled, setEnabled] = useState(
    typeof Notification !== "undefined" &&
    Notification.permission === "granted"
  );

  async function enableNotifications() {
    if (!token) {
      setMessage("Please log in first.");
      return;
    }

    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setMessage("Your browser does not support push notifications.");
      return;
    }

    if (!window.isSecureContext) {
      setMessage("Push notifications require HTTPS or localhost.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      // Permission must be requested after the user clicks the button.
      const permission = await Notification.requestPermission();

      if (permission !== "granted") {
        throw new Error(
          permission === "denied"
            ? "Notifications are blocked. Enable them in your browser site settings."
            : "Notification permission was not granted."
        );
      }

      // Register the existing service worker.
      const registration = await navigator.serviceWorker.register(
        "/service-worker.js"
      );

      await navigator.serviceWorker.ready;

      // Get the public VAPID key from the authenticated backend.
      const keyResponse = await fetch(`${API_URL}/push/public-key`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const keyData = await keyResponse.json();

      if (!keyResponse.ok || !keyData.success || !keyData.publicKey) {
        throw new Error(
          keyData.message || "Could not retrieve the push notification key."
        );
      }

      // Reuse an existing browser subscription when possible.
      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(keyData.publicKey)
        });
      }

      // Save the subscription for this logged-in user.
      const saveResponse = await fetch(`${API_URL}/push/subscribe`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(subscription.toJSON())
      });

      const saveData = await saveResponse.json();

      if (!saveResponse.ok || !saveData.success) {
        throw new Error(
          saveData.message || "Could not save your notification subscription."
        );
      }

      setEnabled(true);
      setMessage("Browser notifications are enabled!");
    } catch (error) {
      console.error("Push notification setup error:", error);
      setMessage(error.message || "Could not enable notifications.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
      <button
        type="button"
        onClick={enableNotifications}
        disabled={loading}
        style={{
          padding: "10px 14px",
          border: "none",
          borderRadius: "8px",
          background: enabled ? "#e0f2e9" : "#087A50",
          color: enabled ? "#087A50" : "#ffffff",
          fontWeight: "600",
          cursor: loading ? "wait" : "pointer",
          opacity: loading ? 0.7 : 1
        }}
      >
        {loading
          ? "Enabling..."
          : enabled
            ? "Enable notifications again"
            : "Enable browser notifications"}
      </button>

      {message && (
        <small
          role="status"
          style={{
            color: message.includes("enabled") ? "#087A50" : "#b91c1c",
            maxWidth: "250px"
          }}
        >
          {message}
        </small>
      )}
    </div>
  );
}

export default PushNotifications;
