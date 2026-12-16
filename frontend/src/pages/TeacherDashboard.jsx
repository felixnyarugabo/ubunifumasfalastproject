
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

const API = "http://localhost:5000/api";

function TeacherDashboard() {
  const navigate = useNavigate();

  const token = localStorage.getItem("schoolToken");
  const user = JSON.parse(localStorage.getItem("schoolUser") || "null");

  const [courses, setCourses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);

  const [lessons, setLessons] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [materials, setMaterials] = useState({});
  const [materialForms, setMaterialForms] = useState({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLessonId, setUploadingLessonId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    title: "",
    description: "",
    subject_id: "",
    class_id: ""
  });

  const [lessonForm, setLessonForm] = useState({
    title: "",
    description: "",
    lesson_order: 1
  });

  // LOAD COURSES
  const loadCourses = async () => {
    try {
      const response = await fetch(`${API}/courses/my-courses`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load courses.");
      }

      setCourses(data.courses || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // LOAD SUBJECTS AND CLASSES
  const loadOptions = async () => {
    try {
      const headers = {
        Authorization: `Bearer ${token}`
      };

      const [subjectResponse, classResponse] = await Promise.all([
        fetch(`${API}/subjects`, { headers }),
        fetch(`${API}/classes`, { headers })
      ]);

      const subjectData = await subjectResponse.json();
      const classData = await classResponse.json();

      if (!subjectResponse.ok || !subjectData.success) {
        throw new Error(subjectData.message || "Could not load subjects.");
      }

      if (!classResponse.ok || !classData.success) {
        throw new Error(classData.message || "Could not load classes.");
      }

      setSubjects(subjectData.subjects || []);
      setClasses(classData.classes || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadCourses();
    loadOptions();
  }, []);

  // HANDLE COURSE FORM
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  // CREATE COURSE
  const createCourse = async (e) => {
    e.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API}/courses`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          subject_id: Number(form.subject_id),
          class_id: form.class_id ? Number(form.class_id) : null
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Course creation failed.");
      }

      setMessage("Course created successfully.");

      setForm({
        title: "",
        description: "",
        subject_id: "",
        class_id: ""
      });

      await loadCourses();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // PUBLISH COURSE
  const publishCourse = async (courseId) => {
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API}/courses/${courseId}/publish`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not publish course.");
      }

      setMessage("Course published successfully.");
      await loadCourses();
    } catch (err) {
      setError(err.message);
    }
  };

  // LOAD MATERIALS FOR ONE LESSON
  const loadMaterials = async (lessonId) => {
    try {
      const response = await fetch(`${API}/materials/lesson/${lessonId}`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load learning materials.");
      }

      setMaterials((current) => ({
        ...current,
        [lessonId]: data.materials || []
      }));
    } catch (err) {
      setError(err.message);
    }
  };

  // LOAD LESSONS AND THEIR MATERIALS
  const loadLessons = async (courseId) => {
    try {
      setError("");

      const response = await fetch(`${API}/lessons/course/${courseId}`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load lessons.");
      }

      const loadedLessons = data.lessons || [];
      setLessons(loadedLessons);

      await Promise.all(
        loadedLessons.map((lesson) => loadMaterials(lesson.id))
      );
    } catch (err) {
      setError(err.message);
    }
  };

  // OPEN LESSON MANAGER
  const openLessons = async (course) => {
    setSelectedCourse(course);
    setLessonForm({
      title: "",
      description: "",
      lesson_order: 1
    });
    setLessons([]);
    setMaterials({});
    setMaterialForms({});
    await loadLessons(course.id);
  };

  // CREATE LESSON
  const createLesson = async (e) => {
    e.preventDefault();

    if (!selectedCourse) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API}/lessons`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          course_id: selectedCourse.id,
          title: lessonForm.title,
          description: lessonForm.description,
          lesson_order: Number(lessonForm.lesson_order)
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not create lesson.");
      }

      setMessage("Lesson created successfully.");

      setLessonForm({
        title: "",
        description: "",
        lesson_order: lessons.length + 2
      });

      await loadLessons(selectedCourse.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // DELETE LESSON
  const deleteLesson = async (lessonId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this lesson? Its learning materials will also be deleted."
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API}/lessons/${lessonId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not delete lesson.");
      }

      setMessage("Lesson deleted successfully.");
      await loadLessons(selectedCourse.id);
    } catch (err) {
      setError(err.message);
    }
  };

  // UPDATE A MATERIAL FORM
  const handleMaterialFormChange = (lessonId, field, value) => {
    setMaterialForms((current) => ({
      ...current,
      [lessonId]: {
        title: "",
        material_type: "pdf",
        file: null,
        ...current[lessonId],
        [field]: value
      }
    }));
  };

  // UPLOAD A MATERIAL
  const uploadMaterial = async (e, lessonId) => {
    e.preventDefault();

    const materialForm = materialForms[lessonId] || {};

    if (!materialForm.title?.trim() || !materialForm.file) {
      setError("Enter a material title and choose a file.");
      return;
    }

    setUploadingLessonId(lessonId);
    setError("");
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("lesson_id", lessonId);
      formData.append("title", materialForm.title.trim());
      formData.append("material_type", materialForm.material_type || "pdf");
      formData.append("file", materialForm.file);

      const response = await fetch(`${API}/materials`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not upload material.");
      }

      setMessage("Learning material uploaded successfully.");

      setMaterialForms((current) => ({
        ...current,
        [lessonId]: {
          title: "",
          material_type: "pdf",
          file: null
        }
      }));

      await loadMaterials(lessonId);
      e.target.reset();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingLessonId(null);
    }
  };

  // LOGOUT
  const logout = () => {
    localStorage.removeItem("schoolToken");
    localStorage.removeItem("schoolUser");
    window.location.href = "/login";
  };

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.brand}>MASFA SCHOOL</h1>
          <p style={styles.subtitle}>Teacher Portal</p>
        </div>

        <div style={styles.headerButtons}>
          <button
            onClick={() => navigate("/teacher/messages")}
            style={styles.logout}
          >
            Private Messages
          </button>
          <button
            onClick={() => navigate("/teacher/community")}
            style={styles.logout}
          >
            Community
          </button>

          <button
            onClick={() => navigate("/teacher/settings")}
            style={styles.logout}
          >
            Settings
          </button>

          <button onClick={logout} style={styles.logout}>
            Logout
          </button>
        </div>
      </header>

      <main style={styles.main}>
        <section style={styles.welcome}>
          <div>
            <h2>Welcome, {user?.fullName || user?.name || "Teacher"}</h2>
            <p>Manage your courses and learning content.</p>
          </div>

          <div style={styles.count}>
            <strong>{courses.length}</strong>
            <span>My Courses</span>
          </div>
        </section>

        {error && <div style={styles.error}>{error}</div>}
        {message && <div style={styles.success}>{message}</div>}

        {/* SCHOOL COMMUNITY */}
        <section style={styles.communityCard}>
          <div>
            <h2>School Community</h2>
            <p>
              Connect with students, other teachers and administrators.
              Share messages, images, videos and audio.
            </p>
          </div>

          <button
            onClick={() => navigate("/teacher/community")}
            style={styles.communityButton}
          >
            Open Community Chat
          </button>
        </section>

        {/* CREATE COURSE */}
        <section style={styles.card}>
          <h2>Create a Course</h2>

          <form onSubmit={createCourse} style={styles.form}>
            <label style={styles.label}>Course title</label>
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="Course title"
              required
              style={styles.input}
            />

            <label style={styles.label}>Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Course description"
              rows="4"
              style={styles.input}
            />

            <label style={styles.label}>Select Subject</label>
            <select
              name="subject_id"
              value={form.subject_id}
              onChange={handleChange}
              required
              style={styles.input}
            >
              <option value="">Choose a subject</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.subject_name}
                </option>
              ))}
            </select>

            <label style={styles.label}>Select Class</label>
            <select
              name="class_id"
              value={form.class_id}
              onChange={handleChange}
              style={styles.input}
            >
              <option value="">All classes</option>
              {classes.map((schoolClass) => (
                <option key={schoolClass.id} value={schoolClass.id}>
                  {schoolClass.class_name}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={saving}
              style={styles.primaryButton}
            >
              {saving ? "Creating..." : "Create Course"}
            </button>
          </form>
        </section>

        {/* MY COURSES */}
        <section style={styles.card}>
          <h2>My Courses</h2>

          {loading ? (
            <p>Loading courses...</p>
          ) : courses.length === 0 ? (
            <p>No courses created yet.</p>
          ) : (
            <div style={styles.courseList}>
              {courses.map((course) => (
                <article key={course.id} style={styles.course}>
                  <div style={{ flex: 1 }}>
                    <h3>{course.title}</h3>
                    <p>{course.subject_name || "Subject not specified"}</p>
                    <p>{course.class_name || "All classes"}</p>
                    <span style={styles.status}>{course.status}</span>
                  </div>

                  <div style={styles.actions}>
                    <button
                      onClick={() => openLessons(course)}
                      style={styles.lessonButton}
                    >
                      Manage Lessons
                    </button>

                    {course.status === "draft" && (
                      <button
                        onClick={() => publishCourse(course.id)}
                        style={styles.publishButton}
                      >
                        Publish
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* LESSON AND MATERIAL MANAGEMENT */}
        {selectedCourse && (
          <section style={styles.card}>
            <div style={styles.sectionHeader}>
              <div>
                <h2>Manage Lessons and Materials</h2>
                <p>{selectedCourse.title}</p>
              </div>

              <button
                onClick={() => {
                  setSelectedCourse(null);
                  setLessons([]);
                  setMaterials({});
                  setError("");
                  setMessage("");
                }}
                style={styles.closeButton}
              >
                Close
              </button>
            </div>

            <h3>Add New Lesson</h3>

            <form onSubmit={createLesson} style={styles.form}>
              <label style={styles.label}>Lesson title</label>
              <input
                value={lessonForm.title}
                onChange={(e) =>
                  setLessonForm({ ...lessonForm, title: e.target.value })
                }
                placeholder="e.g. Introduction to Numbers"
                required
                style={styles.input}
              />

              <label style={styles.label}>Description</label>
              <textarea
                value={lessonForm.description}
                onChange={(e) =>
                  setLessonForm({ ...lessonForm, description: e.target.value })
                }
                placeholder="What will students learn?"
                rows="3"
                style={styles.input}
              />

              <label style={styles.label}>Lesson order</label>
              <input
                type="number"
                min="1"
                value={lessonForm.lesson_order}
                onChange={(e) =>
                  setLessonForm({
                    ...lessonForm,
                    lesson_order: e.target.value
                  })
                }
                required
                style={styles.input}
              />

              <button
                type="submit"
                disabled={saving}
                style={styles.primaryButton}
              >
                {saving ? "Saving..." : "Add Lesson"}
              </button>
            </form>

            <div style={styles.lessonList}>
              <h3>Course Lessons</h3>

              {lessons.length === 0 ? (
                <p>No lessons added yet.</p>
              ) : (
                lessons.map((lesson) => {
                  const lessonMaterialForm = materialForms[lesson.id] || {
                    title: "",
                    material_type: "pdf",
                    file: null
                  };

                  return (
                    <article key={lesson.id} style={styles.lesson}>
                      <div style={styles.lessonContent}>
                        <div style={styles.lessonHeading}>
                          <div>
                            <strong>
                              {lesson.lesson_order}. {lesson.title}
                            </strong>
                            <p>{lesson.description}</p>
                          </div>

                          <button
                            onClick={() => deleteLesson(lesson.id)}
                            style={styles.deleteButton}
                          >
                            Delete Lesson
                          </button>
                        </div>

                        <div style={styles.materialSection}>
                          <h4>Learning Materials</h4>

                          {(materials[lesson.id] || []).length === 0 ? (
                            <p>No materials uploaded for this lesson yet.</p>
                          ) : (
                            <ul style={styles.materialList}>
                              {(materials[lesson.id] || []).map((material) => (
                                <li key={material.id}>
                                  <span>
                                    {material.title} ({material.material_type})
                                  </span>
                                  {" â€” "}
                                  <a
                                    href={`http://localhost:5000${material.file_url}`}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    Open / Download
                                  </a>
                                </li>
                              ))}
                            </ul>
                          )}

                          <form
                            onSubmit={(e) => uploadMaterial(e, lesson.id)}
                            style={styles.materialForm}
                          >
                            <label style={styles.label}>Material title</label>
                            <input
                              value={lessonMaterialForm.title}
                              onChange={(e) =>
                                handleMaterialFormChange(
                                  lesson.id,
                                  "title",
                                  e.target.value
                                )
                              }
                              placeholder="e.g. Number exercises"
                              required
                              style={styles.input}
                            />

                            <label style={styles.label}>Material type</label>
                            <select
                              value={lessonMaterialForm.material_type}
                              onChange={(e) =>
                                handleMaterialFormChange(
                                  lesson.id,
                                  "material_type",
                                  e.target.value
                                )
                              }
                              style={styles.input}
                            >
                              <option value="pdf">PDF</option>
                              <option value="video">Video</option>
                              <option value="document">Document</option>
                            </select>

                            <label style={styles.label}>Choose file</label>
                            <input
                              type="file"
                              accept=".pdf,.mp4,.webm,.doc,.docx,.ppt,.pptx"
                              required
                              onChange={(e) =>
                                handleMaterialFormChange(
                                  lesson.id,
                                  "file",
                                  e.target.files[0] || null
                                )
                              }
                              style={styles.input}
                            />

                            <button
                              type="submit"
                              disabled={uploadingLessonId === lesson.id}
                              style={styles.uploadButton}
                            >
                              {uploadingLessonId === lesson.id
                                ? "Uploading..."
                                : "Upload Material"}
                            </button>
                          </form>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f1f5f9",
    fontFamily: "Arial, sans-serif"
  },

  header: {
    background: "#123c32",
    color: "white",
    padding: "18px 5%",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px"
  },

  headerButtons: {
    display: "flex",
    gap: "10px",
    alignItems: "center",
    flexWrap: "wrap"
  },

  brand: {
    margin: 0,
    fontSize: "21px"
  },

  subtitle: {
    margin: "5px 0 0",
    color: "#cbd5e1"
  },

  logout: {
    padding: "10px 18px",
    background: "white",
    color: "#123c32",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer"
  },

  main: {
    maxWidth: "1050px",
    margin: "30px auto",
    padding: "0 18px"
  },

  welcome: {
    background: "white",
    borderRadius: "12px",
    padding: "24px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    marginBottom: "22px"
  },

  count: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    background: "#ecfdf5",
    color: "#087a50",
    padding: "15px 25px",
    borderRadius: "10px"
  },

  communityCard: {
    background: "white",
    padding: "25px",
    borderRadius: "12px",
    marginBottom: "22px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    flexWrap: "wrap",
    borderLeft: "5px solid #087a50"
  },

  communityButton: {
    padding: "12px 20px",
    background: "#087a50",
    color: "white",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: "600"
  },

  card: {
    background: "white",
    padding: "25px",
    borderRadius: "12px",
    marginBottom: "22px"
  },

  form: {
    display: "flex",
    flexDirection: "column",
    maxWidth: "650px"
  },

  label: {
    fontWeight: "600",
    margin: "14px 0 7px",
    color: "#334155"
  },

  input: {
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "15px",
    width: "100%",
    boxSizing: "border-box"
  },

  primaryButton: {
    marginTop: "20px",
    padding: "13px",
    background: "#087a50",
    color: "white",
    border: "none",
    borderRadius: "7px",
    fontWeight: "600",
    cursor: "pointer"
  },

  courseList: {
    display: "grid",
    gap: "14px"
  },

  course: {
    border: "1px solid #e2e8f0",
    borderRadius: "9px",
    padding: "17px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    flexWrap: "wrap"
  },

  actions: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap"
  },

  status: {
    display: "inline-block",
    padding: "5px 10px",
    borderRadius: "20px",
    background: "#fef3c7",
    color: "#92400e",
    fontSize: "12px",
    marginTop: "6px"
  },

  publishButton: {
    padding: "10px 15px",
    background: "#087a50",
    color: "white",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer"
  },

  lessonButton: {
    padding: "10px 15px",
    background: "#1d4ed8",
    color: "white",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer"
  },

  closeButton: {
    padding: "9px 15px",
    background: "#e2e8f0",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer"
  },

  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    marginBottom: "20px"
  },

  lessonList: {
    marginTop: "30px"
  },

  lesson: {
    padding: "17px",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    marginBottom: "14px"
  },

  lessonContent: {
    width: "100%"
  },

  lessonHeading: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    flexWrap: "wrap"
  },

  materialSection: {
    marginTop: "18px",
    padding: "16px",
    background: "#f8fafc",
    borderRadius: "8px"
  },

  materialList: {
    paddingLeft: "20px",
    lineHeight: "1.9",
    overflowWrap: "anywhere"
  },

  materialForm: {
    display: "flex",
    flexDirection: "column",
    maxWidth: "650px",
    marginTop: "15px"
  },

  uploadButton: {
    marginTop: "15px",
    padding: "11px 15px",
    background: "#1d4ed8",
    color: "white",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: "600"
  },

  deleteButton: {
    padding: "8px 12px",
    background: "#fee2e2",
    color: "#b91c1c",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer"
  },

  error: {
    background: "#fee2e2",
    color: "#b91c1c",
    padding: "12px",
    borderRadius: "8px",
    marginBottom: "15px"
  },

  success: {
    background: "#dcfce7",
    color: "#166534",
    padding: "12px",
    borderRadius: "8px",
    marginBottom: "15px"
  }
};

export default TeacherDashboard;

