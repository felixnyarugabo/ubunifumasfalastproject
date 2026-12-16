
import { useState, useEffect, useCallback } from "react";
import { apiRequest } from "../context/SchoolContext";

function Subjects() {
  const [subjects, setSubjects] = useState([]);
  const [subjectName, setSubjectName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadSubjects = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/subjects");
      setSubjects(data.subjects || []);
    } catch (err) {
      setError(err.message || "Failed to load subjects.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const name = subjectName.trim();

    if (!name) {
      setError("Please enter a subject name.");
      return;
    }

    try {
      if (editingId) {
        await apiRequest(`/subjects/${editingId}`, {
          method: "PUT",
          body: JSON.stringify({ subjectName: name })
        });
      } else {
        await apiRequest("/subjects", {
          method: "POST",
          body: JSON.stringify({ subjectName: name })
        });
      }

      setSubjectName("");
      setEditingId(null);

      await loadSubjects();
    } catch (err) {
      setError(err.message || "Could not save subject.");
    }
  }

  function handleEdit(subject) {
    setEditingId(subject.id);
    setSubjectName(subject.subject_name);
    setError("");
  }

  async function handleDelete(id) {
    if (!window.confirm("Are you sure you want to delete this subject?")) {
      return;
    }

    setError("");

    try {
      await apiRequest(`/subjects/${id}`, {
        method: "DELETE"
      });

      await loadSubjects();
    } catch (err) {
      setError(
        err.message ||
        "Could not delete subject. It may already have student results."
      );
    }
  }

  function cancelEdit() {
    setEditingId(null);
    setSubjectName("");
    setError("");
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Subject Management</h1>
          <p>Add and manage subjects taught at MASFA SCHOOL.</p>
        </div>
      </div>

      <div className="student-form">
        <h2>{editingId ? "Edit Subject" : "Add New Subject"}</h2>

        {error && (
          <p style={{ color: "red" }}>{error}</p>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <input
              type="text"
              placeholder="Enter subject name"
              value={subjectName}
              onChange={e => setSubjectName(e.target.value)}
              required
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="primary-btn">
              {editingId ? "Update Subject" : "Add Subject"}
            </button>

            {editingId && (
              <button type="button" onClick={cancelEdit}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="students-table-container">
        <h2>Registered Subjects</h2>

        <table className="students-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Subject Name</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="3">Loading subjects...</td>
              </tr>
            ) : subjects.length === 0 ? (
              <tr>
                <td colSpan="3">No subjects registered yet.</td>
              </tr>
            ) : (
              subjects.map((subject, index) => (
                <tr key={subject.id}>
                  <td>{index + 1}</td>
                  <td>{subject.subject_name}</td>
                  <td>
                    <button onClick={() => handleEdit(subject)}>
                      Edit
                    </button>

                    <button onClick={() => handleDelete(subject.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="student-count">
        Total subjects: {subjects.length}
      </p>
    </div>
  );
}

export default Subjects;
