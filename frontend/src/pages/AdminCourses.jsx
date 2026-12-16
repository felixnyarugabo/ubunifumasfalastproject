
import { useEffect, useState } from "react";
import { BookOpen, Upload, Send, Eye, EyeOff } from "lucide-react";

const API = "http://localhost:5000/api";

function AdminCourses() {
  const [courses, setCourses] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [thumbnail, setThumbnail] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const token = localStorage.getItem("schoolToken");

  const headers = {
    Authorization: `Bearer ${token}`
  };

  const fetchCourses = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API}/courses/admin`, {
        headers
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load courses.");
      }

      setCourses(data.courses || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  const handleThumbnailChange = (event) => {
    const file = event.target.files[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG, or WEBP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must not exceed 5 MB.");
      return;
    }

    setThumbnail(file);
    setPreview(URL.createObjectURL(file));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!title.trim()) {
      setError("Please enter a course title.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const formData = new FormData();
      formData.append("title", title);
      formData.append("description", description);

      if (thumbnail) {
        formData.append("thumbnail", thumbnail);
      }

      const response = await fetch(`${API}/courses/admin`, {
        method: "POST",
        headers,
        body: formData
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not create course.");
      }

      setMessage("Course created successfully. You can now publish it.");
      setTitle("");
      setDescription("");
      setThumbnail(null);
      setPreview("");

      await fetchCourses();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (courseId, status) => {
    try {
      setError("");
      setMessage("");

      const response = await fetch(
        `${API}/courses/admin/${courseId}/status`,
        {
          method: "PATCH",
          headers: {
            ...headers,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not update course.");
      }

      setMessage(data.message);
      await fetchCourses();
    } catch (err) {
      setError(err.message);
    }
  };

  const imageUrl = (thumbnailPath) => {
    if (!thumbnailPath) return "";

    return thumbnailPath.startsWith("http")
      ? thumbnailPath
      : `http://localhost:5000${thumbnailPath}`;
  };

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <div>
          <h1>Manage Courses</h1>
          <p>Create courses and publish them on the public landing page.</p>
        </div>
      </div>

      {error && (
        <p style={{ color: "#b91c1c", background: "#fee2e2", padding: 12, borderRadius: 8 }}>
          {error}
        </p>
      )}

      {message && (
        <p style={{ color: "#166534", background: "#dcfce7", padding: 12, borderRadius: 8 }}>
          {message}
        </p>
      )}

      <section className="dashboard-section">
        <h2>Create a New Course</h2>

        <form onSubmit={handleSubmit} style={{ maxWidth: 700 }}>
          <div style={{ marginBottom: 16 }}>
            <label>Course Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Introduction to Web Development"
              required
              style={inputStyle}
            />
          </div>

          <div style={{ marginBottom: 16 }}>
            <label>Course Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what students will learn..."
              rows="5"
              style={{ ...inputStyle, resize: "vertical" }}
            />
          </div>

          <div style={{ marginBottom: 16 }}>
            <label>Course Thumbnail</label>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: 15,
                border: "2px dashed #94a3b8",
                borderRadius: 10,
                cursor: "pointer",
                marginTop: 8
              }}
            >
              <Upload size={22} />
              <span>
                {thumbnail ? thumbnail.name : "Choose course image"}
              </span>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleThumbnailChange}
                hidden
              />
            </label>

            {preview && (
              <img
                src={preview}
                alt="Course preview"
                style={{
                  width: 220,
                  height: 130,
                  objectFit: "cover",
                  borderRadius: 10,
                  marginTop: 12
                }}
              />
            )}
          </div>

          <button type="submit" disabled={saving} style={primaryButton}>
            <Send size={18} />
            {saving ? "Creating..." : "Create Course"}
          </button>
        </form>
      </section>

      <section className="dashboard-section">
        <h2>All Courses ({courses.length})</h2>

        {loading ? (
          <p>Loading courses...</p>
        ) : courses.length === 0 ? (
          <p>No courses created yet.</p>
        ) : (
          <div style={courseGrid}>
            {courses.map((course) => (
              <article key={course.id} style={courseCard}>
                {course.thumbnail ? (
                  <img
                    src={imageUrl(course.thumbnail)}
                    alt={course.title}
                    style={courseImage}
                  />
                ) : (
                  <div style={placeholder}>
                    <BookOpen size={42} />
                    <span>No thumbnail</span>
                  </div>
                )}

                <div style={{ padding: 16 }}>
                  <h3>{course.title}</h3>

                  <p style={{ color: "#64748b", lineHeight: 1.5 }}>
                    {course.description || "No description provided."}
                  </p>

                  <p>
                    <strong>Status:</strong>{" "}
                    <span style={{
                      color: course.status === "published" ? "#15803d" : "#b45309"
                    }}>
                      {course.status}
                    </span>
                  </p>

                  {course.teacher_name && (
                    <p>Teacher: {course.teacher_name}</p>
                  )}

                  <button
                    onClick={() =>
                      updateStatus(
                        course.id,
                        course.status === "published" ? "draft" : "published"
                      )
                    }
                    style={{
                      ...primaryButton,
                      background: course.status === "published" ? "#b45309" : "#087a50"
                    }}
                  >
                    {course.status === "published" ? (
                      <>
                        <EyeOff size={18} /> Unpublish
                      </>
                    ) : (
                      <>
                        <Eye size={18} /> Publish
                      </>
                    )}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

const inputStyle = {
  display: "block",
  width: "100%",
  padding: 12,
  marginTop: 8,
  border: "1px solid #cbd5e1",
  borderRadius: 8,
  fontSize: 15,
  boxSizing: "border-box"
};

const primaryButton = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  padding: "11px 18px",
  border: "none",
  borderRadius: 8,
  background: "#087a50",
  color: "white",
  cursor: "pointer",
  fontWeight: 600
};

const courseGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
  gap: 20
};

const courseCard = {
  border: "1px solid #e2e8f0",
  borderRadius: 12,
  overflow: "hidden",
  background: "white"
};

const courseImage = {
  width: "100%",
  height: 170,
  objectFit: "cover"
};

const placeholder = {
  height: 170,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  background: "#f1f5f9",
  color: "#64748b"
};

export default AdminCourses;
