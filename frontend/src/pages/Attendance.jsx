
import { useState, useContext, useEffect } from "react";
import { SchoolContext, apiRequest } from "../context/SchoolContext";

function Attendance() {
  const { students, classes, attendance, refreshData } =
    useContext(SchoolContext);

  const [selectedClass, setSelectedClass] = useState("");
  const [attendanceDate, setAttendanceDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [attendanceData, setAttendanceData] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  function getClassId(item) {
    return String(item.id);
  }

  function getStudentClassId(student) {
    return String(student.classId ?? student.class_id ?? "");
  }

  function getStudentName(student) {
    return `${student.firstName || student.first_name || ""} ${
      student.lastName || student.last_name || ""
    }`.trim();
  }

function getRecordDate(record) {
  const value = record.attendanceDate || record.attendance_date || "";

  if (!value) return "";

  // MySQL DATE values returned as YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
    return String(value);
  }

  // Convert timestamp to the browser's local date
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

  function getRecordStatus(record) {
    return String(record.status || "").toLowerCase();
  }

  // Automatically select the first available class
  useEffect(() => {
    if (classes.length > 0) {
      const exists = classes.some(
        item => getClassId(item) === selectedClass
      );

      if (!exists) {
        setSelectedClass(getClassId(classes[0]));
      }
    } else {
      setSelectedClass("");
    }
  }, [classes, selectedClass]);

  // Load saved attendance for the selected class and date
  useEffect(() => {
    const saved = {};

    attendance
      .filter(record =>
        String(record.classId ?? record.class_id) === selectedClass &&
        getRecordDate(record) === attendanceDate
      )
      .forEach(record => {
        saved[record.studentId ?? record.student_id] =
          getRecordStatus(record);
      });

    setAttendanceData(saved);
  }, [attendance, selectedClass, attendanceDate]);

  // Get students belonging to the selected class
  const classStudents = students.filter(
    student => getStudentClassId(student) === selectedClass
  );

  function markAttendance(studentId, status) {
    setAttendanceData(previous => ({
      ...previous,
      [studentId]: status
    }));
  }

  const presentCount = classStudents.filter(
    student => attendanceData[student.id] === "present"
  ).length;

  const absentCount = classStudents.filter(
    student => attendanceData[student.id] === "absent"
  ).length;

  const lateCount = classStudents.filter(
    student => attendanceData[student.id] === "late"
  ).length;

  async function saveAttendance() {
    if (!selectedClass) {
      setMessage("Please select a class.");
      return;
    }

    if (classStudents.length === 0) {
      setMessage("There are no students in this class.");
      return;
    }

    if (classStudents.some(student => !attendanceData[student.id])) {
      setMessage("Please mark attendance for every student.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const existingRecords = attendance.filter(record =>
        String(record.classId ?? record.class_id) === selectedClass &&
        getRecordDate(record) === attendanceDate
      );

      for (const student of classStudents) {
        const studentId = Number(student.id);
        const classId = Number(selectedClass);

        const payload = {
          studentId,
          classId,
          attendanceDate,
          status: attendanceData[student.id],
          remarks: ""
        };

        const existing = existingRecords.find(
          record =>
            Number(record.studentId ?? record.student_id) === studentId
        );

        if (existing) {
          await apiRequest(`/attendance/${existing.id}`, {
            method: "PUT",
            body: JSON.stringify(payload)
          });
        } else {
          await apiRequest("/attendance", {
            method: "POST",
            body: JSON.stringify(payload)
          });
        }
      }

      await refreshData();

      setMessage("Attendance saved successfully!");
    } catch (error) {
      setMessage(error.message || "Failed to save attendance.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Attendance</h1>
          <p>Record and manage student attendance.</p>
        </div>
      </div>

      {message && <p>{message}</p>}

      <div className="student-tools">
        <select
          value={selectedClass}
          onChange={e => setSelectedClass(e.target.value)}
        >
          <option value="">Select class</option>

          {classes.map(item => (
            <option key={item.id} value={getClassId(item)}>
              {item.className || item.class_name}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={attendanceDate}
          onChange={e => setAttendanceDate(e.target.value)}
        />
      </div>

      <div className="attendance-summary">
        <div>Students: {classStudents.length}</div>
        <div>Present: {presentCount}</div>
        <div>Absent: {absentCount}</div>
        <div>Late: {lateCount}</div>
      </div>

      <div className="students-table-container">
        <table className="students-table">
          <thead>
            <tr>
              <th>Student Name</th>
              <th>Attendance Status</th>
            </tr>
          </thead>

          <tbody>
            {classStudents.length === 0 ? (
              <tr>
                <td colSpan="2">
                  No students registered in this class.
                </td>
              </tr>
            ) : (
              classStudents.map(student => (
                <tr key={student.id}>
                  <td>{getStudentName(student)}</td>

                  <td>
                    <select
                      value={attendanceData[student.id] || ""}
                      onChange={e =>
                        markAttendance(student.id, e.target.value)
                      }
                    >
                      <option value="">Select status</option>
                      <option value="present">Present</option>
                      <option value="absent">Absent</option>
                      <option value="late">Late</option>
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <button
        className="primary-btn"
        onClick={saveAttendance}
        style={{ marginTop: "20px" }}
        disabled={saving || !selectedClass || classStudents.length === 0}
      >
        {saving ? "Saving Attendance..." : "Save Attendance"}
      </button>
    </div>
  );
}

export default Attendance;
