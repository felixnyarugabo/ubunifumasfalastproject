
import pool from "../config/db.js";
import { sendPushToUser } from "../services/pushService.js";

const ALLOWED_ROLES = ["admin", "teacher", "student"];

function getUserId(req) {
  return Number(req.user.id);
}

function canCommunicate(firstRole, secondRole) {
  if (
    !ALLOWED_ROLES.includes(firstRole) ||
    !ALLOWED_ROLES.includes(secondRole)
  ) {
    return false;
  }

  // Admin can communicate with every supported role.
  if (firstRole === "admin" || secondRole === "admin") {
    return true;
  }

  // Students can communicate with other students.
  if (firstRole === "student" && secondRole === "student") {
    return true;
  }

  // Teachers and students can communicate.
  return (
    (firstRole === "teacher" && secondRole === "student") ||
    (firstRole === "student" && secondRole === "teacher")
  );
}

async function isConversationParticipant(connection, conversationId, userId) {
  const [rows] = await connection.query(
    `SELECT id
     FROM conversation_participants
     WHERE conversation_id = ? AND user_id = ?
     LIMIT 1`,
    [conversationId, userId]
  );

  return rows.length > 0;
}

// GET CONTACTS
export const getMessagingContacts = async (req, res) => {
  try {
    const userId = getUserId(req);

    const [contacts] = await pool.query(
      `SELECT id, full_name, email, role
       FROM users
       WHERE id != ?
         AND is_active = 1
         AND (
           role = 'admin'
           OR approval_status = 'approved'
         )
         AND role IN ('admin', 'teacher', 'student')
       ORDER BY full_name ASC`,
      [userId]
    );

    const allowedContacts = contacts.filter(contact =>
      canCommunicate(req.user.role, contact.role)
    );

    return res.json({
      success: true,
      contacts: allowedContacts
    });
  } catch (error) {
    console.error("Messaging contacts error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve messaging contacts."
    });
  }
};

// GET MY CONVERSATIONS
export const getMyConversations = async (req, res) => {
  try {
    const userId = getUserId(req);

    const [conversations] = await pool.query(
      `SELECT
          c.id,
          c.conversation_type,
          c.status,
          c.created_at,
          c.last_message_at,

          other_user.id AS other_user_id,
          other_user.full_name AS other_user_name,
          other_user.role AS other_user_role,

          (
            SELECT m.message
            FROM conversation_messages m
            WHERE m.conversation_id = c.id
              AND m.is_deleted = 0
            ORDER BY m.id DESC
            LIMIT 1
          ) AS last_message,

          (
            SELECT COUNT(*)
            FROM conversation_messages unread
            WHERE unread.conversation_id = c.id
              AND unread.sender_user_id != ?
              AND unread.is_deleted = 0
              AND unread.created_at > COALESCE(p.last_read_at, '1970-01-01')
          ) AS unread_count

       FROM conversations c

       INNER JOIN conversation_participants p
         ON p.conversation_id = c.id
        AND p.user_id = ?

       LEFT JOIN conversation_participants other_participant
         ON other_participant.conversation_id = c.id
        AND other_participant.user_id != ?

       LEFT JOIN users other_user
         ON other_user.id = other_participant.user_id

       WHERE c.conversation_type = 'direct'

       ORDER BY c.last_message_at DESC, c.created_at DESC`,
      [userId, userId, userId]
    );

    return res.json({
      success: true,
      conversations
    });
  } catch (error) {
    console.error("Get conversations error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve conversations."
    });
  }
};

// CREATE OR OPEN A DIRECT CONVERSATION
export const createConversation = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const userId = getUserId(req);
    const recipientId = Number(req.body.recipientUserId);

    if (
      !Number.isInteger(recipientId) ||
      recipientId < 1 ||
      recipientId === userId
    ) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid recipient."
      });
    }

    const [recipients] = await connection.query(
      `SELECT id, full_name, role, is_active, approval_status
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [recipientId]
    );

    if (!recipients.length) {
      return res.status(404).json({
        success: false,
        message: "Recipient not found."
      });
    }

    const recipient = recipients[0];

    if (
      !recipient.is_active ||
      (recipient.role !== "admin" &&
       recipient.approval_status !== "approved")
    ) {
      return res.status(403).json({
        success: false,
        message: "This account is not available for messaging."
      });
    }

    if (!canCommunicate(req.user.role, recipient.role)) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to message this account."
      });
    }

    // Reuse an existing conversation between these two users.
    const [existing] = await connection.query(
      `SELECT c.id
       FROM conversations c

       INNER JOIN conversation_participants p1
         ON p1.conversation_id = c.id
        AND p1.user_id = ?

       INNER JOIN conversation_participants p2
         ON p2.conversation_id = c.id
        AND p2.user_id = ?

       WHERE c.conversation_type = 'direct'
         AND c.status = 'active'
       LIMIT 1`,
      [userId, recipientId]
    );

    if (existing.length) {
      return res.json({
        success: true,
        message: "Conversation already exists.",
        conversationId: existing[0].id
      });
    }

    await connection.beginTransaction();

    const [conversationResult] = await connection.query(
      `INSERT INTO conversations
       (conversation_type, created_by_user_id)
       VALUES ('direct', ?)`,
      [userId]
    );

    const conversationId = conversationResult.insertId;

    await connection.query(
      `INSERT INTO conversation_participants
       (conversation_id, user_id)
       VALUES (?, ?), (?, ?)`,
      [conversationId, userId, conversationId, recipientId]
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Conversation created successfully.",
      conversationId
    });
  } catch (error) {
    await connection.rollback();

    console.error("Create conversation error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not create conversation."
    });
  } finally {
    connection.release();
  }
};

// GET CONVERSATION MESSAGES
export const getConversationMessages = async (req, res) => {
  try {
    const userId = getUserId(req);
    const conversationId = Number(req.params.id);

    if (!Number.isInteger(conversationId) || conversationId < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID."
      });
    }

    const participant = await isConversationParticipant(
      pool,
      conversationId,
      userId
    );

    if (!participant) {
      return res.status(403).json({
        success: false,
        message: "You cannot access this conversation."
      });
    }

    const requestedLimit = Number(req.query.limit) || 50;
    const limit = Math.min(Math.max(requestedLimit, 1), 100);

    const beforeId = req.query.before
      ? Number(req.query.before)
      : null;

    if (
      beforeId !== null &&
      (!Number.isInteger(beforeId) || beforeId < 1)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid message cursor."
      });
    }

    const [messages] = await pool.query(
      `SELECT
          m.id,
          m.conversation_id,
          m.sender_type,
          m.sender_user_id,
          COALESCE(m.sender_display_name, u.full_name) AS sender_name,
          m.message,
          m.is_deleted,
          m.created_at

       FROM conversation_messages m

       LEFT JOIN users u
         ON u.id = m.sender_user_id

       WHERE m.conversation_id = ?
         AND m.is_deleted = 0
         AND (? IS NULL OR m.id < ?)

       ORDER BY m.id DESC
       LIMIT ?`,
      [conversationId, beforeId, beforeId, limit]
    );

    return res.json({
      success: true,
      messages: messages.reverse()
    });
  } catch (error) {
    console.error("Get conversation messages error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve messages."
    });
  }
};

// SEND A MESSAGE
export const sendPrivateMessage = async (req, res) => {
  try {
    const userId = getUserId(req);
    const conversationId = Number(req.params.id);
    const message = req.body.message;

    if (!Number.isInteger(conversationId) || conversationId < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID."
      });
    }

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message cannot be empty."
      });
    }

    if (message.trim().length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Message must be 5000 characters or fewer."
      });
    }

    const [conversations] = await pool.query(
      `SELECT id, status
       FROM conversations
       WHERE id = ? AND conversation_type = 'direct'
       LIMIT 1`,
      [conversationId]
    );

    if (!conversations.length) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found."
      });
    }

    if (conversations[0].status !== "active") {
      return res.status(403).json({
        success: false,
        message: "This conversation is not active."
      });
    }

    const participant = await isConversationParticipant(
      pool,
      conversationId,
      userId
    );

    if (!participant) {
      return res.status(403).json({
        success: false,
        message: "You cannot send messages in this conversation."
      });
    }

    const [result] = await pool.query(
      `INSERT INTO conversation_messages
       (conversation_id, sender_type, sender_user_id, message)
       VALUES (?, 'user', ?, ?)`,
      [conversationId, userId, message.trim()]
    );

    await pool.query(
      `UPDATE conversations
       SET last_message_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [conversationId]
    );

    const [rows] = await pool.query(
      `SELECT
          m.id,
          m.conversation_id,
          m.sender_type,
          m.sender_user_id,
          u.full_name AS sender_name,
          m.message,
          m.created_at

       FROM conversation_messages m
       INNER JOIN users u
         ON u.id = m.sender_user_id
       WHERE m.id = ?`,
      [result.insertId]
    );

    const newMessage = rows[0];

    // Get all conversation participants and their roles.
    const [participants] = await pool.query(
      `SELECT
          cp.user_id,
          u.role
       FROM conversation_participants cp
       INNER JOIN users u
         ON u.id = cp.user_id
       WHERE cp.conversation_id = ?`,
      [conversationId]
    );

    // Keep existing Socket.IO real-time messaging.
    const io = req.app.get("io");

    if (io) {
      for (const participant of participants) {
        io.to(`user:${participant.user_id}`).emit(
          "private-message",
          newMessage
        );

        io.to(`user:${participant.user_id}`).emit(
          "conversation-updated",
          { conversationId }
        );
      }
    }

    // Send browser push notifications to recipients only.
    const recipients = participants.filter(
      (participant) =>
        Number(participant.user_id) !== userId
    );

    const pushResults = await Promise.allSettled(
      recipients.map((recipient) => {
        const role = String(recipient.role || "").toLowerCase();

        const messagePath = {
          admin: "/admin/messages",
          teacher: "/teacher/messages",
          student: "/student/messages"
        }[role] || "/";

        return sendPushToUser(
          recipient.user_id,
          {
            title: `New message from ${
              newMessage.sender_name || "School member"
            }`,
            body: String(
              newMessage.message || "You received a message."
            ).slice(0, 150),
            conversationId,
            url: `${messagePath}?conversationId=${conversationId}`
          },
          conversationId
        );
      })
    );

    // Log push failures without affecting successful message delivery.
    pushResults.forEach((result) => {
      if (result.status === "rejected") {
        console.error(
          "Private message push notification failed:",
          result.reason
        );
      }
    });

    return res.status(201).json({
      success: true,
      message: "Message sent successfully.",
      newMessage
    });
  } catch (error) {
    console.error("Send private message error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not send message."
    });
  }
};

// MARK A CONVERSATION AS READ
export const markConversationRead = async (req, res) => {
  try {
    const userId = getUserId(req);
    const conversationId = Number(req.params.id);

    if (!Number.isInteger(conversationId) || conversationId < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID."
      });
    }

    const [result] = await pool.query(
      `UPDATE conversation_participants
       SET last_read_at = CURRENT_TIMESTAMP
       WHERE conversation_id = ? AND user_id = ?`,
      [conversationId, userId]
    );

    if (!result.affectedRows) {
      return res.status(403).json({
        success: false,
        message: "You cannot access this conversation."
      });
    }

    return res.json({
      success: true,
      message: "Conversation marked as read."
    });
  } catch (error) {
    console.error("Mark conversation read error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not mark conversation as read."
    });
  }
};

// REPORT A MESSAGE
export const reportPrivateMessage = async (req, res) => {
  try {
    const userId = getUserId(req);
    const conversationId = Number(req.params.id);
    const messageId = Number(req.params.messageId);
    const reason = req.body.reason;

    if (
      !Number.isInteger(conversationId) ||
      conversationId < 1 ||
      !Number.isInteger(messageId) ||
      messageId < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation or message ID."
      });
    }

    if (typeof reason !== "string" || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a reason for reporting."
      });
    }

    if (reason.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Report reason is too long."
      });
    }

    const participant = await isConversationParticipant(
      pool,
      conversationId,
      userId
    );

    if (!participant) {
      return res.status(403).json({
        success: false,
        message: "You cannot report messages in this conversation."
      });
    }

    const [messages] = await pool.query(
      `SELECT id
       FROM conversation_messages
       WHERE id = ? AND conversation_id = ?
       LIMIT 1`,
      [messageId, conversationId]
    );

    if (!messages.length) {
      return res.status(404).json({
        success: false,
        message: "Message not found."
      });
    }

    await pool.query(
      `INSERT INTO message_reports
       (message_id, conversation_id, reporter_user_id, reason)
       VALUES (?, ?, ?, ?)`,
      [messageId, conversationId, userId, reason.trim()]
    );

    return res.status(201).json({
      success: true,
      message: "Message reported for admin review."
    });
  } catch (error) {
    console.error("Report message error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not report message."
    });
  }
};

