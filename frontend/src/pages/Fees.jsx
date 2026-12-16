
import { useState, useContext, useEffect } from "react";
import { SchoolContext, apiRequest } from "../context/SchoolContext";

function Fees() {
  const { students, fees, classes, refreshData } =
    useContext(SchoolContext);

  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [payments, setPayments] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const emptyPayment = {
    studentId: "",
    term: "Term 1",
    academicYear: "2026",
    totalFee: "",
    amountPaid: "",
    paymentDate: new Date().toISOString().split("T")[0],
    paymentMethod: "M-Pesa"
  };

  const [payment, setPayment] = useState(emptyPayment);

  useEffect(() => {
    loadPayments();
  }, []);

  async function loadPayments() {
    try {
      const data = await apiRequest("/payments");
      setPayments(data.payments || []);
    } catch (error) {
      console.error("Could not load payments:", error.message);
    }
  }

  function handleChange(e) {
    setPayment(previous => ({
      ...previous,
      [e.target.name]: e.target.value
    }));
  }

  function getStudentName(student) {
    return `${student.firstName || student.first_name || ""} ${
      student.lastName || student.last_name || ""
    }`.trim();
  }

  function getStudentClass(student) {
    const classId = student.classId ?? student.class_id;

    const foundClass = classes.find(
      item => Number(item.id) === Number(classId)
    );

    return (
      student.className ||
      student.class_name ||
      foundClass?.className ||
      foundClass?.class_name ||
      "Not assigned"
    );
  }

  function getFeeStudentName(item) {
    return item.student_name || item.studentName || "Unknown student";
  }

  function getTotalFee(item) {
    return Number(item.total_amount ?? item.totalFee ?? 0);
  }

  function getAmountPaid(item) {
    return Number(item.amount_paid ?? item.amountPaid ?? 0);
  }

  function getBalance(item) {
    return Number(
      item.balance ?? (getTotalFee(item) - getAmountPaid(item))
    );
  }

  function formatMoney(amount) {
    return new Intl.NumberFormat("en-KE", {
      style: "currency",
      currency: "KES"
    }).format(Number(amount) || 0);
  }

  // PRINT PAYMENT RECEIPT
  function printReceipt(item) {
    const receiptWindow = window.open(
      "",
      "_blank",
      "width=800,height=700"
    );

    if (!receiptWindow) {
      setMessage("Please allow pop-ups to print receipts.");
      return;
    }

    const escapeHTML = value =>
      String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[char]);

    const receiptNumber = escapeHTML(item.receipt_number);
    const studentName = escapeHTML(item.student_name);
    const amount = formatMoney(item.amount);
    const method = escapeHTML(item.payment_method);
    const term = escapeHTML(
      `${item.term || ""} ${item.academic_year || ""}`
    );

    const rawDate = item.payment_date;
    let paymentDate = "";

    if (rawDate) {
      const date = new Date(rawDate);

      paymentDate = Number.isNaN(date.getTime())
        ? escapeHTML(rawDate)
        : date.toLocaleDateString("en-KE");
    }

    receiptWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Fee Receipt - ${receiptNumber}</title>

        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 35px;
            color: #222;
          }

          .receipt {
            max-width: 650px;
            margin: auto;
            border: 2px solid #087A50;
            padding: 30px;
          }

          .header {
            text-align: center;
            border-bottom: 2px solid #087A50;
            padding-bottom: 15px;
          }

          .header h1 {
            color: #087A50;
            margin-bottom: 5px;
          }

          .receipt-title {
            text-align: center;
            margin: 25px 0;
          }

          .details p {
            margin: 14px 0;
            font-size: 16px;
          }

          .amount {
            background: #E8F5EE;
            padding: 15px;
            text-align: center;
            margin: 25px 0;
            font-size: 22px;
            font-weight: bold;
            color: #087A50;
          }

          .signatures {
            display: flex;
            justify-content: space-between;
            margin-top: 65px;
          }

          .signatures div {
            border-top: 1px solid #222;
            width: 40%;
            text-align: center;
            padding-top: 8px;
          }

          .footer {
            text-align: center;
            margin-top: 35px;
            font-size: 12px;
          }

          @media print {
            body {
              padding: 0;
            }

            .receipt {
              border: 2px solid #087A50;
            }
          }
        </style>
      </head>

      <body>
        <div class="receipt">

          <div class="header">
            <h1>MASFA SCHOOL</h1>
            <p>OFFICIAL SCHOOL FEE RECEIPT</p>
          </div>

          <div class="receipt-title">
            <h2>PAYMENT RECEIPT</h2>
            <strong>Receipt No: ${receiptNumber}</strong>
          </div>

          <div class="details">
            <p><strong>Student:</strong> ${studentName}</p>
            <p><strong>Academic Term:</strong> ${term}</p>
            <p><strong>Payment Date:</strong> ${paymentDate}</p>
            <p><strong>Payment Method:</strong> ${method}</p>
          </div>

          <div class="amount">
            Amount Paid: ${amount}
          </div>

          <div class="signatures">
            <div>Parent / Guardian</div>
            <div>School Administrator</div>
          </div>

          <div class="footer">
            <p>Thank you for your payment.</p>
            <p>MASFA SCHOOL - Official Payment Receipt</p>
          </div>

        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        <\/script>
      </body>
      </html>
    `);

    receiptWindow.document.close();
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (saving) return;

    const student = students.find(
      item => Number(item.id) === Number(payment.studentId)
    );

    if (!student) {
      setMessage("Please select a valid student.");
      return;
    }

    const totalFee = Number(payment.totalFee);
    const amountPaid = Number(payment.amountPaid);

    if (
      !Number.isFinite(totalFee) ||
      !Number.isFinite(amountPaid) ||
      totalFee <= 0 ||
      amountPaid <= 0
    ) {
      setMessage("Enter valid fee and payment amounts.");
      return;
    }

    if (amountPaid > totalFee) {
      setMessage("Payment cannot exceed the total fee.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const existingFee = fees.find(item =>
        Number(item.student_id ?? item.studentId) === Number(student.id) &&
        String(item.academic_year ?? item.academicYear) ===
          String(payment.academicYear) &&
        String(item.term) === payment.term
      );

      let feeId;

      if (existingFee) {
        feeId = existingFee.id;

        if (getTotalFee(existingFee) !== totalFee) {
          throw new Error(
            "This student already has a different total fee for this term."
          );
        }

        if (amountPaid > getBalance(existingFee)) {
          throw new Error(
            `Payment exceeds the outstanding balance of KES ${getBalance(existingFee)}.`
          );
        }
      } else {
        const feeResult = await apiRequest("/fees", {
          method: "POST",
          body: JSON.stringify({
            studentId: Number(student.id),
            academicYear: payment.academicYear,
            term: payment.term,
            totalAmount: totalFee,
            description: "School fees",
            dueDate: null
          })
        });

        feeId = feeResult.feeId;
      }

      await apiRequest("/payments", {
        method: "POST",
        body: JSON.stringify({
          feeId: Number(feeId),
          receiptNumber: `MASFA-${Date.now()}`,
          amount: amountPaid,
          paymentMethod: payment.paymentMethod,
          paymentDate: payment.paymentDate,
          referenceNumber: null
        })
      });

      await refreshData();
      await loadPayments();

      setPayment(emptyPayment);
      setShowForm(false);
      setMessage("Payment recorded successfully!");
    } catch (error) {
      setMessage(error.message || "Failed to record payment.");
    } finally {
      setSaving(false);
    }
  }

  const totalExpected = fees.reduce(
    (total, item) => total + getTotalFee(item),
    0
  );

  const totalCollected = fees.reduce(
    (total, item) => total + getAmountPaid(item),
    0
  );

  const outstanding = fees.reduce(
    (total, item) => total + getBalance(item),
    0
  );

  const filteredFees = fees.filter(item =>
    getFeeStudentName(item)
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Fees Management</h1>
          <p>Manage school fees and student payments.</p>
        </div>

        <button
          className="primary-btn"
          onClick={() => {
            setMessage("");
            setShowForm(true);
          }}
        >
          + Record Payment
        </button>
      </div>

      {message && <p>{message}</p>}

      <div className="fees-summary">
        <div>
          <p>Total Expected</p>
          <h2>{formatMoney(totalExpected)}</h2>
        </div>

        <div>
          <p>Total Collected</p>
          <h2>{formatMoney(totalCollected)}</h2>
        </div>

        <div>
          <p>Outstanding Balance</p>
          <h2>{formatMoney(outstanding)}</h2>
        </div>
      </div>

      {showForm && (
        <form className="student-form" onSubmit={handleSubmit}>
          <h2>Record Student Payment</h2>

          {students.length === 0 ? (
            <p>Register students before recording payments.</p>
          ) : (
            <div className="form-grid">
              <select
                name="studentId"
                value={payment.studentId}
                onChange={handleChange}
                required
              >
                <option value="">Select student</option>

                {students.map(student => (
                  <option key={student.id} value={student.id}>
                    {getStudentName(student)} - {getStudentClass(student)}
                  </option>
                ))}
              </select>

              <select
                name="term"
                value={payment.term}
                onChange={handleChange}
                required
              >
                <option value="Term 1">Term 1</option>
                <option value="Term 2">Term 2</option>
                <option value="Term 3">Term 3</option>
              </select>

              <input
                type="number"
                name="academicYear"
                placeholder="Academic year"
                value={payment.academicYear}
                onChange={handleChange}
                required
              />

              <input
                type="number"
                name="totalFee"
                placeholder="Total term fee (KES)"
                min="1"
                value={payment.totalFee}
                onChange={handleChange}
                required
              />

              <input
                type="number"
                name="amountPaid"
                placeholder="Amount paid (KES)"
                min="1"
                value={payment.amountPaid}
                onChange={handleChange}
                required
              />

              <input
                type="date"
                name="paymentDate"
                value={payment.paymentDate}
                onChange={handleChange}
                required
              />

              <select
                name="paymentMethod"
                value={payment.paymentMethod}
                onChange={handleChange}
              >
                <option value="M-Pesa">M-Pesa</option>
                <option value="Cash">Cash</option>
                <option value="Bank">Bank</option>
              </select>
            </div>
          )}

          <div className="form-actions">
            <button
              type="submit"
              className="primary-btn"
              disabled={saving || students.length === 0}
            >
              {saving ? "Saving Payment..." : "Save Payment"}
            </button>

            <button
              type="button"
              onClick={() => setShowForm(false)}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="student-tools">
        <input
          placeholder="Search student..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="students-table-container">
        <table className="students-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Term</th>
              <th>Total Fee</th>
              <th>Paid</th>
              <th>Balance</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {filteredFees.length === 0 ? (
              <tr>
                <td colSpan="6">No fee records found.</td>
              </tr>
            ) : (
              filteredFees.map(item => {
                const balance = getBalance(item);

                return (
                  <tr key={item.id}>
                    <td>{getFeeStudentName(item)}</td>
                    <td>
                      {item.term}{" "}
                      {item.academic_year ?? item.academicYear}
                    </td>
                    <td>{formatMoney(getTotalFee(item))}</td>
                    <td>{formatMoney(getAmountPaid(item))}</td>
                    <td>{formatMoney(balance)}</td>
                    <td>
                      {balance <= 0
                        ? "Fully Paid"
                        : getAmountPaid(item) > 0
                        ? "Partially Paid"
                        : "Not Paid"}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <h2 style={{ marginTop: "30px" }}>Payment History</h2>

      <div className="students-table-container">
        <table className="students-table">
          <thead>
            <tr>
              <th>Receipt Number</th>
              <th>Student</th>
              <th>Amount</th>
              <th>Payment Method</th>
              <th>Payment Date</th>
              <th>Receipt</th>
            </tr>
          </thead>

          <tbody>
            {payments.length === 0 ? (
              <tr>
                <td colSpan="6">No payment history available.</td>
              </tr>
            ) : (
              payments.map(item => (
                <tr key={item.id}>
                  <td>{item.receipt_number}</td>
                  <td>{item.student_name}</td>
                  <td>{formatMoney(item.amount)}</td>
                  <td>{item.payment_method}</td>
                  <td>
                    {String(item.payment_date).slice(0, 10)}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() => printReceipt(item)}
                    >
                      Print Receipt
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Fees;
