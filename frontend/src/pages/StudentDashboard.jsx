
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

function StudentDashboard() {
  const navigate = useNavigate();

  const [student, setStudent] = useState(null);
  const [courses, setCourses] = useState([]);
  const [enrolledCourses, setEnrolledCourses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [error, setError] = useState("");
  const [courseError, setCourseError] = useState("");
  const [enrollingId, setEnrollingId] = useState(null);
  const [message, setMessage] = useState("");

  const token = localStorage.getItem("schoolToken");

  // LOAD STUDENT PROFILE AND COURSES
  const fetchDashboardData = async () => {
    try {
      setError("");
      setCourseError("");

      const headers = {
        Authorization: `Bearer ${token}`
      };

      const [profileResponse, coursesResponse, enrolledResponse] =
        await Promise.all([
          fetch("http://localhost:5000/api/student-portal/me", { headers }),
          fetch("http://localhost:5000/api/student-portal/courses", { headers }),
          fetch("http://localhost:5000/api/student-portal/my-courses", { headers })
        ]);

      const profileData = await profileResponse.json();
      const coursesData = await coursesResponse.json();
      const enrolledData = await enrolledResponse.json();

      if (!profileResponse.ok || !profileData.success) {
        throw new Error(
          profileData.message || "Could not load student profile."
        );
      }

      setStudent(profileData.student);

      if (coursesResponse.ok && coursesData.success) {
        setCourses(coursesData.courses);
      } else {
        setCourseError(
          coursesData.message || "Could not load published courses."
        );
      }

      if (enrolledResponse.ok && enrolledData.success) {
        setEnrolledCourses(enrolledData.courses);
      } else {
        setCourseError(
          enrolledData.message || "Could not load your enrolled courses."
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setCoursesLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      setError("You are not logged in. Please log in again.");
      setLoading(false);
      setCoursesLoading(false);
      return;
    }

    fetchDashboardData();
  }, []);

  // ENROLL IN A COURSE
  const enrollInCourse = async (courseId) => {
    try {
      setEnrollingId(courseId);
      setMessage("");

      const response = await fetch(
        `http://localhost:5000/api/student-portal/courses/${courseId}/enroll`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Enrollment failed.");
      }

      setMessage(data.message);

      const enrolledResponse = await fetch(
        "http://localhost:5000/api/student-portal/my-courses",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const enrolledData = await enrolledResponse.json();

      if (enrolledResponse.ok && enrolledData.success) {
        setEnrolledCourses(enrolledData.courses);
      }
    } catch (err) {
      setMessage(err.message);
    } finally {
      setEnrollingId(null);
    }
  };

  // LOGOUT
  const logout = () => {
    localStorage.removeItem("schoolToken");
    localStorage.removeItem("schoolUser");
    window.location.href = "/login";
  };

  // CHECK ENROLLMENT
  const isEnrolled = (courseId) => {
    return enrolledCourses.some(
      (course) => Number(course.id) === Number(courseId)
    );
  };

  if (loading) {
    return <p style={styles.loading}>Loading student dashboard...</p>;
  }

  if (error) {
    return <p style={styles.error}>{error}</p>;
  }

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1>MASFA SCHOOL</h1>

        <div style={styles.headerButtons}>
          <button
            onClick={() => navigate("/student/messages")}
            style={styles.logout}
          >
            Private Messages
          </button>
          <button
            onClick={() => navigate("/student/community")}
            style={styles.logout}
          >
            Community
          </button>

          <button
            onClick={() => navigate("/student/settings")}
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
        <h2>Welcome, {student.first_name}!</h2>
        <p>Welcome to your student learning portal.</p>

        {message && <div style={styles.message}>{message}</div>}

        {/* DASHBOARD CARDS */}
        <div style={styles.grid}>
          <div style={styles.card}>
            <h3>My Profile</h3>
            <p>
              Name: {student.first_name} {student.last_name}
            </p>
            <p>Email: {student.email}</p>
            <p>
              Admission Number: {student.admission_number || "Not assigned"}
            </p>
            <p>Class: {student.class_name || "Not assigned"}</p>
            <p>Gender: {student.gender || "Not provided"}</p>
          </div>

          <div style={styles.card}>
            <h3>My Courses</h3>
            <h2 style={styles.number}>{enrolledCourses.length}</h2>
            <p>Courses you have enrolled in.</p>
          </div>

          <div style={styles.card}>
            <h3>Learning Materials</h3>
            <p>Access notes, PDFs and learning videos through your courses.</p>
          </div>

          <div style={styles.card}>
            <h3>Online Classes</h3>
            <p>Join your scheduled online lessons.</p>
          </div>

          {/* SCHOOL COMMUNITY */}
          <div style={styles.card}>
            <h3>School Community</h3>
            <p>
              Chat with teachers, students and administrators.
              Share messages, images, videos and audio.
            </p>

            <button
              onClick={() => navigate("/student/community")}
              style={styles.openButton}
            >
              Open Community Chat
            </button>
          </div>

          <div style={styles.card}>
            <h3>Private Messages</h3>
            <p>
              Send private messages to your teachers and other students.
            </p>
            <button
              onClick={() => navigate("/student/messages")}
              style={styles.openButton}
            >
              Open Private Messages
            </button>
          </div>
          <div style={styles.card}>
            <h3>Admissions Office</h3>
            <p>Communicate with the school admissions office.</p>
          </div>
        </div>

        {/* MY ENROLLED COURSES */}
        <section style={styles.section}>
          <h2>My Enrolled Courses</h2>
          <p>Open a course to access its lessons and learning materials.</p>

          {enrolledCourses.length === 0 ? (
            <p>You have not enrolled in any courses yet.</p>
          ) : (
            <div style={styles.courseGrid}>
              {enrolledCourses.map((course) => (
                <div key={course.enrollment_id} style={styles.courseCard}>
                  <h3>{course.title}</h3>

                  <p>
                    {course.description || "No course description available."}
                  </p>

                  <p>
                    <strong>Subject:</strong>{" "}
                    {course.subject_name || "Not specified"}
                  </p>

                  <p>
                    <strong>Class:</strong>{" "}
                    {course.class_name || "Not specified"}
                  </p>

                  <p>
                    <strong>Status:</strong> {course.enrollment_status}
                  </p>

                  <button
                    onClick={() => navigate(`/student/course/${course.id}`)}
                    style={styles.openButton}
                  >
                    Open Course
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* PUBLISHED COURSE CATALOGUE */}
        <section style={styles.section}>
          <h2>Explore Available Courses</h2>
          <p>Choose a course and enroll to begin learning.</p>

          {courseError && (
            <p style={styles.error}>{courseError}</p>
          )}

          {coursesLoading ? (
            <p>Loading courses...</p>
          ) : courses.length === 0 ? (
            <p>No published courses are currently available.</p>
          ) : (
            <div style={styles.courseGrid}>
              {courses.map((course) => {
                const enrolled = isEnrolled(course.id);

                return (
                  <div key={course.id} style={styles.courseCard}>
                    {course.thumbnail && (
                      <img
                        src={`http://localhost:5000${course.thumbnail}`}
                        alt={course.title}
                        style={styles.thumbnail}
                      />
                    )}

                    <h3>{course.title}</h3>

                    <p>
                      {course.description ||
                        "No course description available."}
                    </p>

                    <p>
                      <strong>Subject:</strong>{" "}
                      {course.subject_name || "Not specified"}
                    </p>

                    <p>
                      <strong>Class:</strong>{" "}
                      {course.class_name || "Not specified"}
                    </p>

                    <button
                      onClick={() => enrollInCourse(course.id)}
                      disabled={enrolled || enrollingId === course.id}
                      style={{
                        ...styles.enrollButton,
                        ...(enrolled ? styles.disabledButton : {})
                      }}
                    >
                      {enrolled
                        ? "Already Enrolled"
                        : enrollingId === course.id
                        ? "Enrolling..."
                        : "Enroll Now"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    background: "#f1f5f9",
    fontFamily: "Arial, sans-serif"
  },

  header: {
    background: "#123c32",
    color: "white",
    padding: "20px 30px",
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

  logout: {
    padding: "10px 20px",
    background: "#ffffff",
    color: "#123c32",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer"
  },

  main: {
    padding: "30px"
  },

  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
    gap: "20px",
    marginTop: "25px"
  },

  card: {
    background: "white",
    padding: "22px",
    borderRadius: "12px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.05)"
  },

  section: {
    marginTop: "45px"
  },

  courseGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
    gap: "20px",
    marginTop: "20px"
  },

  courseCard: {
    background: "white",
    padding: "22px",
    borderRadius: "12px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.05)"
  },

  thumbnail: {
    width: "100%",
    height: "160px",
    objectFit: "cover",
    borderRadius: "8px"
  },

  enrollButton: {
    width: "100%",
    padding: "12px",
    background: "#087a50",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    marginTop: "12px"
  },

  openButton: {
    width: "100%",
    padding: "12px",
    background: "#123c32",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    marginTop: "12px"
  },

  disabledButton: {
    background: "#94a3b8",
    cursor: "not-allowed"
  },

  number: {
    color: "#087a50",
    fontSize: "30px"
  },

  message: {
    background: "#dcfce7",
    color: "#166534",
    padding: "12px",
    borderRadius: "6px",
    marginTop: "15px"
  },

  loading: {
    padding: "30px"
  },

  error: {
    color: "#dc2626",
    padding: "15px"
  }
};

export default StudentDashboard;

