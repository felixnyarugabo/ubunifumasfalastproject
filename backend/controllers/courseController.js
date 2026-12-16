
import pool from "../config/db.js";

// TEACHER: Create a course
export const createCourse = async (req, res) => {
  try {
    const { title, description, subject_id, class_id, thumbnail } = req.body;

    if (!title || !subject_id) {
      return res.status(400).json({
        success: false,
        message: "Course title and subject are required."
      });
    }

    const [teachers] = await pool.query(
      "SELECT id FROM teachers WHERE user_id = ?",
      [req.user.id]
    );

    if (!teachers.length) {
      return res.status(403).json({
        success: false,
        message: "Teacher profile not found."
      });
    }

    const teacherId = teachers[0].id;

    const [result] = await pool.query(
      `INSERT INTO courses
       (title, description, teacher_id, subject_id, class_id, thumbnail)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        title,
        description || null,
        teacherId,
        subject_id,
        class_id || null,
        thumbnail || null
      ]
    );

    res.status(201).json({
      success: true,
      message: "Course created successfully.",
      courseId: result.insertId
    });
  } catch (error) {
    console.error("Create course error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create course."
    });
  }
};

// TEACHER: Get my courses
export const getMyCourses = async (req, res) => {
  try {
    const [teachers] = await pool.query(
      "SELECT id FROM teachers WHERE user_id = ?",
      [req.user.id]
    );

    if (!teachers.length) {
      return res.status(403).json({
        success: false,
        message: "Teacher profile not found."
      });
    }

    const [courses] = await pool.query(
      `SELECT
         c.*,
         s.subject_name,
         cl.class_name
       FROM courses c
       LEFT JOIN subjects s ON c.subject_id = s.id
       LEFT JOIN classes cl ON c.class_id = cl.id
       WHERE c.teacher_id = ?
       ORDER BY c.created_at DESC`,
      [teachers[0].id]
    );

    res.json({
      success: true,
      courses
    });
  } catch (error) {
    console.error("Get teacher courses error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch courses."
    });
  }
};

// PUBLIC: Get published courses
export const getPublishedCourses = async (req, res) => {
  try {
    const [courses] = await pool.query(
      `SELECT
         c.id,
         c.title,
         c.description,
         c.thumbnail,
         c.created_at,
         t.full_name AS teacher_name,
         s.subject_name,
         cl.class_name
       FROM courses c
       LEFT JOIN teachers t ON c.teacher_id = t.id
       LEFT JOIN subjects s ON c.subject_id = s.id
       LEFT JOIN classes cl ON c.class_id = cl.id
       WHERE c.status = 'published'
       ORDER BY c.created_at DESC`
    );

    res.json({
      success: true,
      courses
    });
  } catch (error) {
    console.error("Get published courses error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch published courses."
    });
  }
};

// TEACHER: Publish my course
export const publishCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    const [teachers] = await pool.query(
      "SELECT id FROM teachers WHERE user_id = ?",
      [req.user.id]
    );

    if (!teachers.length) {
      return res.status(403).json({
        success: false,
        message: "Teacher profile not found."
      });
    }

    const [result] = await pool.query(
      `UPDATE courses
       SET status = 'published'
       WHERE id = ? AND teacher_id = ?`,
      [courseId, teachers[0].id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Course not found or you do not own this course."
      });
    }

    return res.json({
      success: true,
      message: "Course published successfully."
    });

  } catch (error) {
    console.error("Publish course error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to publish course."
    });
  }
};