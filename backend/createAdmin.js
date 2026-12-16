
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import pool from "./config/db.js";

dotenv.config();

async function createAdmin() {
  try {
    const fullName = "School Administrator";
    const email = "admin@school.com";
    const password = "ChangeMe@12345";

    const [existing] = await pool.query(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );

    if (existing.length) {
      console.log("Admin account already exists.");
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await pool.query(
      `INSERT INTO users
       (full_name, email, password_hash, role, is_active)
       VALUES (?, ?, ?, 'admin', TRUE)`,
      [fullName, email, passwordHash]
    );

    console.log("Administrator account created successfully.");
    console.log("Email:", email);
    console.log("Temporary password:", password);
    console.log("Change this password before using the system in production.");
  } catch (error) {
    console.error("Admin creation failed:", error.message);
  } finally {
    await pool.end();
  }
}

createAdmin();
