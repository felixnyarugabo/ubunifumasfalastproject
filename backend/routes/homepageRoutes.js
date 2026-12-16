
import express from "express";
import pool from "../config/db.js";
import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// PUBLIC: Anyone can view the homepage content.
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM homepage_content WHERE id = 1 LIMIT 1"
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Homepage content has not been configured."
      });
    }

    return res.json({
      success: true,
      content: rows[0]
    });
  } catch (error) {
    console.error("Get homepage content error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not retrieve homepage content."
    });
  }
});

// ADMIN ONLY: Update homepage content.
router.put(
  "/",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const {
        hero_heading,
        hero_description,
        about_text,
        location_text,
        maps_url,
        phone_number,
        whatsapp_number
      } = req.body;

      if (
        typeof hero_heading !== "string" ||
        !hero_heading.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Homepage heading is required."
        });
      }

      const values = [
        hero_heading.trim(),
        hero_description ?? "",
        about_text ?? "",
        location_text ?? "",
        maps_url ?? "",
        phone_number ?? "",
        whatsapp_number ?? ""
      ];

      if (
        values.some(
          (value) => typeof value !== "string"
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "All homepage fields must be text."
        });
      }

      await pool.query(
        `UPDATE homepage_content
         SET hero_heading = ?,
             hero_description = ?,
             about_text = ?,
             location_text = ?,
             maps_url = ?,
             phone_number = ?,
             whatsapp_number = ?
         WHERE id = 1`,
        values
      );

      const [rows] = await pool.query(
        "SELECT * FROM homepage_content WHERE id = 1 LIMIT 1"
      );

      if (rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Homepage content record was not found."
        });
      }

      return res.json({
        success: true,
        message: "Homepage content updated successfully.",
        content: rows[0]
      });
    } catch (error) {
      console.error("Update homepage content error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Could not update homepage content."
      });
    }
  }
);

export default router;
