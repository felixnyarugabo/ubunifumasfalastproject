
import { useState, useContext } from "react";
import { SchoolContext, apiRequest } from "../context/SchoolContext";

const subjects = [
  "Mathematics", "English", "Kiswahili", "Science",
  "Social Studies", "CRE", "Art", "Music"
];

const emptyTeacher = {
  fullName: "",
  email: "",
  phone: "",
  gender: "",
  qualification: "",
  subjects: [],
  classes: []
};

function Teachers() {
  const { teachers, refreshData } = useContext(SchoolContext);

  const [teacher, setTeacher] = useState(emptyTeacher);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  function handleChange(e) {
    setTeacher({
      ...teacher,
      [e.target.name]: e.target.value
    });
  }

  function handleMultiSelect(e) {
    const values = Array.from(
      e.target.selectedOptions,
      option => option.value
    );

    setTeacher({
      ...teacher,
      [e.target.name]: values
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const payload = {
        fullName: teacher.fullName,
        email: teacher.email,
        phone: teacher.phone,
        gender: teacher.gender,
        qualification: teacher.qualification
      };

      if (editingId !== null) {
        await apiRequest(`/teachers/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest("/teachers", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }

      await refreshData();

      setTeacher(emptyTeacher);
      setEditingId(null);
      setShowForm(false);
      setMessage("Teacher saved successfully.");
    } catch (error) {
      setMessage(error.message || "Failed to save teacher.");
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(item) {
    setTeacher({
      ...emptyTeacher,
      fullName: item.fullName || item.full_name || "",
      email: item.email || "",
      phone: item.phone || "",
      gender: item.gender || "",
      qualification: item.qualification || ""
    });

    setEditingId(item.id);
    setShowForm(true);
    setMessage("");
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this teacher?")) return;

    try {
      await apiRequest(`/teachers/${id}`, {
        method: "DELETE"
      });

      await refreshData();
      setMessage("Teacher deleted successfully.");
    } catch (error) {
      setMessage(error.message || "Failed to delete teacher.");
    }
  }

  const filteredTeachers = teachers.filter(item =>
    (item.fullName || item.full_name || "")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="teachers-page">
      <div className="page-header">
        <div>
          <h1>Teachers</h1>
          <p>Manage teachers and their assignments.</p>
        </div>

        <button
          className="primary-btn"
          onClick={() => {
            setTeacher(emptyTeacher);
            setEditingId(null);
            setShowForm(true);
            setMessage("");
          }}
        >
          + Add Teacher
        </button>
      </div>

      {message && <p>{message}</p>}

      {showForm && (
        <form className="student-form" onSubmit={handleSubmit}>
          <h2>
            {editingId !== null ? "Edit Teacher" : "Register Teacher"}
          </h2>

          <div className="form-grid">
            <input
              name="fullName"
              placeholder="Full name"
              value={teacher.fullName}
              onChange={handleChange}
              required
            />

            <input
              type="email"
              name="email"
              placeholder="Email address"
              value={teacher.email}
              onChange={handleChange}
              required
            />

            <input
              name="phone"
              placeholder="Phone number"
              value={teacher.phone}
              onChange={handleChange}
              required
            />

            <select
              name="gender"
              value={teacher.gender}
              onChange={handleChange}
              required
            >
              <option value="">Select gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>

            <input
              name="qualification"
              placeholder="Academic qualification"
              value={teacher.qualification}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="primary-btn" disabled={saving}>
              {saving
                ? "Saving..."
                : editingId !== null
                  ? "Update Teacher"
                  : "Save Teacher"}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="student-tools">
        <input
          placeholder="Search teachers by name..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="students-table-container">
        <table className="students-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Gender</th>
              <th>Qualification</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredTeachers.length === 0 ? (
              <tr>
                <td colSpan="6">No teachers found.</td>
              </tr>
            ) : (
              filteredTeachers.map(item => (
                <tr key={item.id}>
                  <td>{item.fullName || item.full_name}</td>
                  <td>{item.email}</td>
                  <td>{item.phone}</td>
                  <td>{item.gender}</td>
                  <td>{item.qualification}</td>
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
        Total teachers: {teachers.length}
      </p>
    </div>
  );
}

export default Teachers;
