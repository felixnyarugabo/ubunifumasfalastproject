
import pool from "../config/db.js";

export const getResults = async (req, res) => {
  try {
    const [results] = await pool.query(`
      SELECT
        r.*,
        CONCAT(s.first_name, ' ', s.last_name) AS student_name,
        sub.subject_name,
        e.exam_name,
        e.exam_type
      FROM results r
      JOIN students s ON r.student_id = s.id
      JOIN subjects sub ON r.subject_id = sub.id
      JOIN exams e ON r.exam_id = e.id
      ORDER BY r.id DESC
    `);

    res.json({ success: true, results });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getResultById = async (req, res) => {
  try {
    const [results] = await pool.query(
      "SELECT * FROM results WHERE id = ?",
      [req.params.id]
    );

    if (!results.length) {
      return res.status(404).json({
        success: false,
        message: "Result not found"
      });
    }

    res.json({ success: true, result: results[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createResult = async (req, res) => {
  try {
    const {
      studentId,
      subjectId,
      examId,
      marks,
      maxMarks,
      remarks
    } = req.body;

    if (
      !studentId || !subjectId || !examId ||
      marks === undefined || maxMarks === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required result details"
      });
    }

    const score = Number(marks);
    const maximum = Number(maxMarks);

    if (
      !Number.isFinite(score) ||
      !Number.isFinite(maximum) ||
      maximum <= 0 ||
      score < 0 ||
      score > maximum
    ) {
      return res.status(400).json({
        success: false,
        message: "Marks must be between 0 and the maximum marks"
      });
    }

    const percentage = (score / maximum) * 100;

    const grade =
      percentage >= 80 ? "A" :
      percentage >= 70 ? "B" :
      percentage >= 60 ? "C" :
      percentage >= 50 ? "D" : "E";

    const [result] = await pool.query(
      `INSERT INTO results
       (student_id, subject_id, exam_id, marks, max_marks, grade, remarks)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        studentId,
        subjectId,
        examId,
        score,
        maximum,
        grade,
        remarks || null
      ]
    );

    res.status(201).json({
      success: true,
      message: "Result recorded successfully",
      resultId: result.insertId,
      grade
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "This student's result for this subject and exam already exists"
      });
    }

    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateResult = async (req, res) => {
  try {
    const {
      marks,
      maxMarks,
      remarks
    } = req.body;

    const score = Number(marks);
    const maximum = Number(maxMarks);

    if (
      !Number.isFinite(score) ||
      !Number.isFinite(maximum) ||
      maximum <= 0 ||
      score < 0 ||
      score > maximum
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide valid marks and maximum marks"
      });
    }

    const percentage = (score / maximum) * 100;

    const grade =
      percentage >= 80 ? "A" :
      percentage >= 70 ? "B" :
      percentage >= 60 ? "C" :
      percentage >= 50 ? "D" : "E";

    const [result] = await pool.query(
      `UPDATE results
       SET marks = ?, max_marks = ?, grade = ?, remarks = ?
       WHERE id = ?`,
      [score, maximum, grade, remarks || null, req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: "Result not found"
      });
    }

    res.json({
      success: true,
      message: "Result updated successfully",
      grade
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteResult = async (req, res) => {
  try {
    const [result] = await pool.query(
      "DELETE FROM results WHERE id = ?",
      [req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: "Result not found"
      });
    }

    res.json({
      success: true,
      message: "Result deleted successfully"
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
