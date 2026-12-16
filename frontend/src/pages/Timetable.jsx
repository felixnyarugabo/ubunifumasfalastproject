
import { useState, useContext, useEffect } from "react";
import { SchoolContext } from "../context/SchoolContext";

const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday"
];

const subjects = [
  "Mathematics",
  "English",
  "Kiswahili",
  "Science",
  "Social Studies",
  "CRE",
  "Art",
  "Music"
];

const emptyLesson = {
  className: "",
  day: "Monday",
  subject: "",
  teacherId: "",
  startTime: "",
  endTime: ""
};

function Timetable() {
  const {
    classes,
    teachers,
    lessons,
    setLessons
  } = useContext(SchoolContext);

  const [lesson, setLesson] = useState(emptyLesson);
  const [selectedClass, setSelectedClass] = useState("");
  const [showForm, setShowForm] = useState(false);

  // Select the first registered class automatically
  useEffect(() => {
    const classExists = classes.some(
      item => item.className === selectedClass
    );

    if (!classExists) {
      setSelectedClass(classes[0]?.className || "");
    }
  }, [classes, selectedClass]);

  // Handle form inputs
  function handleChange(e) {
    setLesson({
      ...lesson,
      [e.target.name]: e.target.value
    });
  }

  // Save lesson
  function handleSubmit(e) {
    e.preventDefault();

    if (!classes.some(item => item.className === lesson.className)) {
      alert("Please select a registered class.");
      return;
    }

    if (lesson.endTime <= lesson.startTime) {
      alert("End time must be later than start time.");
      return;
    }

    const teacher = teachers.find(
      item => item.id === Number(lesson.teacherId)
    );

    if (!teacher) {
      alert("Please select a valid teacher.");
      return;
    }

    // Check class timetable conflicts
    const overlaps = lessons.some(item =>
      item.className === lesson.className &&
      item.day === lesson.day &&
      lesson.startTime < item.endTime &&
      lesson.endTime > item.startTime
    );

    if (overlaps) {
      alert("This class already has a lesson during that time.");
      return;
    }

    // Check teacher timetable conflicts
    const teacherBusy = lessons.some(item =>
      item.teacherId === teacher.id &&
      item.day === lesson.day &&
      lesson.startTime < item.endTime &&
      lesson.endTime > item.startTime
    );

    if (teacherBusy) {
      alert("This teacher already has a lesson during that time.");
      return;
    }

    // Save to shared context
    setLessons([
      ...lessons,
      {
        ...lesson,
        id: Date.now(),
        teacherId: teacher.id,
        teacherName: teacher.fullName
      }
    ]);

    setLesson({
      ...emptyLesson,
      className: selectedClass
    });

    setShowForm(false);
  }

  // Delete lesson
  function handleDelete(id) {
    if (window.confirm("Are you sure you want to delete this lesson?")) {
      setLessons(lessons.filter(item => item.id !== id));
    }
  }

  // Get lessons for selected class
  const classLessons = lessons.filter(
    item => item.className === selectedClass
  );

  return (
    <div className="timetable-page">

      {/* Page header */}

      <div className="page-header">
        <div>
          <h1>Timetable</h1>
          <p>Manage weekly class lessons and teacher assignments.</p>
        </div>

        <button
          className="primary-btn"
          disabled={classes.length === 0 || teachers.length === 0}
          onClick={() => {
            setLesson({
              ...emptyLesson,
              className: selectedClass
            });

            setShowForm(true);
          }}
        >
          + Add Lesson
        </button>
      </div>

      {/* Class selection */}

      <div className="student-tools">
        <select
          value={selectedClass}
          onChange={e => setSelectedClass(e.target.value)}
          disabled={classes.length === 0}
        >
          <option value="">Select class</option>

          {classes.map(item => (
            <option key={item.id} value={item.className}>
              {item.className}
            </option>
          ))}
        </select>
      </div>

      {/* Empty state */}

      {classes.length === 0 && (
        <div className="students-content">
          <p>No registered classes found. Please create classes first.</p>
        </div>
      )}

      {classes.length > 0 && teachers.length === 0 && (
        <div className="students-content">
          <p>Please register teachers before creating timetable lessons.</p>
        </div>
      )}

      {/* Add lesson form */}

      {showForm && (
        <form className="student-form" onSubmit={handleSubmit}>

          <h2>Add Lesson</h2>

          <div className="form-grid">

            {/* Select registered class */}

            <select
              name="className"
              value={lesson.className}
              onChange={handleChange}
              required
            >
              <option value="">Select class</option>

              {classes.map(item => (
                <option key={item.id} value={item.className}>
                  {item.className}
                </option>
              ))}
            </select>

            {/* Select day */}

            <select
              name="day"
              value={lesson.day}
              onChange={handleChange}
              required
            >
              {days.map(day => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>

            {/* Select subject */}

            <select
              name="subject"
              value={lesson.subject}
              onChange={handleChange}
              required
            >
              <option value="">Select subject</option>

              {subjects.map(subject => (
                <option key={subject} value={subject}>
                  {subject}
                </option>
              ))}
            </select>

            {/* Select registered teacher */}

            <select
              name="teacherId"
              value={lesson.teacherId}
              onChange={handleChange}
              required
            >
              <option value="">Select teacher</option>

              {teachers.map(teacher => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.fullName}
                </option>
              ))}
            </select>

            {/* Start time */}

            <label>
              Start time

              <input
                type="time"
                name="startTime"
                value={lesson.startTime}
                onChange={handleChange}
                required
              />
            </label>

            {/* End time */}

            <label>
              End time

              <input
                type="time"
                name="endTime"
                value={lesson.endTime}
                onChange={handleChange}
                required
              />
            </label>

          </div>

          <div className="form-actions">

            <button type="submit" className="primary-btn">
              Save Lesson
            </button>

            <button
              type="button"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>

          </div>

        </form>
      )}

      {/* Timetable table */}

      {classes.length > 0 && (
        <div className="students-table-container">

          <table className="students-table">

            <thead>
              <tr>
                <th>Day</th>
                <th>Time</th>
                <th>Subject</th>
                <th>Teacher</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>

              {classLessons.length === 0 ? (
                <tr>
                  <td colSpan="5">
                    No lessons scheduled for this class.
                  </td>
                </tr>
              ) : (

                [...classLessons]
                  .sort((a, b) =>
                    days.indexOf(a.day) - days.indexOf(b.day) ||
                    a.startTime.localeCompare(b.startTime)
                  )
                  .map(item => (
                    <tr key={item.id}>

                      <td>{item.day}</td>

                      <td>
                        {item.startTime} - {item.endTime}
                      </td>

                      <td>{item.subject}</td>

                      <td>{item.teacherName}</td>

                      <td>
                        <button
                          onClick={() => handleDelete(item.id)}
                        >
                          Delete
                        </button>
                      </td>

                    </tr>
                  ))

              )}

            </tbody>

          </table>

        </div>
      )}

      <p className="student-count">
        Total lessons for {selectedClass || "No class selected"}:{" "}
        {classLessons.length}
      </p>

    </div>
  );
}

export default Timetable;
