
import { useEffect, useState } from "react";
import { apiRequest } from "../context/SchoolContext";

const API_BASE = "http://localhost:5000";

function ReportCards() {
  const [students, setStudents] = useState([]);
  const [exams, setExams] = useState([]);
  const [results, setResults] = useState([]);
  const [studentId, setStudentId] = useState("");
  const [examId, setExamId] = useState("");
  const [schoolSettings, setSchoolSettings] = useState({});

  useEffect(() => {
    const loadData = async () => {
      try {
        const [studentData, examData, resultData, settingsData] =
          await Promise.all([
            apiRequest("/students"),
            apiRequest("/exams"),
            apiRequest("/results"),
            apiRequest("/settings")
          ]);

        setStudents(studentData.students || []);
        setExams(examData.exams || []);
        setResults(resultData.results || []);
        setSchoolSettings(settingsData.settings || {});
      } catch (error) {
        alert(error.message || "Failed to load report card data.");
      }
    };

    loadData();
  }, []);

  const student = students.find(
    (item) => String(item.id) === String(studentId)
  );

  const exam = exams.find(
    (item) => String(item.id) === String(examId)
  );

  const reportResults = results.filter(
    (item) =>
      String(item.student_id) === String(studentId) &&
      String(item.exam_id) === String(examId)
  );

  // Calculate total marks
  const totalMarks = reportResults.reduce(
    (total, item) => total + Number(item.marks || 0),
    0
  );

  const totalPossible = reportResults.reduce(
    (total, item) => total + Number(item.max_marks || 0),
    0
  );

  const average =
    totalPossible > 0 ? (totalMarks / totalPossible) * 100 : 0;

  // Overall grade
  const overallGrade =
    average >= 80 ? "A" :
    average >= 70 ? "B" :
    average >= 60 ? "C" :
    average >= 50 ? "D" : "E";

  // Performance description
  const performance =
    average >= 80 ? "Excellent" :
    average >= 70 ? "Very Good" :
    average >= 60 ? "Good" :
    average >= 50 ? "Fair" : "Needs Improvement";

  // Class ranking
  const studentClassId = student?.class_id ?? student?.classId;

  const classPerformance = students
    .filter((item) => {
      const itemClassId = item.class_id ?? item.classId;

      return (
        studentClassId != null &&
        String(itemClassId) === String(studentClassId)
      );
    })
    .map((item) => {
      const studentResults = results.filter(
        (result) =>
          String(result.student_id) === String(item.id) &&
          String(result.exam_id) === String(examId)
      );

      const marks = studentResults.reduce(
        (sum, result) => sum + Number(result.marks || 0),
        0
      );

      const maximum = studentResults.reduce(
        (sum, result) => sum + Number(result.max_marks || 0),
        0
      );

      return {
        studentId: item.id,
        average: maximum > 0 ? (marks / maximum) * 100 : 0,
        hasResults: studentResults.length > 0
      };
    })
    .filter((item) => item.hasResults)
    .sort((a, b) => b.average - a.average);

  const studentPosition =
    classPerformance.findIndex(
      (item) => String(item.studentId) === String(studentId)
    ) + 1;

  const rankedStudents = classPerformance.length;

  // School logo URL
  const logoUrl = schoolSettings.logo_path
    ? `${API_BASE}${schoolSettings.logo_path}`
    : "";

  // Print report card
  const printReport = () => {
    window.print();
  };

  return (
    <div className="page-container">

      <style>{`
        .report-print-area {
          background: white;
          color: #222;
          padding: 30px;
          margin-top: 25px;
          border-radius: 10px;
        }

        .report-school-header {
          text-align: center;
          border-bottom: 3px solid #087a50;
          padding-bottom: 20px;
          margin-bottom: 25px;
        }

        .report-school-logo {
          width: 100px;
          height: 100px;
          object-fit: contain;
          margin: 0 auto 10px;
          display: block;
        }

        .report-school-header h1 {
          color: #087a50;
          font-size: 28px;
          margin: 8px 0;
        }

        .report-school-header p {
          margin: 5px 0;
          color: #444;
        }

        .report-school-header h2 {
          margin-top: 20px;
          color: #222;
        }

        .report-print-area table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 15px;
        }

        .report-print-area th,
        .report-print-area td {
          border: 1px solid #333;
          padding: 10px;
          text-align: left;
        }

        .report-print-area th {
          background: #e8f5ee;
          color: #064b35;
        }

        .report-summary {
          margin-top: 25px;
          line-height: 2;
        }

        @media print {
          @page {
            size: A4;
            margin: 15mm;
          }

          body * {
            visibility: hidden;
          }

          .report-print-area,
          .report-print-area * {
            visibility: visible;
          }

          .report-print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 0;
            background: white !important;
            color: black !important;
            border-radius: 0;
          }

          .no-print {
            display: none !important;
          }

          .report-school-header h1 {
            color: black !important;
          }

          .report-school-header {
            border-bottom: 2px solid black;
          }

          .report-print-area th {
            background: #e8e8e8 !important;
            color: black !important;
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }

          .report-print-area tr {
            page-break-inside: avoid;
          }
        }
      `}</style>

      <div className="page-header no-print">
        <div>
          <h1>Student Report Cards</h1>
          <p>View and print student academic reports.</p>
        </div>
      </div>

      {/* Student and examination selection */}
      <div className="student-form no-print">
        <h2>Select Student and Examination</h2>

        <div className="form-grid">
          <div>
            <label>Student</label>

            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
            >
              <option value="">Select Student</option>

              {students.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.first_name} {item.last_name} ({item.admission_number})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Examination</label>

            <select
              value={examId}
              onChange={(e) => setExamId(e.target.value)}
            >
              <option value="">Select Examination</option>

              {exams.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.exam_name} - {item.term} ({item.academic_year})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Report card */}
      {studentId && examId && (
        <div className="report-print-area">

          {/* School header and logo */}
          <div className="report-school-header">

            {logoUrl && (
              <img
                src={logoUrl}
                alt="School Logo"
                className="report-school-logo"
              />
            )}

            <h1>
              {schoolSettings.school_name || "MASFA SCHOOL"}
            </h1>

            {schoolSettings.registration_number && (
              <p>
                Registration No: {schoolSettings.registration_number}
              </p>
            )}

            <p>{schoolSettings.address || ""}</p>

            <p>
              {schoolSettings.phone || ""}
              {schoolSettings.phone && schoolSettings.email ? " | " : ""}
              {schoolSettings.email || ""}
            </p>

            <h2>STUDENT ACADEMIC REPORT CARD</h2>
          </div>

          {/* Student details */}
          <div style={{ marginBottom: "20px", lineHeight: "1.8" }}>
            <p>
              <strong>Student Name:</strong>{" "}
              {student?.first_name} {student?.last_name}
            </p>

            <p>
              <strong>Admission Number:</strong>{" "}
              {student?.admission_number}
            </p>

            <p>
              <strong>Examination:</strong> {exam?.exam_name}
            </p>

            <p>
              <strong>Term:</strong> {exam?.term}
            </p>

            <p>
              <strong>Academic Year:</strong> {exam?.academic_year}
            </p>
          </div>

          {reportResults.length > 0 ? (
            <>
              {/* Subject results */}
              <table>
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Marks</th>
                    <th>Maximum</th>
                    <th>Grade</th>
                    <th>Remarks</th>
                  </tr>
                </thead>

                <tbody>
                  {reportResults.map((item) => (
                    <tr key={item.id}>
                      <td>{item.subject_name}</td>
                      <td>{item.marks}</td>
                      <td>{item.max_marks}</td>
                      <td>{item.grade}</td>
                      <td>{item.remarks || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Academic summary */}
              <div className="report-summary">
                <h3>Academic Summary</h3>

                <p>
                  <strong>Total Marks:</strong>{" "}
                  {totalMarks} / {totalPossible}
                </p>

                <p>
                  <strong>Average:</strong>{" "}
                  {average.toFixed(2)}%
                </p>

                <p>
                  <strong>Overall Grade:</strong>{" "}
                  {overallGrade}
                </p>

                <p>
                  <strong>Overall Performance:</strong>{" "}
                  {performance}
                </p>

                <p>
                  <strong>Class Position:</strong>{" "}
                  {studentPosition > 0
                    ? `${studentPosition} out of ${rankedStudents}`
                    : "Not ranked"}
                </p>
              </div>

              {/* Teacher comments */}
              <div style={{ marginTop: "45px" }}>
                <p>
                  <strong>Class Teacher's Comment:</strong>
                  {" "}________________________________________
                </p>

                <p>
                  <strong>Headteacher's Comment:</strong>
                  {" "}________________________________________
                </p>
              </div>

              {/* Signatures */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginTop: "60px"
                }}
              >
                <p>Class Teacher's Signature: ______________</p>
                <p>Headteacher's Signature: ______________</p>
              </div>
            </>
          ) : (
            <p>
              No results have been recorded for this student and examination.
            </p>
          )}

          {/* Print button */}
          <div className="no-print" style={{ marginTop: "25px" }}>
            <button
              className="primary-btn"
              onClick={printReport}
              disabled={reportResults.length === 0}
            >
              Print Report Card
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ReportCards;
