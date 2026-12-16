import pool from "../config/db.js";

// Get pending student and teacher applications
export const getPendingApplications = async (req, res) => {
  try {
    const [applications] = await pool.query(`
      SELECT
        u.id AS userId,
        u.full_name AS fullName,
        u.email,
        u.role,
        u.approval_status AS approvalStatus,
        u.created_at AS applicationDate,
        s.first_name AS firstName,
        s.last_name AS lastName,
        s.gender AS studentGender,
        s.date_of_birth AS dateOfBirth,
        s.address AS studentAddress,
        t.phone AS teacherPhone,
        t.gender AS teacherGender,
        t.qualification
      FROM users u
      LEFT JOIN students s ON s.user_id = u.id
      LEFT JOIN teachers t ON t.user_id = u.id
      WHERE u.role IN ('student', 'teacher')
        AND u.approval_status = 'pending'
      ORDER BY u.created_at ASC
    `);

    res.json({
      success: true,
      applications
    });
  } catch (error) {
    console.error("Get applications error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not load applications."
    });
  }
};

// Approve a student or teacher
export const approveApplication = async (req, res) => {
  try {
    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID."
      });
    }

    const [result] = await pool.query(
      `UPDATE users
       SET approval_status = 'approved', is_active = 1
       WHERE id = ?
         AND role IN ('student', 'teacher')
         AND approval_status = 'pending'`,
      [userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Pending application not found."
      });
    }

    res.json({
      success: true,
      message: "Application approved successfully."
    });
  } catch (error) {
    console.error("Approve application error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not approve application."
    });
  }
};

// Reject a student or teacher
export const rejectApplication = async (req, res) => {
  try {
    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID."
      });
    }

    const [result] = await pool.query(
      `UPDATE users
       SET approval_status = 'rejected', is_active = 0
       WHERE id = ?
         AND role IN ('student', 'teacher')
         AND approval_status = 'pending'`,
      [userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Pending application not found."
      });
    }

    res.json({
      success: true,
      message: "Application rejected."
    });
  } catch (error) {
    console.error("Reject application error:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not reject application."
    });
  }
};