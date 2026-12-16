
import pool from "../config/db.js";

export const getExams = async (req, res) => {
  try {
    const [exams] = await pool.query(
      "SELECT * FROM exams ORDER BY id DESC"
    );

    res.json({ success: true, exams });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const getExamById = async (req, res) => {
  try {
    const [exams] = await pool.query(
      "SELECT * FROM exams WHERE id = ?",
      [req.params.id]
    );

    if (exams.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Exam not found"
      });
    }

    res.json({ success: true, exam: exams[0] });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const createExam = async (req, res) => {
  try {
    const {
      examName,
      examType,
      academicYear,
      term,
      startDate,
      endDate
    } = req.body;

    if (!examName || !examType || !academicYear || !term) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required exam details"
      });
    }

    const allowedTypes = ["Opener", "Midterm", "End-Term"];

    if (!allowedTypes.includes(examType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam type"
      });
    }

    const [result] = await pool.query(
      `INSERT INTO exams
       (exam_name, exam_type, academic_year, term, start_date, end_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        examName,
        examType,
        academicYear,
        term,
        startDate || null,
        endDate || null
      ]
    );

    res.status(201).json({
      success: true,
      message: "Exam created successfully",
      examId: result.insertId
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const updateExam = async (req, res) => {
  try {
    const {
      examName,
      examType,
      academicYear,
      term,
      startDate,
      endDate
    } = req.body;

    const allowedTypes = ["Opener", "Midterm", "End-Term"];

    if (examType && !allowedTypes.includes(examType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam type"
      });
    }

    const [result] = await pool.query(
      `UPDATE exams SET
       exam_name = ?,
       exam_type = ?,
       academic_year = ?,
       term = ?,
       start_date = ?,
       end_date = ?
       WHERE id = ?`,
      [
        examName,
        examType,
        academicYear,
        term,
        startDate || null,
        endDate || null,
        req.params.id
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Exam not found"
      });
    }

    res.json({
      success: true,
      message: "Exam updated successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const deleteExam = async (req, res) => {
  try {
    const [result] = await pool.query(
      "DELETE FROM exams WHERE id = ?",
      [req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Exam not found"
      });
    }

    res.json({
      success: true,
      message: "Exam deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Could not delete exam. It may already have student results."
    });
  }
};
