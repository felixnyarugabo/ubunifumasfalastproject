
import pool from "../config/db.js";

// ADMIN: Get all courses
export const getAdminCourses = async (req, res) => {
  try {
    const [courses] = await pool.query(
      `SELECT
         c.*,
         t.full_name AS teacher_name,
         s.subject_name,
         cl.class_name
       FROM courses c
       LEFT JOIN teachers t ON c.teacher_id = t.id
       LEFT JOIN subjects s ON c.subject_id = s.id
       LEFT JOIN classes cl ON c.class_id = cl.id
       ORDER BY c.created_at DESC`
    );

    res.json({
      success: true,
      courses
    });
  } catch (error) {
    console.error("Get admin courses error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch courses."
    });
  }
};

// ADMIN: Create a course
export const createAdminCourse = async (req, res) => {
  try {
    const { title, description } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Course title is required."
      });
    }

    const thumbnail = req.file
      ? `/uploads/courses/${req.file.filename}`
      : null;

    const [result] = await pool.query(
      `INSERT INTO courses
       (title, description, teacher_id, subject_id, class_id, thumbnail, status)
       VALUES (?, ?, NULL, NULL, NULL, ?, 'draft')`,
      [
        title.trim(),
        description?.trim() || null,
        thumbnail
      ]
    );

    res.status(201).json({
      success: true,
      message: "Course created successfully.",
      courseId: result.insertId
    });
  } catch (error) {
    console.error("Create admin course error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create course."
    });
  }
};

// ADMIN: Publish or unpublish a course
export const updateAdminCourseStatus = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { status } = req.body;

    if (!["draft", "published", "archived"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course status."
      });
    }

    const [result] = await pool.query(
      "UPDATE courses SET status = ? WHERE id = ?",
      [status, courseId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Course not found."
      });
    }

    res.json({
      success: true,
      message: status === "published"
        ? "Course published successfully."
        : "Course status updated successfully."
    });
  } catch (error) {
    console.error("Update admin course status error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update course status."
    });
  }
};
