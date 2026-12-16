
import pool from "../config/db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { sendPasswordResetEmail } from "../services/emailService.js";

// STUDENT REGISTRATION
export const registerStudent = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const {
      firstName, lastName, email, password,
      gender, dateOfBirth, address
    } = req.body;

    if (!firstName?.trim() || !lastName?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "First name, last name, email or password are required."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(password, 12);

    await connection.beginTransaction();

    const fullName = `${firstName.trim()} ${lastName.trim()}`;

    const [userResult] = await connection.query(
      `INSERT INTO users
       (full_name, email, password_hash, role, is_active)
       VALUES (?, ?, ?, 'student', 0)`,
      [fullName, normalizedEmail, passwordHash]
    );

    await connection.query(
      `INSERT INTO students
       (user_id, first_name, last_name, gender, date_of_birth, address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userResult.insertId,
        firstName.trim(),
        lastName.trim(),
        gender || null,
        dateOfBirth || null,
        address || null
      ]
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Registration successful. Your account is awaiting admissions approval."
    });

  } catch (error) {
    await connection.rollback();

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "This email address is already registered."
      });
    }

    console.error("Student registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Student registration failed."
    });

  } finally {
    connection.release();
  }
};


// TEACHER REGISTRATION
export const registerTeacher = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const {
      fullName, email, password,
      phone, gender, qualification
    } = req.body;

    if (!fullName?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "Full name, email and password are required."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(password, 12);

    await connection.beginTransaction();

    const [userResult] = await connection.query(
      `INSERT INTO users
       (full_name, email, password_hash, role, is_active)
       VALUES (?, ?, ?, 'teacher', 0)`,
      [fullName.trim(), normalizedEmail, passwordHash]
    );

    await connection.query(
      `INSERT INTO teachers
       (user_id, full_name, email, phone, gender, qualification)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userResult.insertId,
        fullName.trim(),
        normalizedEmail,
        phone || null,
        gender || null,
        qualification || null
      ]
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Registration successful. Your account is awaiting administrator approval."
    });

  } catch (error) {
    await connection.rollback();

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "This email address is already registered."
      });
    }

    console.error("Teacher registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Teacher registration failed."
    });

  } finally {
    connection.release();
  }
};


// SHARED LOGIN: ADMIN, TEACHER AND STUDENT
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    const [users] = await pool.query(
      `SELECT id, full_name, email, password_hash,
              role, is_active, approval_status, is_main_admin
       FROM users
       WHERE email = ?`,
      [email.trim().toLowerCase()]
    );

    if (!users.length) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const user = users[0];

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    if (
      !user.is_active ||
      (user.role !== "admin" && user.approval_status !== "approved")
    ) {
      return res.status(403).json({
        success: false,
        message:
          user.approval_status === "rejected"
            ? "Your application has been rejected. Contact the school administration."
            : "Your account is awaiting approval or is inactive. Contact the school administration."
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        isMainAdmin: Number(user.is_main_admin) === 1
      },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    return res.json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        role: user.role,
        isMainAdmin: Number(user.is_main_admin) === 1
      }
    });

  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed."
    });
  }
};


// REQUEST PASSWORD RESET
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide your email address."
      });
    }

    // Do not create reset tokens when email is not configured.
    if (!process.env.EMAIL_USER || !process.env.EMAIL_APP_PASSWORD) {
      return res.status(503).json({
        success: false,
        message: "Password recovery email service is not configured yet."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [users] = await pool.query(
      `SELECT id, full_name, email
       FROM users
       WHERE email = ?`,
      [normalizedEmail]
    );

    // Use the same response whether the account exists or not.
    const genericMessage =
      "If an account exists with that email, a password reset link will be sent.";

    if (!users.length) {
      return res.json({
        success: true,
        message: genericMessage
      });
    }

    const user = users[0];

    // Generate a secure random token.
    const resetToken = crypto.randomBytes(32).toString("hex");

    // Store only the SHA-256 hash.
    const resetTokenHash = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    await pool.query(
      `UPDATE users
       SET reset_token_hash = ?,
           reset_token_expires_at = DATE_ADD(NOW(), INTERVAL 15 MINUTE)
       WHERE id = ?`,
      [resetTokenHash, user.id]
    );

    const frontendUrl = (
      process.env.FRONTEND_URL || "http://localhost:5173"
    ).replace(/\/$/, "");

    const resetUrl =
      `${frontendUrl}/reset-password?token=${resetToken}`;

    try {
      await sendPasswordResetEmail({
        to: user.email,
        fullName: user.full_name,
        resetUrl
      });
    } catch (emailError) {
      // Remove the unusable token if email delivery fails.
      await pool.query(
        `UPDATE users
         SET reset_token_hash = NULL,
             reset_token_expires_at = NULL
         WHERE id = ?`,
        [user.id]
      );

      throw emailError;
    }

    return res.json({
      success: true,
      message: genericMessage
    });

  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not process your password reset request."
    });
  }
};


// RESET PASSWORD
export const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Reset token and new password are required."
      });
    }

    if (typeof newPassword !== "string" || newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters."
      });
    }

    const resetTokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const passwordHash = await bcrypt.hash(newPassword, 12);

    const [result] = await pool.query(
      `UPDATE users
       SET password_hash = ?,
           reset_token_hash = NULL,
           reset_token_expires_at = NULL
       WHERE reset_token_hash = ?
         AND reset_token_expires_at > NOW()`,
      [passwordHash, resetTokenHash]
    );

    if (result.affectedRows === 0) {
      return res.status(400).json({
        success: false,
        message: "Reset link is invalid or has expired. Please request another one."
      });
    }

    return res.json({
      success: true,
      message: "Your password has been reset successfully. You can now log in."
    });

  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not reset your password."
    });
  }
};


// GET PROFILE
export const getProfile = async (req, res) => {
  try {
    const [users] = await pool.query(
      `SELECT id, full_name, email, role, is_active, is_main_admin
       FROM users
       WHERE id = ?`,
      [req.user.id]
    );

    if (!users.length) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    return res.json({
      success: true,
      user: {
        ...users[0],
        isMainAdmin: Number(users[0].is_main_admin) === 1
      }
    });

  } catch (error) {
    console.error("Profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve profile."
    });
  }
};



// CHANGE PASSWORD FOR LOGGED-IN USER
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Current password and new password are required."
      });
    }

    if (typeof newPassword !== "string" || newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must contain at least 8 characters."
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: "Your new password must be different from your current password."
      });
    }

    // Find the currently logged-in user.
    const [users] = await pool.query(
      `SELECT id, password_hash FROM users WHERE id = ?`,
      [req.user.id]
    );

    if (!users.length) {
      return res.status(404).json({
        success: false,
        message: "User account not found."
      });
    }

    const user = users[0];

    // Verify the current password.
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

    // Hash the new password before saving it.
    const newPasswordHash = await bcrypt.hash(newPassword, 12);

    await pool.query(
      `UPDATE users SET password_hash = ? WHERE id = ?`,
      [newPasswordHash, req.user.id]
    );

    return res.json({
      success: true,
      message: "Password changed successfully."
    });

  } catch (error) {
    console.error("Change password error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not change your password."
    });
  }
};



