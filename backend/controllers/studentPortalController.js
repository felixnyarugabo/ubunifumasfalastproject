
import pool from "../config/db.js";

// HELPER: FIND STUDENT PROFILE
const findStudent = async (userId) => {
  const [students] = await pool.query(
    `SELECT *
     FROM students
     WHERE user_id = ?
     LIMIT 1`,
    [userId]
  );

  return students[0] || null;
};

// GET STUDENT PROFILE
export const getMyStudentProfile = async (req, res) => {
  try {
    const student = await findStudent(req.user.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found."
      });
    }

    return res.json({
      success: true,
      student
    });
  } catch (error) {
    console.error("Get student profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve student profile."
    });
  }
};

// GET PUBLISHED COURSES
export const getPublishedStudentCourses = async (req, res) => {
  try {
    const [courses] = await pool.query(
      `SELECT *
       FROM courses
       WHERE status = 'published'
       ORDER BY created_at DESC`
    );

    return res.json({
      success: true,
      courses
    });
  } catch (error) {
    console.error("Get published courses error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve published courses."
    });
  }
};

// ENROLL STUDENT IN A COURSE
export const enrollInCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    const student = await findStudent(req.user.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found."
      });
    }

    const [courses] = await pool.query(
      `SELECT id
       FROM courses
       WHERE id = ? AND status = 'published'`,
      [courseId]
    );

    if (!courses.length) {
      return res.status(404).json({
        success: false,
        message: "Published course not found."
      });
    }

    const [existing] = await pool.query(
      `SELECT id, status
       FROM course_enrollments
       WHERE student_id = ? AND course_id = ?
       LIMIT 1`,
      [student.id, courseId]
    );

    if (existing.length) {
      if (existing[0].status === "cancelled") {
        await pool.query(
          `UPDATE course_enrollments
           SET status = 'active'
           WHERE id = ?`,
          [existing[0].id]
        );

        return res.json({
          success: true,
          message: "You have been enrolled in this course."
        });
      }

      return res.json({
        success: true,
        message: "You are already enrolled in this course."
      });
    }

    await pool.query(
      `INSERT INTO course_enrollments
       (student_id, course_id, status)
       VALUES (?, ?, 'active')`,
      [student.id, courseId]
    );

    return res.status(201).json({
      success: true,
      message: "Successfully enrolled in the course."
    });
  } catch (error) {
    console.error("Course enrollment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to enroll in course."
    });
  }
};

// GET STUDENT'S ENROLLED COURSES
export const getMyEnrolledCourses = async (req, res) => {
  try {
    const student = await findStudent(req.user.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found."
      });
    }

    const [courses] = await pool.query(
      `SELECT
         c.*,
         e.id AS enrollment_id,
         e.enrollment_date,
         e.status AS enrollment_status
       FROM course_enrollments e
       INNER JOIN courses c ON c.id = e.course_id
       WHERE e.student_id = ?
         AND e.status IN ('active', 'completed')
       ORDER BY e.enrollment_date DESC`,
      [student.id]
    );

    return res.json({
      success: true,
      courses
    });
  } catch (error) {
    console.error("Get enrolled courses error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve enrolled courses."
    });
  }
};

// GET COURSE LESSONS AND STUDENT PROGRESS
export const getStudentCourseLessons = async (req, res) => {
  try {
    const { courseId } = req.params;

    const student = await findStudent(req.user.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found."
      });
    }

    const [enrollments] = await pool.query(
      `SELECT id
       FROM course_enrollments
       WHERE student_id = ?
         AND course_id = ?
         AND status IN ('active', 'completed')
       LIMIT 1`,
      [student.id, courseId]
    );

    if (!enrollments.length) {
      return res.status(403).json({
        success: false,
        message: "You are not enrolled in this course."
      });
    }

    const [lessons] = await pool.query(
      `SELECT
         cl.*,
         CASE
           WHEN p.id IS NULL THEN 0
           ELSE 1
         END AS is_completed,
         p.completed_at
       FROM course_lessons cl
       LEFT JOIN student_lesson_progress p
         ON p.lesson_id = cl.id
         AND p.student_id = ?
       WHERE cl.course_id = ?
       ORDER BY cl.lesson_order ASC`,
      [student.id, courseId]
    );

    const totalLessons = lessons.length;

    const completedLessons = lessons.filter(
      lesson => Number(lesson.is_completed) === 1
    ).length;

    const remainingLessons = totalLessons - completedLessons;

    const percentage = totalLessons === 0
      ? 0
      : Math.round((completedLessons / totalLessons) * 100);

    return res.json({
      success: true,
      lessons,
      progress: {
        totalLessons,
        completedLessons,
        remainingLessons,
        percentage
      }
    });
  } catch (error) {
    console.error("Get student course lessons error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve course lessons."
    });
  }
};

// GET LESSON MATERIALS
export const getStudentLessonMaterials = async (req, res) => {
  try {
    const { lessonId } = req.params;

    const student = await findStudent(req.user.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found."
      });
    }

    const [lessons] = await pool.query(
      `SELECT cl.id
       FROM course_lessons cl
       INNER JOIN course_enrollments e
         ON e.course_id = cl.course_id
       WHERE cl.id = ?
         AND e.student_id = ?
         AND e.status IN ('active', 'completed')
       LIMIT 1`,
      [lessonId, student.id]
    );

    if (!lessons.length) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this lesson."
      });
    }

    const [materials] = await pool.query(
      `SELECT *
       FROM course_materials
       WHERE lesson_id = ?
       ORDER BY created_at ASC`,
      [lessonId]
    );

    return res.json({
      success: true,
      materials
    });
  } catch (error) {
    console.error("Get lesson materials error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve lesson materials."
    });
  }
};

// MARK LESSON AS COMPLETED
export const completeStudentLesson = async (req, res) => {
  try {
    const { lessonId } = req.params;

    const student = await findStudent(req.user.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found."
      });
    }

    const [lessons] = await pool.query(
      `SELECT cl.id
       FROM course_lessons cl
       INNER JOIN course_enrollments e
         ON e.course_id = cl.course_id
       WHERE cl.id = ?
         AND e.student_id = ?
         AND e.status IN ('active', 'completed')
       LIMIT 1`,
      [lessonId, student.id]
    );

    if (!lessons.length) {
      return res.status(403).json({
        success: false,
        message: "You are not enrolled in this lesson's course."
      });
    }

    await pool.query(
      `INSERT IGNORE INTO student_lesson_progress
       (student_id, lesson_id)
       VALUES (?, ?)`,
      [student.id, lessonId]
    );

    return res.json({
      success: true,
      message: "Lesson marked as completed."
    });
  } catch (error) {
    console.error("Complete lesson error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to mark lesson as completed."
    });
  }
};

// MARK LESSON AS INCOMPLETE
export const uncompleteStudentLesson = async (req, res) => {
  try {
    const { lessonId } = req.params;

    const student = await findStudent(req.user.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found."
      });
    }

    const [lessons] = await pool.query(
      `SELECT cl.id
       FROM course_lessons cl
       INNER JOIN course_enrollments e
         ON e.course_id = cl.course_id
       WHERE cl.id = ?
         AND e.student_id = ?
         AND e.status IN ('active', 'completed')
       LIMIT 1`,
      [lessonId, student.id]
    );

    if (!lessons.length) {
      return res.status(403).json({
        success: false,
        message: "You are not enrolled in this lesson's course."
      });
    }

    await pool.query(
      `DELETE FROM student_lesson_progress
       WHERE student_id = ? AND lesson_id = ?`,
      [student.id, lessonId]
    );

    return res.json({
      success: true,
      message: "Lesson marked as incomplete."
    });
  } catch (error) {
    console.error("Uncomplete lesson error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to mark lesson as incomplete."
    });
  }
};

// GENERATE OR RETRIEVE COURSE COMPLETION CERTIFICATE
export const getCourseCertificate = async (req, res) => {
  try {
    const { courseId } = req.params;

    const [students] = await pool.query(
      `SELECT s.id, s.first_name, s.last_name
       FROM students s
       INNER JOIN course_enrollments e
         ON e.student_id = s.id
       WHERE s.user_id = ?
         AND e.course_id = ?
         AND e.status IN ('active', 'completed')
       LIMIT 1`,
      [req.user.id, courseId]
    );

    if (!students.length) {
      return res.status(403).json({
        success: false,
        message: "You are not enrolled in this course."
      });
    }

    const student = students[0];

    const [courses] = await pool.query(
      `SELECT id, title
       FROM courses
       WHERE id = ?`,
      [courseId]
    );

    if (!courses.length) {
      return res.status(404).json({
        success: false,
        message: "Course not found."
      });
    }

    const [progress] = await pool.query(
      `SELECT
         COUNT(cl.id) AS total_lessons,
         COUNT(p.id) AS completed_lessons
       FROM course_lessons cl
       LEFT JOIN student_lesson_progress p
         ON p.lesson_id = cl.id
         AND p.student_id = ?
       WHERE cl.course_id = ?`,
      [student.id, courseId]
    );

    const totalLessons = Number(progress[0].total_lessons);
    const completedLessons = Number(progress[0].completed_lessons);

    if (totalLessons === 0 || completedLessons !== totalLessons) {
      return res.status(400).json({
        success: false,
        message: "Complete all course lessons to receive your certificate.",
        totalLessons,
        completedLessons
      });
    }

    const [existing] = await pool.query(
      `SELECT *
       FROM course_certificates
       WHERE student_id = ? AND course_id = ?
       LIMIT 1`,
      [student.id, courseId]
    );

    if (existing.length) {
      return res.json({
        success: true,
        message: "Certificate already issued.",
        certificate: {
          ...existing[0],
          student_name: `${student.first_name} ${student.last_name}`,
          course_title: courses[0].title
        }
      });
    }

    const certificateNumber =
      `MASFA-${courseId}-${student.id}-${Date.now()}`;

    const [result] = await pool.query(
      `INSERT INTO course_certificates
       (student_id, course_id, certificate_number)
       VALUES (?, ?, ?)`,
      [student.id, courseId, certificateNumber]
    );

    const [certificates] = await pool.query(
      `SELECT *
       FROM course_certificates
       WHERE id = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: "Congratulations! Your certificate has been issued.",
      certificate: {
        ...certificates[0],
        student_name: `${student.first_name} ${student.last_name}`,
        course_title: courses[0].title
      }
    });
  } catch (error) {
    console.error("Course certificate error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate course certificate."
    });
  }
};
