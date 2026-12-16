
import pool from "../config/db.js";
import fs from "fs/promises";
import path from "path";

// GET: Retrieve the latest 100 community messages
export const getCommunityMessages = async (req, res) => {
  try {
    const [messages] = await pool.query(
      `SELECT
          cm.id,
          cm.sender_id,
          cm.message_text,
          cm.attachment_url,
          cm.attachment_type,
          cm.created_at,
          u.full_name AS sender_name,
          u.role AS sender_role
       FROM community_messages cm
       INNER JOIN users u ON cm.sender_id = u.id
       ORDER BY cm.created_at DESC, cm.id DESC
       LIMIT 100`
    );

    return res.json({
      success: true,
      messages: messages.reverse()
    });
  } catch (error) {
    console.error("Get community messages error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load community messages."
    });
  }
};

// POST: Send a text message or a message with an attachment
export const sendCommunityMessage = async (req, res) => {
  try {
    const messageText = (req.body.message_text || "").trim();

    if (!messageText && !req.file) {
      return res.status(400).json({
        success: false,
        message: "Write a message or attach a file."
      });
    }

    let attachmentUrl = null;
    let attachmentType = null;

    if (req.file) {
      const mimeType = req.file.mimetype;

      if (mimeType.startsWith("image/")) {
        attachmentType = "image";
      } else if (mimeType.startsWith("video/")) {
        attachmentType = "video";
      } else if (mimeType.startsWith("audio/")) {
        attachmentType = "audio";
      } else {
        await fs.unlink(req.file.path);

        return res.status(400).json({
          success: false,
          message: "Only image, video, and audio files are allowed."
        });
      }

      attachmentUrl = `/uploads/community/${req.file.filename}`;
    }

    const [result] = await pool.query(
      `INSERT INTO community_messages
       (sender_id, message_text, attachment_url, attachment_type)
       VALUES (?, ?, ?, ?)`,
      [
        req.user.id,
        messageText || null,
        attachmentUrl,
        attachmentType
      ]
    );

    const [rows] = await pool.query(
      `SELECT
          cm.id,
          cm.sender_id,
          cm.message_text,
          cm.attachment_url,
          cm.attachment_type,
          cm.created_at,
          u.full_name AS sender_name,
          u.role AS sender_role
       FROM community_messages cm
       INNER JOIN users u ON cm.sender_id = u.id
       WHERE cm.id = ?`,
      [result.insertId]
    );

    const message = rows[0];

    const io = req.app.get("io");

    io.to("school-community").emit("new-message", message);

    return res.status(201).json({
      success: true,
      message: "Message sent successfully.",
      data: message
    });
  } catch (error) {
    console.error("Send community message error:", error);

    if (req.file) {
      await fs.unlink(req.file.path).catch(() => {});
    }

    return res.status(500).json({
      success: false,
      message: "Failed to send community message."
    });
  }
};

// DELETE:
// Admins can delete any message.
// Teachers and students can delete only their own messages.
// Current role is checked directly from MySQL.
export const deleteCommunityMessage = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID."
      });
    }

    // Get the current user's role from MySQL.
    const [users] = await pool.query(
      `SELECT id, role
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [req.user.id]
    );

    if (!users.length) {
      return res.status(401).json({
        success: false,
        message: "User account not found."
      });
    }

    const currentUser = users[0];
    const currentUserId = Number(currentUser.id);
    const currentRole = String(currentUser.role).toLowerCase();

    // Find the requested message.
    const [messages] = await pool.query(
      `SELECT id, sender_id, attachment_url
       FROM community_messages
       WHERE id = ?
       LIMIT 1`,
      [id]
    );

    if (!messages.length) {
      return res.status(404).json({
        success: false,
        message: "Message not found."
      });
    }

    const message = messages[0];

    // Diagnostic information.
    console.log("COMMUNITY DELETE PERMISSION CHECK:", {
      tokenUserId: req.user.id,
      databaseUserId: currentUserId,
      databaseRole: currentRole,
      messageId: Number(message.id),
      messageSenderId: Number(message.sender_id)
    });

    const isAdmin = currentRole === "admin";
    const isOwner =
      Number(message.sender_id) === currentUserId;

    // Only admins or the original sender can delete.
    if (!isAdmin && !isOwner) {
      console.log("COMMUNITY DELETE BLOCKED:", {
        userId: currentUserId,
        role: currentRole,
        messageId: Number(message.id)
      });

      return res.status(403).json({
        success: false,
        message: "You can only delete your own messages."
      });
    }

    // Delete message from MySQL.
    await pool.query(
      "DELETE FROM community_messages WHERE id = ?",
      [id]
    );

    // Delete attachment if one exists.
    const attachmentUrl = message.attachment_url;

    if (
      attachmentUrl &&
      attachmentUrl.startsWith("/uploads/community/")
    ) {
      const filename = path.basename(attachmentUrl);

      const filePath = path.join(
        process.cwd(),
        "uploads",
        "community",
        filename
      );

      await fs.unlink(filePath).catch((error) => {
        console.error("Attachment deletion error:", error);
      });
    }

    // Notify all connected community members.
    const io = req.app.get("io");

    io.to("school-community").emit("message-deleted", {
      id: Number(id)
    });

    console.log("COMMUNITY MESSAGE DELETED:", {
      messageId: Number(id),
      deletedBy: currentUserId,
      role: currentRole
    });

    return res.json({
      success: true,
      message: "Community message deleted successfully."
    });

  } catch (error) {
    console.error("Delete community message error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete community message."
    });
  }
};
