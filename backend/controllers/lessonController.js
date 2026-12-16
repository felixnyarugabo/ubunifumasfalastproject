
import pool from "../config/db.js";

// TEACHER: Add a lesson to a course
export const createLesson = async (req, res) => {
  try {
    const { course_id, title, description, lesson_order } = req.body;

    if (!course_id || !title) {
      return res.status(400).json({
        success: false,
        message: "Course ID and lesson title are required."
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

    const [courses] = await pool.query(
      "SELECT id FROM courses WHERE id = ? AND teacher_id = ?",
      [course_id, teachers[0].id]
    );

    if (!courses.length) {
      return res.status(403).json({
        success: false,
        message: "You cannot add lessons to this course."
      });
    }

    const [result] = await pool.query(
      `INSERT INTO course_lessons
       (course_id, title, description, lesson_order)
       VALUES (?, ?, ?, ?)`,
      [
        course_id,
        title,
        description || null,
        lesson_order || 1
      ]
    );

    res.status(201).json({
      success: true,
      message: "Lesson created successfully.",
      lessonId: result.insertId
    });
  } catch (error) {
    console.error("Create lesson error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create lesson."
    });
  }
};

// VIEW: Get lessons in a course
export const getCourseLessons = async (req, res) => {
  try {
    const { courseId } = req.params;

    const [lessons] = await pool.query(
      `SELECT id, course_id, title, description,
              lesson_order, created_at
       FROM course_lessons
       WHERE course_id = ?
       ORDER BY lesson_order ASC, id ASC`,
      [courseId]
    );

    res.json({
      success: true,
      lessons
    });
  } catch (error) {
    console.error("Get lessons error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch lessons."
    });
  }
};

// TEACHER: Delete a lesson
export const deleteLesson = async (req, res) => {
  try {
    const { lessonId } = req.params;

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
      `DELETE cl FROM course_lessons cl
       INNER JOIN courses c ON cl.course_id = c.id
       WHERE cl.id = ? AND c.teacher_id = ?`,
      [lessonId, teachers[0].id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Lesson not found or you do not own this lesson."
      });
    }

    res.json({
      success: true,
      message: "Lesson deleted successfully."
    });
  } catch (error) {
    console.error("Delete lesson error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete lesson."
    });
  }
};
