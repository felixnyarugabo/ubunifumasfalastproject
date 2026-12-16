
import { useState, useContext } from "react";
import { SchoolContext, apiRequest } from "../context/SchoolContext";

function Students() {
  const {
    students,
    setStudents,
    classes,
    refreshData
  } = useContext(SchoolContext);

  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [filterClass, setFilterClass] = useState("All");
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const emptyStudent = {
    firstName: "",
    lastName: "",
    gender: "",
    dateOfBirth: "",
    classId: "",
    address: ""
  };

  const [student, setStudent] = useState(emptyStudent);

  function getStudentValue(item, camelName, snakeName) {
    return item[camelName] ?? item[snakeName] ?? "";
  }

  function getClassName(item) {
    return (
      item.className ||
      item.class_name ||
      item.classTeacher ||
      "Not assigned"
    );
  }

  function handleChange(e) {
    setStudent({
      ...student,
      [e.target.name]: e.target.value
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);

    try {
      const selectedClass = classes.find(
        item => String(item.id) === String(student.classId)
      );

      const payload = {
        firstName: student.firstName.trim(),
        lastName: student.lastName.trim(),
        gender: student.gender,
        dateOfBirth: student.dateOfBirth,
        classId: student.classId ? Number(student.classId) : null,
        address: student.address,
        admissionNumber: editingId
          ? undefined
          : `ADM-${Date.now()}`,
        admissionDate: new Date().toISOString().slice(0, 10)
      };

      if (editingId) {
        await apiRequest(`/students/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest("/students", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }

      await refreshData();

      setStudent(emptyStudent);
      setEditingId(null);
      setShowForm(false);
    } catch (err) {
      setError(err.message || "Could not save student.");
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(item) {
    setStudent({
      firstName: getStudentValue(item, "firstName", "first_name"),
      lastName: getStudentValue(item, "lastName", "last_name"),
      gender: item.gender || "",
      dateOfBirth: item.dateOfBirth
        ? String(item.dateOfBirth).slice(0, 10)
        : item.date_of_birth
          ? String(item.date_of_birth).slice(0, 10)
          : "",
      classId: item.classId ?? item.class_id ?? "",
      address: item.address || ""
    });

    setEditingId(item.id);
    setShowForm(true);
    setError("");
  }

  async function handleDelete(id) {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this student?"
    );

    if (!confirmed) return;

    setError("");

    try {
      await apiRequest(`/students/${id}`, {
        method: "DELETE"
      });

      await refreshData();
    } catch (err) {
      setError(err.message || "Could not delete student.");
    }
  }

  const filteredStudents = students.filter(item => {
    const firstName = getStudentValue(item, "firstName", "first_name");
    const lastName = getStudentValue(item, "lastName", "last_name");

    const fullName = `${firstName} ${lastName}`.toLowerCase();

    const matchesSearch = fullName.includes(search.toLowerCase());

    const className = getClassName(item);

    const matchesClass =
      filterClass === "All" || className === filterClass;

    return matchesSearch && matchesClass;
  });

  return (
    <div className="students-page">
      <div className="page-header">
        <div>
          <h1>Students</h1>
          <p>Manage student registration and records.</p>
        </div>

        <button
          className="primary-btn"
          onClick={() => {
            setStudent(emptyStudent);
            setEditingId(null);
            setError("");
            setShowForm(true);
          }}
        >
          + Add Student
        </button>
      </div>

      {error && (
        <p style={{ color: "red", marginBottom: "15px" }}>
          {error}
        </p>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="student-form">
          <h2>{editingId ? "Edit Student" : "Register New Student"}</h2>

          <div className="form-grid">
            <input
              name="firstName"
              placeholder="First name"
              value={student.firstName}
              onChange={handleChange}
              required
            />

            <input
              name="lastName"
              placeholder="Last name"
              value={student.lastName}
              onChange={handleChange}
              required
            />

            <select
              name="gender"
              value={student.gender}
              onChange={handleChange}
              required
            >
              <option value="">Select gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>

            <input
              type="date"
              name="dateOfBirth"
              value={student.dateOfBirth}
              onChange={handleChange}
              required
            />

            <select
              name="classId"
              value={student.classId}
              onChange={handleChange}
            >
              <option value="">Not assigned</option>

              {classes.map(item => (
                <option key={item.id} value={item.id}>
                  {item.className || item.class_name}
                </option>
              ))}
            </select>

            <input
              name="address"
              placeholder="Home address"
              value={student.address}
              onChange={handleChange}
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
                : editingId
                  ? "Update Student"
                  : "Register Student"}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
                setStudent(emptyStudent);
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
          placeholder="Search student..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <select
          value={filterClass}
          onChange={e => setFilterClass(e.target.value)}
        >
          <option value="All">All Classes</option>

          {classes.map(item => {
            const name = item.className || item.class_name;

            return (
              <option key={item.id} value={name}>
                {name}
              </option>
            );
          })}
        </select>
      </div>

      <div className="students-table-container">
        <table className="students-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Gender</th>
              <th>Class</th>
              <th>Address</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredStudents.length === 0 ? (
              <tr>
                <td colSpan="5">No students found.</td>
              </tr>
            ) : (
              filteredStudents.map(item => (
                <tr key={item.id}>
                  <td>
                    {getStudentValue(item, "firstName", "first_name")}{" "}
                    {getStudentValue(item, "lastName", "last_name")}
                  </td>

                  <td>{item.gender}</td>

                  <td>{getClassName(item)}</td>

                  <td>{item.address || "Not provided"}</td>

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
        Total students: {students.length}
      </p>
    </div>
  );
}

export default Students;
