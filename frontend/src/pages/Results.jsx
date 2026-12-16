
import { useState, useEffect, useContext, useCallback } from "react";
import { SchoolContext } from "../context/SchoolContext";
import { apiRequest } from "../context/SchoolContext";

function Results() {
  const { students, classes, refreshData } = useContext(SchoolContext);

  const [subjects, setSubjects] = useState([]);
  const [exams, setExams] = useState([]);
  const [results, setResults] = useState([]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [selectedClass, setSelectedClass] = useState("All");
  const [selectedExam, setSelectedExam] = useState("All");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const emptyResult = {
    studentId: "",
    subjectId: "",
    examId: "",
    marks: "",
    maxMarks: "100",
    remarks: ""
  };

  const [result, setResult] = useState(emptyResult);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [subjectData, examData, resultData] = await Promise.all([
        apiRequest("/subjects"),
        apiRequest("/exams"),
        apiRequest("/results")
      ]);

      setSubjects(subjectData.subjects || []);
      setExams(examData.exams || []);
      setResults(resultData.results || []);
    } catch (err) {
      setError(err.message || "Failed to load results data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function getStudentId(student) {
    return student.id;
  }

  function getStudentName(student) {
    return (
      student.firstName ||
      student.first_name ||
      ""
    ) + " " + (
      student.lastName ||
      student.last_name ||
      ""
    );
  }

  function getStudentClassId(student) {
    return student.classId ?? student.class_id ?? "";
  }

  function getStudentClass(student) {
    const classId = getStudentClassId(student);

    const schoolClass = classes.find(
      item => String(item.id) === String(classId)
    );

    return (
      student.className ||
      student.class_name ||
      schoolClass?.className ||
      schoolClass?.class_name ||
      "Unassigned"
    );
  }

  function getResultStudent(item) {
    return students.find(
      student => String(getStudentId(student)) === String(item.student_id)
    );
  }

  function getResultStudentName(item) {
    const student = getResultStudent(item);

    return student
      ? getStudentName(student).trim()
      : item.student_name || "Unknown student";
  }

  function getResultClass(item) {
    const student = getResultStudent(item);
    return student ? getStudentClass(student) : "Unassigned";
  }

  function getPercentage(item) {
    const marks = Number(item.marks);
    const maximum = Number(item.max_marks);

    if (!maximum) return 0;

    return (marks / maximum) * 100;
  }

  function getGrade(percentage) {
    if (percentage >= 80) return "A";
    if (percentage >= 70) return "B";
    if (percentage >= 60) return "C";
    if (percentage >= 50) return "D";
    return "E";
  }

  function handleChange(e) {
    setResult({
      ...result,
      [e.target.name]: e.target.value
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const marks = Number(result.marks);
    const maxMarks = Number(result.maxMarks);

    if (!result.studentId || !result.subjectId || !result.examId) {
      setError("Please select a student, subject and exam.");
      return;
    }

    if (
      !Number.isFinite(marks) ||
      !Number.isFinite(maxMarks) ||
      maxMarks <= 0 ||
      marks < 0 ||
      marks > maxMarks
    ) {
      setError("Enter valid marks. Marks cannot exceed maximum marks.");
      return;
    }

    const payload = {
      studentId: Number(result.studentId),
      subjectId: Number(result.subjectId),
      examId: Number(result.examId),
      marks,
      maxMarks,
      remarks: result.remarks
    };

    try {
      if (editingId) {
        await apiRequest(`/results/${editingId}`, {
          method: "PUT",
          body: JSON.stringify({
            marks,
            maxMarks,
            remarks: result.remarks
          })
        });

        alert("Result updated successfully!");
      } else {
        await apiRequest("/results", {
          method: "POST",
          body: JSON.stringify(payload)
        });

        alert("Result recorded successfully!");
      }

      setResult(emptyResult);
      setEditingId(null);
      setShowForm(false);

      await loadData();

      if (refreshData) {
        await refreshData();
      }
    } catch (err) {
      setError(err.message || "Failed to save result.");
    }
  }

  function handleEdit(item) {
    setEditingId(item.id);

    setResult({
      studentId: String(item.student_id),
      subjectId: String(item.subject_id),
      examId: String(item.exam_id),
      marks: String(item.marks),
      maxMarks: String(item.max_marks),
      remarks: item.remarks || ""
    });

    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id) {
    if (!window.confirm("Are you sure you want to delete this result?")) {
      return;
    }

    try {
      await apiRequest(`/results/${id}`, {
        method: "DELETE"
      });

      alert("Result deleted successfully!");
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to delete result.");
    }
  }

  function cancelForm() {
    setShowForm(false);
    setEditingId(null);
    setResult(emptyResult);
    setError("");
  }

  const filteredResults = results.filter(item => {
    const studentName = getResultStudentName(item).toLowerCase();
    const className = getResultClass(item);
    const examId = String(item.exam_id);

    const matchesSearch = studentName.includes(search.toLowerCase());

    const matchesClass =
      selectedClass === "All" || className === selectedClass;

    const matchesExam =
      selectedExam === "All" || examId === selectedExam;

    return matchesSearch && matchesClass && matchesExam;
  });

  const totalResults = results.length;

  const averagePercentage = totalResults
    ? results.reduce((sum, item) => sum + getPercentage(item), 0) /
      totalResults
    : 0;

  const passedResults = results.filter(
    item => getPercentage(item) >= 50
  ).length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Results Management</h1>
          <p>Record and manage student academic performance.</p>
        </div>

        <button
          className="primary-btn"
          onClick={() => {
            cancelForm();
            setShowForm(true);
          }}
        >
          + Add Result
        </button>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      <div className="dashboard-cards">
        <div className="dashboard-card">
          <h3>Total Results</h3>
          <h2>{totalResults}</h2>
        </div>

        <div className="dashboard-card">
          <h3>Average Score</h3>
          <h2>{averagePercentage.toFixed(1)}%</h2>
        </div>

        <div className="dashboard-card">
          <h3>Passed Results</h3>
          <h2>{passedResults}</h2>
        </div>

        <div className="dashboard-card">
          <h3>Failed Results</h3>
          <h2>{totalResults - passedResults}</h2>
        </div>
      </div>

      {showForm && (
        <form className="student-form" onSubmit={handleSubmit}>
          <h2>{editingId ? "Edit Student Result" : "Record Student Result"}</h2>

          {students.length === 0 ||
          subjects.length === 0 ||
          exams.length === 0 ? (
            <p>
              You need registered students, subjects and exams before
              recording results.
            </p>
          ) : (
            <div className="form-grid">
              <select
                name="studentId"
                value={result.studentId}
                onChange={handleChange}
                required
                disabled={Boolean(editingId)}
              >
                <option value="">Select student</option>

                {students.map(student => (
                  <option
                    key={student.id}
                    value={student.id}
                  >
                    {getStudentName(student)} - {getStudentClass(student)}
                  </option>
                ))}
              </select>

              <select
                name="subjectId"
                value={result.subjectId}
                onChange={handleChange}
                required
                disabled={Boolean(editingId)}
              >
                <option value="">Select subject</option>

                {subjects.map(subject => (
                  <option key={subject.id} value={subject.id}>
                    {subject.subject_name}
                  </option>
                ))}
              </select>

              <select
                name="examId"
                value={result.examId}
                onChange={handleChange}
                required
                disabled={Boolean(editingId)}
              >
                <option value="">Select exam</option>

                {exams.map(exam => (
                  <option key={exam.id} value={exam.id}>
                    {exam.exam_name} - {exam.exam_type} - {exam.academic_year}
                  </option>
                ))}
              </select>

              <input
                type="number"
                name="marks"
                placeholder="Marks obtained"
                min="0"
                step="0.01"
                value={result.marks}
                onChange={handleChange}
                required
              />

              <input
                type="number"
                name="maxMarks"
                placeholder="Maximum marks"
                min="1"
                step="0.01"
                value={result.maxMarks}
                onChange={handleChange}
                required
              />

              <input
                type="text"
                name="remarks"
                placeholder="Remarks (optional)"
                value={result.remarks}
                onChange={handleChange}
              />
            </div>
          )}

          <div className="form-actions">
            <button
              type="submit"
              className="primary-btn"
              disabled={
                students.length === 0 ||
                subjects.length === 0 ||
                exams.length === 0
              }
            >
              {editingId ? "Update Result" : "Save Result"}
            </button>

            <button type="button" onClick={cancelForm}>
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

        <select
          value={selectedClass}
          onChange={e => setSelectedClass(e.target.value)}
        >
          <option value="All">All Classes</option>

          {classes.map(item => (
            <option
              key={item.id}
              value={item.className || item.class_name}
            >
              {item.className || item.class_name}
            </option>
          ))}
        </select>

        <select
          value={selectedExam}
          onChange={e => setSelectedExam(e.target.value)}
        >
          <option value="All">All Exams</option>

          {exams.map(exam => (
            <option key={exam.id} value={exam.id}>
              {exam.exam_name}
            </option>
          ))}
        </select>
      </div>

      <div className="students-table-container">
        <table className="students-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Class</th>
              <th>Subject</th>
              <th>Exam</th>
              <th>Marks</th>
              <th>Percentage</th>
              <th>Grade</th>
              <th>Remarks</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="9">Loading results...</td>
              </tr>
            ) : filteredResults.length === 0 ? (
              <tr>
                <td colSpan="9">No results recorded.</td>
              </tr>
            ) : (
              filteredResults.map(item => {
                const percentage = getPercentage(item);

                return (
                  <tr key={item.id}>
                    <td>{getResultStudentName(item)}</td>
                    <td>{getResultClass(item)}</td>
                    <td>{item.subject_name}</td>
                    <td>{item.exam_name}</td>
                    <td>{item.marks}/{item.max_marks}</td>
                    <td>{percentage.toFixed(1)}%</td>
                    <td>{item.grade || getGrade(percentage)}</td>
                    <td>{item.remarks || "-"}</td>

                    <td>
                      <button onClick={() => handleEdit(item)}>
                        Edit
                      </button>

                      <button onClick={() => handleDelete(item.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <p className="student-count">
        Showing {filteredResults.length} of {totalResults} results
      </p>
    </div>
  );
}

export default Results;
