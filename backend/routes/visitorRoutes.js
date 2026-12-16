
import express from "express";
import pool from "../config/db.js";
import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// PUBLIC: A visitor can send a message without logging in.
router.post("/messages", async (req, res) => {
  try {
    const { name, email, phone, message } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Name and message are required."
      });
    }

    if (name.trim().length > 150) {
      return res.status(400).json({
        success: false,
        message: "Name must be 150 characters or fewer."
      });
    }

    if (email != null && (typeof email !== "string" || email.length > 150)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address."
      });
    }

    if (phone != null && (typeof phone !== "string" || phone.length > 30)) {
      return res.status(400).json({
        success: false,
        message: "Phone number must be 30 characters or fewer."
      });
    }

    if (message.trim().length > 10000) {
      return res.status(400).json({
        success: false,
        message: "Message is too long."
      });
    }

    await pool.query(
      `INSERT INTO visitor_messages (name, email, phone, message)
       VALUES (?, ?, ?, ?)`,
      [
        name.trim(),
        email?.trim() || null,
        phone?.trim() || null,
        message.trim()
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Your message has been sent successfully."
    });
  } catch (error) {
    console.error("Visitor message error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not send your message."
    });
  }
});

// ADMIN ONLY: View visitor messages.
router.get(
  "/messages",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const [messages] = await pool.query(
        `SELECT id, name, email, phone, message, is_read, created_at
         FROM visitor_messages
         ORDER BY created_at DESC`
      );

      return res.json({
        success: true,
        messages
      });
    } catch (error) {
      console.error("Get visitor messages error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Could not retrieve visitor messages."
      });
    }
  }
);

// ADMIN ONLY: Mark a visitor message as read.
router.patch(
  "/messages/:id/read",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({
          success: false,
          message: "Invalid message ID."
        });
      }

      const [result] = await pool.query(
        "UPDATE visitor_messages SET is_read = TRUE WHERE id = ?",
        [id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "Message not found."
        });
      }

      return res.json({
        success: true,
        message: "Message marked as read."
      });
    } catch (error) {
      console.error("Mark message read error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Could not update the message."
      });
    }
  }
);

// ADMIN ONLY: Delete a visitor message.
router.delete(
  "/messages/:id",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({
          success: false,
          message: "Invalid message ID."
        });
      }

      const [result] = await pool.query(
        "DELETE FROM visitor_messages WHERE id = ?",
        [id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: "Message not found."
        });
      }

      return res.json({
        success: true,
        message: "Message deleted successfully."
      });
    } catch (error) {
      console.error("Delete visitor message error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Could not delete the message."
      });
    }
  }
);

export default router;
