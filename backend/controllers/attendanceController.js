
import pool from "../config/db.js";

// GET ALL ATTENDANCE RECORDS
export const getAttendance = async (req, res) => {
    try {
        const [records] = await pool.query(`
            SELECT
                attendance.*,
                students.first_name,
                students.last_name,
                classes.class_name
            FROM attendance
            JOIN students ON attendance.student_id = students.id
            JOIN classes ON attendance.class_id = classes.id
            ORDER BY attendance.attendance_date DESC
        `);

        res.json({ success: true, attendance: records });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve attendance."
        });
    }
};

// GET ATTENDANCE BY ID
export const getAttendanceById = async (req, res) => {
    try {
        const [records] = await pool.query(
            "SELECT * FROM attendance WHERE id = ?",
            [req.params.id]
        );

        if (!records.length) {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found."
            });
        }

        res.json({ success: true, attendance: records[0] });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve attendance record."
        });
    }
};

// RECORD ATTENDANCE
export const createAttendance = async (req, res) => {
    try {
        const {
            studentId,
            classId,
            attendanceDate,
            status,
            remarks
        } = req.body;

        if (!studentId || !classId || !attendanceDate || !status) {
            return res.status(400).json({
                success: false,
                message: "Student, class, date and status are required."
            });
        }

        const allowedStatuses = ["present", "absent", "late"];

        if (!allowedStatuses.includes(status.toLowerCase())) {
            return res.status(400).json({
                success: false,
                message: "Status must be present, absent or late."
            });
        }

        const [result] = await pool.query(
            `INSERT INTO attendance (
                student_id, class_id, attendance_date, status, remarks
            ) VALUES (?, ?, ?, ?, ?)`,
            [
                studentId,
                classId,
                attendanceDate,
                status.toLowerCase(),
                remarks || null
            ]
        );

        res.status(201).json({
            success: true,
            message: "Attendance recorded successfully.",
            attendanceId: result.insertId
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to record attendance."
        });
    }
};

// UPDATE ATTENDANCE
export const updateAttendance = async (req, res) => {
    try {
        const { studentId, classId, attendanceDate, status, remarks } = req.body;

        if (!studentId || !classId || !attendanceDate || !status) {
            return res.status(400).json({
                success: false,
                message: "Student, class, date and status are required."
            });
        }

        const allowedStatuses = ["present", "absent", "late"];

        if (!allowedStatuses.includes(status.toLowerCase())) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance status."
            });
        }

        const [result] = await pool.query(
            `UPDATE attendance SET
                student_id = ?,
                class_id = ?,
                attendance_date = ?,
                status = ?,
                remarks = ?
             WHERE id = ?`,
            [
                studentId,
                classId,
                attendanceDate,
                status.toLowerCase(),
                remarks || null,
                req.params.id
            ]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found."
            });
        }

        res.json({
            success: true,
            message: "Attendance updated successfully."
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to update attendance."
        });
    }
};

// DELETE ATTENDANCE
export const deleteAttendance = async (req, res) => {
    try {
        const [result] = await pool.query(
            "DELETE FROM attendance WHERE id = ?",
            [req.params.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found."
            });
        }

        res.json({
            success: true,
            message: "Attendance deleted successfully."
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to delete attendance."
        });
    }
};
