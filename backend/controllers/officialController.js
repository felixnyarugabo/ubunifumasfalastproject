import pool from "../config/db.js";
import bcrypt from "bcryptjs";
// Only the database-identified main administrator can manage officials.
export const requireMainAdmin = async (req, res, next) => {
  try {
    const [users] = await pool.query(
      `SELECT id
       FROM users
       WHERE id = ?
         AND role = 'admin'
         AND is_main_admin = 1
         AND is_active = 1`,
      [req.user.id]
    );
    if (!users.length) {
      return res.status(403).json({
        success: false,
        message: "Only the main administrator can manage officials."
      });
    }
    next();
  } catch (error) {
    console.error("Main administrator verification error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not verify administrator permissions."
    });
  }
};
// List all administrator accounts.
export const getOfficials = async (req, res) => {
  try {
    const [officials] = await pool.query(
      `SELECT id, full_name, email, is_active, is_main_admin, created_at
       FROM users
       WHERE role = 'admin'
       ORDER BY is_main_admin DESC, id ASC`
    );
    return res.json({ success: true, officials });
  } catch (error) {
    console.error("Get officials error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not retrieve officials."
    });
  }
};
// Create an additional administrator.
export const createOfficial = async (req, res) => {
  try {
    const { fullName, email, password } = req.body;
    if (
      typeof fullName !== "string" ||
      !fullName.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Full name, email and password are required."
      });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address."
      });
    }
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters."
      });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await pool.query(
      `INSERT INTO users
       (full_name, email, password_hash, role, is_active,
        approval_status, is_main_admin)
       VALUES (?, ?, ?, 'admin', 1, 'approved', 0)`,
      [fullName.trim(), normalizedEmail, passwordHash]
    );
    return res.status(201).json({
      success: true,
      message: "Official created successfully.",
      official: {
        id: result.insertId,
        fullName: fullName.trim(),
        email: normalizedEmail,
        role: "admin",
        isActive: true,
        isMainAdmin: false
      }
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists."
      });
    }
    console.error("Create official error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not create official."
    });
  }
};
// Activate or deactivate an additional official.
export const updateOfficialStatus = async (req, res) => {
  try {
    const officialId = Number(req.params.id);
    const { isActive } = req.body;
    if (!Number.isInteger(officialId) || officialId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid official ID."
      });
    }
    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false."
      });
    }
    const [officials] = await pool.query(
      `SELECT id, is_main_admin
       FROM users
       WHERE id = ? AND role = 'admin'`,
      [officialId]
    );
    if (!officials.length) {
      return res.status(404).json({
        success: false,
        message: "Official not found."
      });
    }
    if (Number(officials[0].is_main_admin) === 1) {
      return res.status(403).json({
        success: false,
        message: "The main administrator cannot be deactivated."
      });
    }
    await pool.query(
      `UPDATE users
       SET is_active = ?
       WHERE id = ? AND role = 'admin' AND is_main_admin = 0`,
      [isActive ? 1 : 0, officialId]
    );
    return res.json({
      success: true,
      message: isActive
        ? "Official activated successfully."
        : "Official deactivated successfully."
    });
  } catch (error) {
    console.error("Update official status error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not update official status."
    });
  }
};
