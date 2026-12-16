import pool from "../config/db.js";
import bcrypt from "bcryptjs";
export const changeEmail = async (req, res) => {
  try {
    const { currentPassword, newEmail } = req.body;
    if (
      typeof currentPassword !== "string" ||
      !currentPassword ||
      typeof newEmail !== "string" ||
      !newEmail.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Current password and new email are required."
      });
    }
    const normalizedEmail = newEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address."
      });
    }
    const [users] = await pool.query(
      `SELECT id, email, password_hash
       FROM users
       WHERE id = ?`,
      [req.user.id]
    );
    if (!users.length) {
      return res.status(404).json({
        success: false,
        message: "User account not found."
      });
    }
    const user = users[0];
    const passwordMatches = await bcrypt.compare(
      currentPassword,
      user.password_hash
    );
    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Your current password is incorrect."
      });
    }
    if (user.email.toLowerCase() === normalizedEmail) {
      return res.status(400).json({
        success: false,
        message: "Your new email must be different from your current email."
      });
    }
    await pool.query(
      `UPDATE users SET email = ? WHERE id = ?`,
      [normalizedEmail, req.user.id]
    );
    return res.json({
      success: true,
      message: "Email address changed successfully.",
      email: normalizedEmail
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "This email address is already in use."
      });
    }
    console.error("Change email error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not change your email address."
    });
  }
};
