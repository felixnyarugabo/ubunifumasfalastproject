import pool from "../config/db.js";
import fs from "fs";

// TEACHER: Upload learning material
export const uploadMaterial = async (req, res) => {
  try {
    const { lesson_id, title, material_type } = req.body;

    if (!lesson_id || !title || !material_type || !req.file) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      return res.status(400).json({
        success: false,
        message: "Lesson, title, material type and file are required."
      });
    }

    const allowedTypes = ["pdf", "video", "document"];

    if (!allowedTypes.includes(material_type)) {
      fs.unlinkSync(req.file.path);

      return res.status(400).json({
        success: false,
        message: "Invalid material type."
      });
    }

    // Find teacher profile
    const [teachers] = await pool.query(
      "SELECT id FROM teachers WHERE user_id = ?",
      [req.user.id]
    );

    if (!teachers.length) {
      fs.unlinkSync(req.file.path);

      return res.status(403).json({
        success: false,
        message: "Teacher profile not found."
      });
    }

    // Verify that this lesson belongs to the teacher
    const [lessons] = await pool.query(
      `SELECT cl.id
       FROM course_lessons cl
       INNER JOIN courses c ON cl.course_id = c.id
       WHERE cl.id = ? AND c.teacher_id = ?`,
      [lesson_id, teachers[0].id]
    );

    if (!lessons.length) {
      fs.unlinkSync(req.file.path);

      return res.status(403).json({
        success: false,
        message: "You cannot upload materials to this lesson."
      });
    }

    const fileUrl = `/uploads/materials/${req.file.filename}`;

    const [result] = await pool.query(
      `INSERT INTO course_materials
       (lesson_id, title, material_type, file_url)
       VALUES (?, ?, ?, ?)`,
      [lesson_id, title, material_type, fileUrl]
    );

    return res.status(201).json({
      success: true,
      message: "Learning material uploaded successfully.",
      materialId: result.insertId,
      fileUrl
    });

  } catch (error) {
    console.error("Upload material error:", error);

    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    return res.status(500).json({
      success: false,
      message: "Failed to upload learning material."
    });
  }
};


// VIEW: Get materials for a lesson
export const getLessonMaterials = async (req, res) => {
  try {
    const { lessonId } = req.params;

    const [materials] = await pool.query(
      `SELECT id, lesson_id, title, material_type,
              file_url, created_at
       FROM course_materials
       WHERE lesson_id = ?
       ORDER BY created_at DESC`,
      [lessonId]
    );

    return res.json({
      success: true,
      materials
    });

  } catch (error) {
    console.error("Get materials error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch learning materials."
    });
  }
};