
import pool from "../config/db.js";

// GET ALL TEACHERS
export const getTeachers = async (req, res) => {
    try {
        const [teachers] = await pool.query(`
            SELECT *
            FROM teachers
            ORDER BY id DESC
        `);

        res.json({
            success: true,
            teachers
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve teachers."
        });
    }
};

// GET ONE TEACHER
export const getTeacherById = async (req, res) => {
    try {
        const [teachers] = await pool.query(
            "SELECT * FROM teachers WHERE id = ?",
            [req.params.id]
        );

        if (teachers.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Teacher not found."
            });
        }

        res.json({
            success: true,
            teacher: teachers[0]
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve teacher."
        });
    }
};

// REGISTER TEACHER
export const createTeacher = async (req, res) => {
    try {
        const {
            fullName,
            email,
            phone,
            gender,
            qualification
        } = req.body;

        if (!fullName) {
            return res.status(400).json({
                success: false,
                message: "Teacher's full name is required."
            });
        }

        const [result] = await pool.query(
            `INSERT INTO teachers (
                full_name,
                email,
                phone,
                gender,
                qualification
            ) VALUES (?, ?, ?, ?, ?)`,
            [
                fullName,
                email || null,
                phone || null,
                gender || null,
                qualification || null
            ]
        );

        res.status(201).json({
            success: true,
            message: "Teacher registered successfully.",
            teacherId: result.insertId
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to register teacher."
        });
    }
};

// UPDATE TEACHER
export const updateTeacher = async (req, res) => {
    try {
        const {
            fullName,
            email,
            phone,
            gender,
            qualification
        } = req.body;

        if (!fullName) {
            return res.status(400).json({
                success: false,
                message: "Teacher's full name is required."
            });
        }

        const [result] = await pool.query(
            `UPDATE teachers SET
                full_name = ?,
                email = ?,
                phone = ?,
                gender = ?,
                qualification = ?
            WHERE id = ?`,
            [
                fullName,
                email || null,
                phone || null,
                gender || null,
                qualification || null,
                req.params.id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Teacher not found."
            });
        }

        res.json({
            success: true,
            message: "Teacher updated successfully."
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to update teacher."
        });
    }
};

// DELETE TEACHER
export const deleteTeacher = async (req, res) => {
    try {
        const [result] = await pool.query(
            "DELETE FROM teachers WHERE id = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Teacher not found."
            });
        }

        res.json({
            success: true,
            message: "Teacher deleted successfully."
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to delete teacher."
        });
    }
};
