
import pool from "../config/db.js";

export const getPayments = async (req, res) => {
  try {
    const [payments] = await pool.query(`
      SELECT
        p.*,
        CONCAT(s.first_name, ' ', s.last_name) AS student_name,
        f.academic_year,
        f.term
      FROM payments p
      JOIN fees f ON p.fee_id = f.id
      JOIN students s ON f.student_id = s.id
      ORDER BY p.id DESC
    `);

    res.json({ success: true, payments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPaymentById = async (req, res) => {
  try {
    const [payments] = await pool.query(
      "SELECT * FROM payments WHERE id = ?",
      [req.params.id]
    );

    if (!payments.length) {
      return res.status(404).json({
        success: false,
        message: "Payment not found"
      });
    }

    res.json({ success: true, payment: payments[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createPayment = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const {
      feeId,
      receiptNumber,
      amount,
      paymentMethod,
      paymentDate,
      referenceNumber,
      recordedBy
    } = req.body;

    const paymentAmount = Number(amount);

    if (
      !feeId || !receiptNumber ||
      amount === undefined ||
      !Number.isFinite(paymentAmount) ||
      paymentAmount <= 0 ||
      !paymentDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide valid payment details"
      });
    }

    await connection.beginTransaction();

    const [fees] = await connection.query(
      "SELECT total_amount FROM fees WHERE id = ? FOR UPDATE",
      [feeId]
    );

    if (!fees.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Fee record not found"
      });
    }

    const [paidRows] = await connection.query(
      "SELECT COALESCE(SUM(amount), 0) AS paid FROM payments WHERE fee_id = ?",
      [feeId]
    );

    const balance =
      Number(fees[0].total_amount) - Number(paidRows[0].paid);

    if (paymentAmount > balance) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: `Payment exceeds the outstanding balance of ${balance}`
      });
    }

    const [result] = await connection.query(
      `INSERT INTO payments
       (fee_id, receipt_number, amount, payment_method,
        payment_date, reference_number, recorded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        feeId,
        receiptNumber,
        paymentAmount,
        paymentMethod || null,
        paymentDate,
        referenceNumber || null,
        recordedBy || null
      ]
    );

    await connection.commit();

    res.status(201).json({
      success: true,
      message: "Payment recorded successfully",
      paymentId: result.insertId,
      remainingBalance: balance - paymentAmount
    });
  } catch (error) {
    await connection.rollback();

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Receipt number already exists"
      });
    }

    res.status(500).json({ success: false, message: error.message });
  } finally {
    connection.release();
  }
};

export const deletePayment = async (req, res) => {
  try {
    const [result] = await pool.query(
      "DELETE FROM payments WHERE id = ?",
      [req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: "Payment not found"
      });
    }

    res.json({
      success: true,
      message: "Payment deleted successfully"
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
