
import pool from "../config/db.js";

// GET ALL PARENTS
export const getParents = async (req, res) => {
    try {
        const [parents] = await pool.query(`
            SELECT
                parents.*,
                GROUP_CONCAT(parent_students.student_id) AS student_ids
            FROM parents
            LEFT JOIN parent_students
                ON parents.id = parent_students.parent_id
            GROUP BY parents.id
            ORDER BY parents.id DESC
        `);

        res.json({ success: true, parents });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve parents."
        });
    }
};

// GET ONE PARENT
export const getParentById = async (req, res) => {
    try {
        const [parents] = await pool.query(`
            SELECT
                parents.*,
                GROUP_CONCAT(parent_students.student_id) AS student_ids
            FROM parents
            LEFT JOIN parent_students
                ON parents.id = parent_students.parent_id
            WHERE parents.id = ?
            GROUP BY parents.id
        `, [req.params.id]);

        if (!parents.length) {
            return res.status(404).json({
                success: false,
                message: "Parent not found."
            });
        }

        res.json({ success: true, parent: parents[0] });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve parent."
        });
    }
};

// CREATE PARENT
export const createParent = async (req, res) => {
    const connection = await pool.getConnection();

    try {
        const {
            fullName,
            phone,
            email,
            address,
            studentIds = []
        } = req.body;

        if (!fullName || !phone) {
            return res.status(400).json({
                success: false,
                message: "Parent name and phone are required."
            });
        }

        await connection.beginTransaction();

        const [result] = await connection.query(
            `INSERT INTO parents
                (full_name, phone, email, address)
             VALUES (?, ?, ?, ?)`,
            [fullName, phone, email || null, address || null]
        );

        for (const studentId of studentIds) {
            await connection.query(
                `INSERT INTO parent_students
                    (parent_id, student_id)
                 VALUES (?, ?)`,
                [result.insertId, studentId]
            );
        }

        await connection.commit();

        res.status(201).json({
            success: true,
            message: "Parent registered successfully.",
            parentId: result.insertId
        });
    } catch (error) {
        await connection.rollback();
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to register parent."
        });
    } finally {
        connection.release();
    }
};

// UPDATE PARENT
export const updateParent = async (req, res) => {
    try {
        const { fullName, phone, email, address } = req.body;

        if (!fullName || !phone) {
            return res.status(400).json({
                success: false,
                message: "Parent name and phone are required."
            });
        }

        const [result] = await pool.query(
            `UPDATE parents SET
                full_name = ?,
                phone = ?,
                email = ?,
                address = ?
             WHERE id = ?`,
            [
                fullName,
                phone,
                email || null,
                address || null,
                req.params.id
            ]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Parent not found."
            });
        }

        res.json({
            success: true,
            message: "Parent updated successfully."
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to update parent."
        });
    }
};

// DELETE PARENT
export const deleteParent = async (req, res) => {
    try {
        const [result] = await pool.query(
            "DELETE FROM parents WHERE id = ?",
            [req.params.id]
        );

        if (!result.affectedRows) {
            return res.status(404).json({
                success: false,
                message: "Parent not found."
            });
        }

        res.json({
            success: true,
            message: "Parent deleted successfully."
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            success: false,
            message: "Failed to delete parent."
        });
    }
};
