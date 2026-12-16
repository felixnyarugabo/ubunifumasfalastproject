
import pool from "../config/db.js";

// GET ALL STUDENTS
export const getStudents = async (req, res) => {
    try {
        const [students] = await pool.query(`
            SELECT students.*, classes.class_name
            FROM students
            LEFT JOIN classes ON students.class_id = classes.id
            ORDER BY students.id DESC
        `);

        res.status(200).json({ success: true, students });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve students."
        });
    }
};

// GET ONE STUDENT
export const getStudentById = async (req, res) => {
    try {
        const [students] = await pool.query(`
            SELECT students.*, classes.class_name
            FROM students
            LEFT JOIN classes ON students.class_id = classes.id
            WHERE students.id = ?
        `, [req.params.id]);

        if (!students.length) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        res.json({ success: true, student: students[0] });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve student."
        });
    }
};

// REGISTER STUDENT
export const createStudent = async (req, res) => {
    try {
        const {
            admissionNumber, firstName, lastName, gender,
            dateOfBirth, classId, address, admissionDate
        } = req.body;

        if (!firstName || !lastName) {
            return res.status(400).json({
                success: false,
                message: "First name and last name are required."
            });
        }

        const [result] = await pool.query(`
            INSERT INTO students (
                admission_number, first_name, last_name,
                gender, date_of_birth, class_id,
                address, admission_date
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            admissionNumber || null,
            firstName,
            lastName,
            gender || null,
            dateOfBirth || null,
            classId || null,
            address || null,
            admissionDate || null
        ]);

        res.status(201).json({
            success: true,
            message: "Student registered successfully.",
            studentId: result.insertId
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to register student."
        });
    }
};

// UPDATE STUDENT
export const updateStudent = async (req, res) => {
    try {
        const {
            admissionNumber, firstName, lastName, gender,
            dateOfBirth, classId, address, admissionDate
        } = req.body;

        if (!firstName || !lastName) {
            return res.status(400).json({
                success: false,
                message: "First name and last name are required."
            });
        }

        const [result] = await pool.query(`
            UPDATE students SET
                admission_number = ?,
                first_name = ?,
                last_name = ?,
                gender = ?,
                date_of_birth = ?,
                class_id = ?,
                address = ?,
                admission_date = ?
            WHERE id = ?
        `, [
            admissionNumber || null,
            firstName,
            lastName,
            gender || null,
            dateOfBirth || null,
            classId || null,
            address || null,
            admissionDate || null,
            req.params.id
        ]);

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        res.json({
            success: true,
            message: "Student updated successfully."
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to update student."
        });
    }
};

// DELETE STUDENT
export const deleteStudent = async (req, res) => {
    try {
        const [result] = await pool.query(
            "DELETE FROM students WHERE id = ?",
            [req.params.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        res.json({
            success: true,
            message: "Student deleted successfully."
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to delete student."
        });
    }
};
