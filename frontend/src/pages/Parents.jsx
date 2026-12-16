
import { useState, useContext } from "react";
import { SchoolContext } from "../context/SchoolContext";

const emptyParent = {
  fullName: "",
  phone: "",
  email: "",
  address: "",
  studentIds: []
};

function Parents() {
  const { students, parents, setParents } = useContext(SchoolContext);

  const [parent, setParent] = useState(emptyParent);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");

  function handleChange(e) {
    setParent({
      ...parent,
      [e.target.name]: e.target.value
    });
  }

  function handleStudents(e) {
    const selectedIds = Array.from(
      e.target.selectedOptions,
      option => Number(option.value)
    );

    setParent({
      ...parent,
      studentIds: selectedIds
    });
  }

  function handleSubmit(e) {
    e.preventDefault();

    if (!parent.fullName.trim() || !parent.phone.trim()) {
      alert("Please enter the parent's name and phone number.");
      return;
    }

    if (parent.studentIds.length === 0) {
      alert("Please link at least one student to this parent.");
      return;
    }

    const validStudentIds = parent.studentIds.filter(id =>
      students.some(student => student.id === id)
    );

    if (validStudentIds.length === 0) {
      alert("Please select valid registered students.");
      return;
    }

    const parentData = {
      ...parent,
      fullName: parent.fullName.trim(),
      phone: parent.phone.trim(),
      email: parent.email.trim(),
      address: parent.address.trim(),
      studentIds: validStudentIds
    };

    if (editingId !== null) {
      setParents(previous =>
        previous.map(item =>
          item.id === editingId
            ? { ...parentData, id: editingId }
            : item
        )
      );
    } else {
      setParents(previous => [
        ...previous,
        { ...parentData, id: Date.now() }
      ]);
    }

    setParent(emptyParent);
    setEditingId(null);
    setShowForm(false);
  }

  function handleEdit(item) {
    setParent({
      ...item,
      studentIds: [...item.studentIds]
    });

    setEditingId(item.id);
    setShowForm(true);
  }

  function handleDelete(id) {
    if (window.confirm("Delete this parent record?")) {
      setParents(previous =>
        previous.filter(item => item.id !== id)
      );
    }
  }

  function getStudentNames(studentIds) {
    return studentIds.map(id => {
      const student = students.find(item => item.id === id);

      return student
        ? `${student.firstName} ${student.lastName}`
        : "Student record unavailable";
    }).join(", ");
  }

  const filteredParents = parents.filter(item =>
    item.fullName.toLowerCase().includes(search.toLowerCase()) ||
    item.phone.includes(search)
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Parents & Guardians</h1>
          <p>Manage parent information and student relationships.</p>
        </div>

        <button
          className="primary-btn"
          onClick={() => {
            setParent(emptyParent);
            setEditingId(null);
            setShowForm(true);
          }}
        >
          + Add Parent
        </button>
      </div>

      {showForm && (
        <form className="student-form" onSubmit={handleSubmit}>
          <h2>
            {editingId !== null ? "Edit Parent" : "Register Parent"}
          </h2>

          {students.length === 0 ? (
            <p>Please register students first.</p>
          ) : (
            <div className="form-grid">
              <input
                name="fullName"
                placeholder="Parent full name"
                value={parent.fullName}
                onChange={handleChange}
                required
              />

              <input
                name="phone"
                placeholder="Phone number"
                value={parent.phone}
                onChange={handleChange}
                required
              />

              <input
                type="email"
                name="email"
                placeholder="Email address"
                value={parent.email}
                onChange={handleChange}
              />

              <input
                name="address"
                placeholder="Home address"
                value={parent.address}
                onChange={handleChange}
              />

              <label>
                Link students (hold Ctrl to select multiple)

                <select
                  multiple
                  value={parent.studentIds.map(String)}
                  onChange={handleStudents}
                  required
                >
                  {students.map(student => (
                    <option key={student.id} value={student.id}>
                      {student.firstName} {student.lastName} - {student.className}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          <div className="form-actions">
            <button
              type="submit"
              className="primary-btn"
              disabled={students.length === 0}
            >
              {editingId !== null ? "Update Parent" : "Save Parent"}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
                setParent(emptyParent);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="student-tools">
        <input
          placeholder="Search by parent name or phone..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="students-table-container">
        <table className="students-table">
          <thead>
            <tr>
              <th>Parent Name</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Children</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredParents.length === 0 ? (
              <tr>
                <td colSpan="5">No parent records found.</td>
              </tr>
            ) : (
              filteredParents.map(item => (
                <tr key={item.id}>
                  <td>{item.fullName}</td>
                  <td>{item.phone}</td>
                  <td>{item.email || "Not provided"}</td>
                  <td>{getStudentNames(item.studentIds)}</td>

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
        Total parents: {parents.length}
      </p>
    </div>
  );
}

export default Parents;
