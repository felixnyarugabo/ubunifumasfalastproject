
import pool from "../config/db.js";

// GET ALL CLASSES
export const getClasses = async (req, res) => {
    try {
        const [classes] = await pool.query(`
            SELECT
                classes.*,
                teachers.full_name AS class_teacher
            FROM classes
            LEFT JOIN teachers
                ON classes.teacher_id = teachers.id
            ORDER BY classes.id DESC
        `);

        res.json({ success: true, classes });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve classes."
        });
    }
};

// GET ONE CLASS
export const getClassById = async (req, res) => {
    try {
        const [classes] = await pool.query(
            "SELECT * FROM classes WHERE id = ?",
            [req.params.id]
        );

        if (!classes.length) {
            return res.status(404).json({
                success: false,
                message: "Class not found."
            });
        }

        res.json({ success: true, class: classes[0] });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve class."
        });
    }
};


export const createClass = async (req, res) => {
  try {
    const { className, academicYear, capacity } = req.body;

    if (!className || !academicYear) {
      return res.status(400).json({
        success: false,
        message: "Class name and academic year are required."
      });
    }

    const [result] = await pool.query(
      `INSERT INTO classes
       (class_name, teacher_id, academic_year, capacity)
       VALUES (?, NULL, ?, ?)`,
      [className, academicYear, capacity || 40]
    );

    res.status(201).json({
      success: true,
      message: "Class created successfully.",
      classId: result.insertId
    });

  } catch (error) {
    console.error("CREATE CLASS ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create class."
    });
  }
};



// UPDATE CLASS
export const updateClass = async (req, res) => {
    try {
        const {
            className,
            teacherId,
            academicYear,
            capacity
        } = req.body;

        if (!className || !academicYear) {
            return res.status(400).json({
                success: false,
                message: "Class name and academic year are required."
            });
        }

        const [result] = await pool.query(
            `UPDATE classes SET
                class_name = ?,
                teacher_id = ?,
                academic_year = ?,
                capacity = ?
            WHERE id = ?`,
            [
                className,
                teacherId || null,
                academicYear,
                capacity || 40,
                req.params.id
            ]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Class not found."
            });
        }

        res.json({
            success: true,
            message: "Class updated successfully."
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to update class."
        });
    }
};

// DELETE CLASS
export const deleteClass = async (req, res) => {
    try {
        const [result] = await pool.query(
            "DELETE FROM classes WHERE id = ?",
            [req.params.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Class not found."
            });
        }

        res.json({
            success: true,
            message: "Class deleted successfully."
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to delete class."
        });
    }
};
