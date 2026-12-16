
import pool from "../config/db.js";

// GET ALL SUBJECTS
export const getSubjects = async (req, res) => {
    try {
        const [subjects] = await pool.query(
            "SELECT * FROM subjects ORDER BY id DESC"
        );

        res.json({ success: true, subjects });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve subjects."
        });
    }
};

// GET ONE SUBJECT
export const getSubjectById = async (req, res) => {
    try {
        const [subjects] = await pool.query(
            "SELECT * FROM subjects WHERE id = ?",
            [req.params.id]
        );

        if (!subjects.length) {
            return res.status(404).json({
                success: false,
                message: "Subject not found."
            });
        }

        res.json({ success: true, subject: subjects[0] });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve subject."
        });
    }
};

// CREATE SUBJECT
export const createSubject = async (req, res) => {
    try {
        const { subjectName } = req.body;

        if (!subjectName || !subjectName.trim()) {
            return res.status(400).json({
                success: false,
                message: "Subject name is required."
            });
        }

        const [result] = await pool.query(
            "INSERT INTO subjects (subject_name) VALUES (?)",
            [subjectName.trim()]
        );

        res.status(201).json({
            success: true,
            message: "Subject created successfully.",
            subjectId: result.insertId
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to create subject."
        });
    }
};

// UPDATE SUBJECT
export const updateSubject = async (req, res) => {
    try {
        const { subjectName } = req.body;

        if (!subjectName || !subjectName.trim()) {
            return res.status(400).json({
                success: false,
                message: "Subject name is required."
            });
        }

        const [result] = await pool.query(
            "UPDATE subjects SET subject_name = ? WHERE id = ?",
            [subjectName.trim(), req.params.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Subject not found."
            });
        }

        res.json({
            success: true,
            message: "Subject updated successfully."
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to update subject."
        });
    }
};

// DELETE SUBJECT
export const deleteSubject = async (req, res) => {
    try {
        const [result] = await pool.query(
            "DELETE FROM subjects WHERE id = ?",
            [req.params.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Subject not found."
            });
        }

        res.json({
            success: true,
            message: "Subject deleted successfully."
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to delete subject."
        });
    }
};
