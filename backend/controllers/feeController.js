
import pool from "../config/db.js";

export const getFees = async (req, res) => {
  try {
    const [fees] = await pool.query(`
      SELECT
        f.*,
        CONCAT(s.first_name, ' ', s.last_name) AS student_name,
        COALESCE(SUM(p.amount), 0) AS amount_paid,
        f.total_amount - COALESCE(SUM(p.amount), 0) AS balance
      FROM fees f
      JOIN students s ON f.student_id = s.id
      LEFT JOIN payments p ON f.id = p.fee_id
      GROUP BY f.id
      ORDER BY f.id DESC
    `);

    res.json({ success: true, fees });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getFeeById = async (req, res) => {
  try {
    const [fees] = await pool.query(`
      SELECT
        f.*,
        COALESCE(SUM(p.amount), 0) AS amount_paid,
        f.total_amount - COALESCE(SUM(p.amount), 0) AS balance
      FROM fees f
      LEFT JOIN payments p ON f.id = p.fee_id
      WHERE f.id = ?
      GROUP BY f.id
    `, [req.params.id]);

    if (!fees.length) {
      return res.status(404).json({
        success: false,
        message: "Fee record not found"
      });
    }

    res.json({ success: true, fee: fees[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createFee = async (req, res) => {
  try {
    const {
      studentId,
      academicYear,
      term,
      totalAmount,
      description,
      dueDate
    } = req.body;

    const amount = Number(totalAmount);

    if (
      !studentId || !academicYear || !term ||
      totalAmount === undefined ||
      !Number.isFinite(amount) || amount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide valid student, year, term and fee amount"
      });
    }

    const [result] = await pool.query(
      `INSERT INTO fees
       (student_id, academic_year, term, total_amount, description, due_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        studentId,
        academicYear,
        term,
        amount,
        description || null,
        dueDate || null
      ]
    );

    res.status(201).json({
      success: true,
      message: "Fee record created successfully",
      feeId: result.insertId
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateFee = async (req, res) => {
  try {
    const {
      academicYear,
      term,
      totalAmount,
      description,
      dueDate
    } = req.body;

    const amount = Number(totalAmount);

    if (
      !academicYear || !term ||
      !Number.isFinite(amount) || amount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide valid year, term and fee amount"
      });
    }

    const [payments] = await pool.query(
      "SELECT COALESCE(SUM(amount), 0) AS paid FROM payments WHERE fee_id = ?",
      [req.params.id]
    );

    if (!payments.length) {
      return res.status(404).json({
        success: false,
        message: "Fee record not found"
      });
    }

    if (amount < Number(payments[0].paid)) {
      return res.status(400).json({
        success: false,
        message: "Total fee cannot be less than the amount already paid"
      });
    }

    const [result] = await pool.query(
      `UPDATE fees
       SET academic_year = ?, term = ?, total_amount = ?,
           description = ?, due_date = ?
       WHERE id = ?`,
      [
        academicYear,
        term,
        amount,
        description || null,
        dueDate || null,
        req.params.id
      ]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: "Fee record not found"
      });
    }

    res.json({
      success: true,
      message: "Fee record updated successfully"
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteFee = async (req, res) => {
  try {
    const [payments] = await pool.query(
      "SELECT id FROM payments WHERE fee_id = ? LIMIT 1",
      [req.params.id]
    );

    if (payments.length) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete a fee record that has payments"
      });
    }

    const [result] = await pool.query(
      "DELETE FROM fees WHERE id = ?",
      [req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: "Fee record not found"
      });
    }

    res.json({
      success: true,
      message: "Fee record deleted successfully"
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
