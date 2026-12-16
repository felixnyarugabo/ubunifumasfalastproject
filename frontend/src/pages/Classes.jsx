
import { useState, useContext } from "react";
import {
  SchoolContext,
  apiRequest
} from "../context/SchoolContext";

const gradeOptions = [
  "Grade 1",
  "Grade 2",
  "Grade 3",
  "Grade 4",
  "Grade 5",
  "Grade 6"
];

const emptyClass = {
  className: "",
  teacherId: "",
  academicYear: "2026",
  capacity: ""
};

function Classes() {
  const {
    classes,
    teachers,
    refreshData
  } = useContext(SchoolContext);

  const [classData, setClassData] = useState(emptyClass);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function handleChange(e) {
    setClassData({
      ...classData,
      [e.target.name]: e.target.value
    });
  }

  function getClassName(item) {
    return item.className || item.class_name || "";
  }

  function getTeacherName(item) {
    return (
      item.classTeacher ||
      item.class_teacher ||
      item.teacher_name ||
      "Not assigned"
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setSaving(true);
    setError("");

    try {
      const payload = {
        className: classData.className,
        teacherId: classData.teacherId
          ? Number(classData.teacherId)
          : null,
        academicYear: Number(classData.academicYear),
        capacity: Number(classData.capacity)
      };

      if (editingId !== null) {
        await apiRequest(`/classes/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest("/classes", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }

      await refreshData();

      setClassData(emptyClass);
      setEditingId(null);
      setShowForm(false);
    } catch (err) {
      setError(err.message || "Unable to save class.");
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(item) {
    setClassData({
      className: getClassName(item),
      teacherId: item.teacherId ?? item.teacher_id ?? "",
      academicYear: item.academicYear ?? item.academic_year ?? "2026",
      capacity: item.capacity ?? ""
    });

    setEditingId(item.id);
    setShowForm(true);
    setError("");
  }

  async function handleDelete(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this class?"
    );

    if (!confirmed) return;

    setError("");

    try {
      await apiRequest(`/classes/${id}`, {
        method: "DELETE"
      });

      await refreshData();
    } catch (err) {
      setError(err.message || "Unable to delete class.");
    }
  }

  const filteredClasses = classes.filter(item =>
    getClassName(item).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="classes-page">

      <div className="page-header">
        <div>
          <h1>Classes</h1>
          <p>Manage school classes and class teachers.</p>
        </div>

        <button
          className="primary-btn"
          onClick={() => {
            setClassData(emptyClass);
            setEditingId(null);
            setError("");
            setShowForm(true);
          }}
        >
          + Add Class
        </button>
      </div>

      {error && (
        <p style={{ color: "red", marginBottom: "15px" }}>
          {error}
        </p>
      )}

      {showForm && (
        <form className="student-form" onSubmit={handleSubmit}>

          <h2>
            {editingId !== null ? "Edit Class" : "Create Class"}
          </h2>

          <div className="form-grid">

            <select
              name="className"
              value={classData.className}
              onChange={handleChange}
              required
            >
              <option value="">Select class</option>

              {gradeOptions.map(grade => (
                <option key={grade} value={grade}>
                  {grade}
                </option>
              ))}
            </select>

            <select
              name="teacherId"
              value={classData.teacherId}
              onChange={handleChange}
            >
              <option value="">No teacher assigned</option>

              {teachers.map(teacher => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.fullName || teacher.full_name}
                </option>
              ))}
            </select>

            <input
              name="academicYear"
              type="number"
              placeholder="Academic year"
              value={classData.academicYear}
              onChange={handleChange}
              required
            />

            <input
              name="capacity"
              type="number"
              placeholder="Class capacity"
              min="1"
              value={classData.capacity}
              onChange={handleChange}
              required
            />

          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="primary-btn"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingId !== null
                  ? "Update Class"
                  : "Save Class"}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setClassData(emptyClass);
                setEditingId(null);
                setError("");
              }}
            >
              Cancel
            </button>
          </div>

        </form>
      )}

      <div className="student-tools">
        <input
          type="text"
          placeholder="Search classes..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="students-table-container">
        <table className="students-table">

          <thead>
            <tr>
              <th>Class</th>
              <th>Class Teacher</th>
              <th>Academic Year</th>
              <th>Capacity</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredClasses.length === 0 ? (
              <tr>
                <td colSpan="5">No classes found.</td>
              </tr>
            ) : (
              filteredClasses.map(item => (
                <tr key={item.id}>
                  <td>{getClassName(item)}</td>
                  <td>{getTeacherName(item)}</td>
                  <td>
                    {item.academicYear || item.academic_year}
                  </td>
                  <td>{item.capacity}</td>
                  <td>
                    <button onClick={() => handleEdit(item)}>
                      Edit
                    </button>

                    <button onClick={() => handleDelete(item.id)}>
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
        Total classes: {classes.length}
      </p>

    </div>
  );
}

export default Classes;
