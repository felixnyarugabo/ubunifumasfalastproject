
import pool from "../config/db.js";

export const getSettings = async (req, res) => {
  try {
    const [settings] = await pool.query(
      "SELECT * FROM school_settings ORDER BY id DESC LIMIT 1"
    );

    res.json({
      success: true,
      settings: settings[0] || null
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const saveSettings = async (req, res) => {
  try {
    const {
      schoolName,
      registrationNumber,
      phone,
      email,
      address,
      academicYear,
      currentTerm,
      currency
    } = req.body;

    if (!schoolName || !academicYear || !currentTerm) {
      return res.status(400).json({
        success: false,
        message: "School name, academic year and current term are required"
      });
    }

    const [existing] = await pool.query(
      "SELECT id FROM school_settings ORDER BY id DESC LIMIT 1"
    );

    if (existing.length) {
      await pool.query(
        `UPDATE school_settings SET
          school_name = ?,
          registration_number = ?,
          phone = ?,
          email = ?,
          address = ?,
          academic_year = ?,
          current_term = ?,
          currency = ?
         WHERE id = ?`,
        [
          schoolName,
          registrationNumber || null,
          phone || null,
          email || null,
          address || null,
          academicYear,
          currentTerm,
          currency || "KES",
          existing[0].id
        ]
      );
    } else {
      await pool.query(
        `INSERT INTO school_settings
          (school_name, registration_number, phone, email,
           address, academic_year, current_term, currency)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          schoolName,
          registrationNumber || null,
          phone || null,
          email || null,
          address || null,
          academicYear,
          currentTerm,
          currency || "KES"
        ]
      );
    }

    res.json({
      success: true,
      message: "School settings saved successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const saveSchoolLogo = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid logo image."
      });
    }

    const logoPath = `/uploads/school/${req.file.filename}`;

    const [existing] = await pool.query(
      "SELECT id FROM school_settings ORDER BY id DESC LIMIT 1"
    );

    if (!existing.length) {
      return res.status(400).json({
        success: false,
        message: "Save school information before uploading the logo."
      });
    }

    await pool.query(
      "UPDATE school_settings SET logo_path = ? WHERE id = ?",
      [logoPath, existing[0].id]
    );

    res.json({
      success: true,
      message: "School logo uploaded successfully.",
      logoPath
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
