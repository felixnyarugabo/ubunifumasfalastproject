
import express from "express";

import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

import {
  getMessagingContacts,
  getMyConversations,
  createConversation,
  getConversationMessages,
  sendPrivateMessage,
  markConversationRead,
  reportPrivateMessage
} from "../controllers/messagingController.js";

import {
  getPushPublicKey,
  savePushSubscription,
  removePushSubscription
} from "../controllers/pushController.js";

const router = express.Router();

router.use(
  authenticateToken,
  authorizeRoles("admin", "teacher", "student")
);

// Browser push notifications
router.get("/push/public-key", getPushPublicKey);
router.post("/push/subscribe", savePushSubscription);
router.delete("/push/subscribe", removePushSubscription);

// Contacts and conversations
router.get("/contacts", getMessagingContacts);
router.get("/conversations", getMyConversations);
router.post("/conversations", createConversation);

// Messages
router.get("/conversations/:id/messages", getConversationMessages);
router.post("/conversations/:id/messages", sendPrivateMessage);

// Read status
router.patch("/conversations/:id/read", markConversationRead);

// Report messages
router.post(
  "/conversations/:id/messages/:messageId/report",
  reportPrivateMessage
);

export default router;
