
import { useState, useEffect, useCallback } from "react";
import { apiRequest } from "../context/SchoolContext";

function Exams() {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    examName: "",
    examType: "Opener",
    academicYear: "2026",
    term: "Term 1",
    startDate: "",
    endDate: ""
  });

  const loadExams = useCallback(async () => {
    try {
      setLoading(true);
      const response = await apiRequest("/exams");
      setExams(response.exams || []);
    } catch (error) {
      setMessage(error.message || "Failed to load exams.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadExams();
  }, [loadExams]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const resetForm = () => {
    setForm({
      examName: "",
      examType: "Opener",
      academicYear: "2026",
      term: "Term 1",
      startDate: "",
      endDate: ""
    });
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      const url = editingId ? `/exams/${editingId}` : "/exams";
      const method = editingId ? "PUT" : "POST";

      const response = await apiRequest(url, {
        method,
        body: JSON.stringify(form)
      });

      if (response.success) {
        setMessage(editingId ? "Exam updated successfully!" : "Exam added successfully!");
        resetForm();
        loadExams();
      } else {
        setMessage(response.message || "Could not save exam.");
      }
    } catch (error) {
      setMessage(error.message || "Could not save exam.");
    }
  };

  const editExam = (exam) => {
    setEditingId(exam.id);
    setForm({
      examName: exam.exam_name || "",
      examType: exam.exam_type || "Opener",
      academicYear: String(exam.academic_year || "2026"),
      term: exam.term || "Term 1",
      startDate: exam.start_date ? String(exam.start_date).slice(0, 10) : "",
      endDate: exam.end_date ? String(exam.end_date).slice(0, 10) : ""
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteExam = async (id) => {
    if (!window.confirm("Are you sure you want to delete this exam?")) return;

    try {
      const response = await apiRequest(`/exams/${id}`, {
        method: "DELETE"
      });

      if (response.success) {
        setMessage("Exam deleted successfully.");
        loadExams();
      } else {
        setMessage(response.message || "Could not delete exam.");
      }
    } catch (error) {
      setMessage(error.message || "Could not delete exam.");
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Exam Management</h1>
          <p>Create and manage school examinations.</p>
        </div>
      </div>

      {message && <p className="form-message">{message}</p>}

      <form className="student-form" onSubmit={handleSubmit}>
        <h2>{editingId ? "Edit Exam" : "Add New Exam"}</h2>

        <div className="form-grid">
          <div>
            <label>Exam Name</label>
            <input
              name="examName"
              value={form.examName}
              onChange={handleChange}
              placeholder="e.g. Term 1 Mathematics Assessment"
              required
            />
          </div>

          <div>
            <label>Exam Type</label>
            <select name="examType" value={form.examType} onChange={handleChange}>
              <option value="Opener">Opener</option>
              <option value="Midterm">Midterm</option>
              <option value="End-Term">End-Term</option>
            </select>
          </div>

          <div>
            <label>Academic Year</label>
            <input
              type="number"
              name="academicYear"
              value={form.academicYear}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label>Term</label>
            <select name="term" value={form.term} onChange={handleChange}>
              <option>Term 1</option>
              <option>Term 2</option>
              <option>Term 3</option>
            </select>
          </div>

          <div>
            <label>Start Date</label>
            <input
              type="date"
              name="startDate"
              value={form.startDate}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label>End Date</label>
            <input
              type="date"
              name="endDate"
              value={form.endDate}
              onChange={handleChange}
              min={form.startDate || undefined}
              required
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="primary-btn">
            {editingId ? "Update Exam" : "Save Exam"}
          </button>

          {editingId && (
            <button type="button" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="students-table-container">
        <h2>Registered Exams ({exams.length})</h2>

        {loading ? (
          <p>Loading exams...</p>
        ) : exams.length === 0 ? (
          <p>No exams registered yet.</p>
        ) : (
          <table className="students-table">
            <thead>
              <tr>
                <th>Exam Name</th>
                <th>Type</th>
                <th>Year</th>
                <th>Term</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {exams.map((exam) => (
                <tr key={exam.id}>
                  <td>{exam.exam_name}</td>
                  <td>{exam.exam_type}</td>
                  <td>{exam.academic_year}</td>
                  <td>{exam.term}</td>
                  <td>{exam.start_date ? String(exam.start_date).slice(0, 10) : "-"}</td>
                  <td>{exam.end_date ? String(exam.end_date).slice(0, 10) : "-"}</td>
                  <td>
                    <button type="button" onClick={() => editExam(exam)}>
                      Edit
                    </button>
                    <button type="button" onClick={() => deleteExam(exam.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default Exams;
