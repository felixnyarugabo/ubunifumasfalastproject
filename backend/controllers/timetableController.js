import pool from "../config/db.js";

export const getTimetable = async (req, res) => {
    try {
        const [lessons] = await pool.query(`
            SELECT
                timetable.*,
                classes.class_name,
                teachers.full_name AS teacher_name,
                subjects.subject_name
            FROM timetable
            LEFT JOIN classes ON timetable.class_id = classes.id
            LEFT JOIN teachers ON timetable.teacher_id = teachers.id
            LEFT JOIN subjects ON timetable.subject_id = subjects.id
            ORDER BY
                FIELD(day_of_week, 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'),
                start_time
        `);

        res.json({ success: true, lessons });
    } catch (error) {
        console.error("Get timetable error:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve timetable."
        });
    }
};

export const getLessonById = async (req, res) => {
    try {
        const [lessons] = await pool.query(
            "SELECT * FROM timetable WHERE id = ?",
            [req.params.id]
        );

        if (lessons.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Lesson not found."
            });
        }

        res.json({ success: true, lesson: lessons[0] });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve lesson."
        });
    }
};

export const createLesson = async (req, res) => {
    try {
        const {
            classId,
            teacherId,
            subjectId,
            dayOfWeek,
            startTime,
            endTime,
            room
        } = req.body;

        if (
            !classId || !teacherId || !subjectId ||
            !dayOfWeek || !startTime || !endTime
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required lesson details."
            });
        }

        const days = [
            "Monday", "Tuesday", "Wednesday",
            "Thursday", "Friday"
        ];

        if (!days.includes(dayOfWeek)) {
            return res.status(400).json({
                success: false,
                message: "Invalid day of the week."
            });
        }

        if (startTime >= endTime) {
            return res.status(400).json({
                success: false,
                message: "End time must be after start time."
            });
        }

        const [conflicts] = await pool.query(
            `SELECT id FROM timetable
             WHERE day_of_week = ?
             AND start_time < ?
             AND end_time > ?
             AND (class_id = ? OR teacher_id = ?)`,
            [dayOfWeek, endTime, startTime, classId, teacherId]
        );

        if (conflicts.length > 0) {
            return res.status(409).json({
                success: false,
                message: "The class or teacher already has a lesson during this time."
            });
        }

        const [result] = await pool.query(
            `INSERT INTO timetable
            (class_id, teacher_id, subject_id, day_of_week,
             start_time, end_time, room)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                classId,
                teacherId,
                subjectId,
                dayOfWeek,
                startTime,
                endTime,
                room || null
            ]
        );

        res.status(201).json({
            success: true,
            message: "Lesson created successfully.",
            lessonId: result.insertId
        });
    } catch (error) {
        console.error("Create lesson error:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to create lesson."
        });
    }
};

export const updateLesson = async (req, res) => {
    try {
        const {
            classId,
            teacherId,
            subjectId,
            dayOfWeek,
            startTime,
            endTime,
            room
        } = req.body;

        if (
            !classId || !teacherId || !subjectId ||
            !dayOfWeek || !startTime || !endTime
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required lesson details."
            });
        }

        const days = [
            "Monday", "Tuesday", "Wednesday",
            "Thursday", "Friday"
        ];

        if (!days.includes(dayOfWeek) || startTime >= endTime) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid day and time range."
            });
        }

        const [existing] = await pool.query(
            "SELECT id FROM timetable WHERE id = ?",
            [req.params.id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Lesson not found."
            });
        }

        const [conflicts] = await pool.query(
            `SELECT id FROM timetable
             WHERE id != ?
             AND day_of_week = ?
             AND start_time < ?
             AND end_time > ?
             AND (class_id = ? OR teacher_id = ?)`,
            [
                req.params.id,
                dayOfWeek,
                endTime,
                startTime,
                classId,
                teacherId
            ]
        );

        if (conflicts.length > 0) {
            return res.status(409).json({
                success: false,
                message: "The class or teacher already has a lesson during this time."
            });
        }

        await pool.query(
            `UPDATE timetable SET
                class_id = ?,
                teacher_id = ?,
                subject_id = ?,
                day_of_week = ?,
                start_time = ?,
                end_time = ?,
                room = ?
             WHERE id = ?`,
            [
                classId,
                teacherId,
                subjectId,
                dayOfWeek,
                startTime,
                endTime,
                room || null,
                req.params.id
            ]
        );

        res.json({
            success: true,
            message: "Lesson updated successfully."
        });
    } catch (error) {
        console.error("Update lesson error:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to update lesson."
        });
    }
};

export const deleteLesson = async (req, res) => {
    try {
        const [result] = await pool.query(
            "DELETE FROM timetable WHERE id = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Lesson not found."
            });
        }

        res.json({
            success: true,
            message: "Lesson deleted successfully."
        });
    } catch (error) {
        console.error("Delete lesson error:", error.message);
        res.status(500).json({
            success: false,
            message: "Failed to delete lesson."
        });
    }
};