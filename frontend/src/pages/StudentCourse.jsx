
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";

function StudentCourse() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem("schoolToken");

  const [lessons, setLessons] = useState([]);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [materials, setMaterials] = useState([]);

  const [progress, setProgress] = useState({
    totalLessons: 0,
    completedLessons: 0,
    remainingLessons: 0,
    percentage: 0
  });

  const [loading, setLoading] = useState(true);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [progressSaving, setProgressSaving] = useState(false);
  const [certificateLoading, setCertificateLoading] = useState(false);

  const [error, setError] = useState("");
  const [materialsError, setMaterialsError] = useState("");
  const [progressError, setProgressError] = useState("");
  const [certificateError, setCertificateError] = useState("");

  const [certificate, setCertificate] = useState(null);

  // CLEAN LESSON TITLE
  const cleanTitle = (title = "") =>
    title.replace(/^description:\s*/i, "").trim();

  // LOAD COURSE LESSONS AND PROGRESS
  useEffect(() => {
    const fetchLessons = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `http://localhost:5000/api/student-portal/courses/${courseId}/lessons`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Could not load course lessons.");
        }

        setLessons(data.lessons);
        setProgress(data.progress);

        if (data.lessons.length > 0) {
          setSelectedLesson(data.lessons[0]);
        } else {
          setSelectedLesson(null);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchLessons();
    } else {
      setError("You are not logged in. Please log in again.");
      setLoading(false);
    }
  }, [courseId, token]);

  // LOAD MATERIALS WHEN A LESSON IS SELECTED
  useEffect(() => {
    if (!selectedLesson || !token) {
      setMaterials([]);
      return;
    }

    const fetchMaterials = async () => {
      try {
        setMaterialsLoading(true);
        setMaterialsError("");
        setMaterials([]);

        const response = await fetch(
          `http://localhost:5000/api/student-portal/lessons/${selectedLesson.id}/materials`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Could not load learning materials."
          );
        }

        setMaterials(data.materials);
      } catch (err) {
        setMaterialsError(err.message);
      } finally {
        setMaterialsLoading(false);
      }
    };

    fetchMaterials();
  }, [selectedLesson, token]);

  // MARK LESSON AS COMPLETED OR INCOMPLETE
  const toggleLessonCompletion = async () => {
    if (!selectedLesson || progressSaving) return;

    try {
      setProgressSaving(true);
      setProgressError("");
      setCertificate(null);
      setCertificateError("");

      const isCompleted = Number(selectedLesson.is_completed) === 1;

      const response = await fetch(
        `http://localhost:5000/api/student-portal/lessons/${selectedLesson.id}/complete`,
        {
          method: isCompleted ? "DELETE" : "POST",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not update lesson progress.");
      }

      // RELOAD LESSONS AND PROGRESS FROM MYSQL
      const lessonsResponse = await fetch(
        `http://localhost:5000/api/student-portal/courses/${courseId}/lessons`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const lessonsData = await lessonsResponse.json();

      if (!lessonsResponse.ok || !lessonsData.success) {
        throw new Error(
          lessonsData.message || "Could not refresh course progress."
        );
      }

      setLessons(lessonsData.lessons);
      setProgress(lessonsData.progress);

      const updatedSelectedLesson = lessonsData.lessons.find(
        lesson => lesson.id === selectedLesson.id
      );

      if (updatedSelectedLesson) {
        setSelectedLesson(updatedSelectedLesson);
      }
    } catch (err) {
      setProgressError(err.message);
    } finally {
      setProgressSaving(false);
    }
  };

  // GENERATE COURSE CERTIFICATE
  const generateCertificate = async () => {
    if (certificateLoading) return;

    if (
      progress.totalLessons === 0 ||
      progress.completedLessons !== progress.totalLessons
    ) {
      setCertificateError("Complete all lessons before generating your certificate.");
      return;
    }

    try {
      setCertificateLoading(true);
      setCertificateError("");
      setCertificate(null);

      const response = await fetch(
        `http://localhost:5000/api/student-portal/courses/${courseId}/certificate`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Certificate generation failed."
        );
      }

      // Support the certificate object returned by the API
      setCertificate(data.certificate || data);
    } catch (err) {
      setCertificateError(err.message);
    } finally {
      setCertificateLoading(false);
    }
  };

  // FILE URL
  const getFileUrl = (fileUrl) => {
    return `http://localhost:5000${fileUrl}`;
  };

  // DOWNLOAD VIDEO OR DOCUMENT
  const downloadMaterial = async (material) => {
    try {
      const response = await fetch(getFileUrl(material.file_url));

      if (!response.ok) {
        throw new Error("Could not download this file.");
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = material.title || "learning-material";

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      alert(err.message || "Download failed. Please try again.");
    }
  };

  if (loading) {
    return <p style={styles.loading}>Loading course lessons...</p>;
  }

  if (error) {
    return (
      <div style={styles.page}>
        <p style={styles.error}>{error}</p>

        <button
          onClick={() => navigate("/student")}
          style={styles.backButton}
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <h1>MASFA SCHOOL</h1>
          <p>Student Learning Portal</p>
        </div>

        <button
          onClick={() => navigate("/student")}
          style={styles.backButton}
        >
          Back to Dashboard
        </button>
      </header>

      <main style={styles.main}>
        <h2>Course Learning</h2>
        <p>Course ID: {courseId}</p>

        {lessons.length === 0 ? (
          <div style={styles.empty}>
            <h3>No lessons available</h3>
            <p>Your teacher has not added lessons to this course yet.</p>
          </div>
        ) : (
          <>
            {/* COURSE PROGRESS */}
            <section style={styles.progressCard}>
              <div style={styles.progressHeader}>
                <div>
                  <h3 style={styles.progressTitle}>
                    Your Learning Progress
                  </h3>

                  <p style={styles.progressDescription}>
                    Keep learning and complete all your lessons.
                  </p>
                </div>

                <strong style={styles.percentage}>
                  {progress.percentage}%
                </strong>
              </div>

              <div style={styles.progressTrack}>
                <div
                  style={{
                    ...styles.progressFill,
                    width: `${progress.percentage}%`
                  }}
                />
              </div>

              <div style={styles.progressStats}>
                <div>
                  <strong>{progress.totalLessons}</strong>
                  <span>Total Lessons</span>
                </div>

                <div>
                  <strong>{progress.completedLessons}</strong>
                  <span>Completed</span>
                </div>

                <div>
                  <strong>{progress.remainingLessons}</strong>
                  <span>Remaining</span>
                </div>
              </div>

              {progress.percentage === 100 && (
                <p style={styles.finishedMessage}>
                  Congratulations! You have completed this course.
                </p>
              )}

              {/* CERTIFICATE GENERATION */}
              <div style={styles.certificateSection}>
                <h3 style={styles.certificateTitle}>
                  Course Certificate
                </h3>

                <p style={styles.progressDescription}>
                  Complete all lessons to receive your course certificate.
                </p>

                <button
                  onClick={generateCertificate}
                  disabled={
                    certificateLoading ||
                    progress.totalLessons === 0 ||
                    progress.completedLessons !== progress.totalLessons
                  }
                  style={{
                    ...styles.certificateButton,
                    ...(progress.totalLessons === 0 ||
                    progress.completedLessons !== progress.totalLessons
                      ? styles.disabledButton
                      : {})
                  }}
                >
                  {certificateLoading
                    ? "Generating Certificate..."
                    : "Generate Certificate"}
                </button>

                {progress.totalLessons > 0 &&
                  progress.completedLessons !== progress.totalLessons && (
                    <p style={styles.certificateHint}>
                      Complete all lessons to unlock your certificate.
                    </p>
                  )}

                {certificateError && (
                  <p style={styles.error}>{certificateError}</p>
                )}

                {certificate && (
                  <div style={styles.certificateCard}>
                    <h2 style={styles.certificateHeading}>
                      Certificate of Completion
                    </h2>

                    <p>This certificate is awarded to</p>

                    <h2 style={styles.certificateStudent}>
                      {certificate.student_name || "Student"}
                    </h2>

                    <p>For successfully completing the course</p>

                    <h3 style={styles.certificateCourse}>
                      {certificate.course_title || "Course"}
                    </h3>

                    <p style={styles.certificateNumber}>
                      Certificate Number:{" "}
                      {certificate.certificate_number || "Not available"}
                    </p>

                    <p style={styles.certificateDate}>
                      Issued:{" "}
                      {certificate.issued_at
                        ? new Date(certificate.issued_at).toLocaleDateString()
                        : "Date not available"}
                    </p>

                    <button
                      onClick={() => window.print()}
                      style={styles.printButton}
                    >
                      Print Certificate
                    </button>
                  </div>
                )}
              </div>
            </section>

            <div style={styles.layout}>
              {/* LESSON LIST */}
              <section style={styles.lessonPanel}>
                <h3>Course Lessons</h3>

                {lessons.map((lesson) => {
                  const completed = Number(lesson.is_completed) === 1;

                  return (
                    <button
                      key={lesson.id}
                      onClick={() => setSelectedLesson(lesson)}
                      style={{
                        ...styles.lessonButton,
                        ...(selectedLesson?.id === lesson.id
                          ? styles.activeLesson
                          : {})
                      }}
                    >
                      <span style={styles.lessonStatus}>
                        Lesson {lesson.lesson_order}

                        {completed && (
                          <span style={styles.completedBadge}>
                            ✓ Completed
                          </span>
                        )}
                      </span>

                      <strong>{cleanTitle(lesson.title)}</strong>
                    </button>
                  );
                })}
              </section>

              {/* SELECTED LESSON */}
              <section style={styles.contentPanel}>
                {selectedLesson && (
                  <>
                    <h2>{cleanTitle(selectedLesson.title)}</h2>

                    {selectedLesson.description &&
                      cleanTitle(selectedLesson.description).toLowerCase() !==
                        cleanTitle(selectedLesson.title).toLowerCase() && (
                        <p style={styles.description}>
                          {selectedLesson.description}
                        </p>
                      )}

                    {/* LESSON COMPLETION BUTTON */}
                    <div style={styles.completionSection}>
                      <div>
                        <strong>Lesson Status</strong>

                        <p style={styles.completionDescription}>
                          {Number(selectedLesson.is_completed) === 1
                            ? "You have completed this lesson."
                            : "Mark this lesson as completed when you finish it."}
                        </p>
                      </div>

                      <button
                        onClick={toggleLessonCompletion}
                        disabled={progressSaving}
                        style={{
                          ...styles.completionButton,
                          ...(Number(selectedLesson.is_completed) === 1
                            ? styles.incompleteButton
                            : {})
                        }}
                      >
                        {progressSaving
                          ? "Saving..."
                          : Number(selectedLesson.is_completed) === 1
                            ? "✓ Mark as Incomplete"
                            : "✓ Mark as Completed"}
                      </button>
                    </div>

                    {progressError && (
                      <p style={styles.error}>{progressError}</p>
                    )}

                    <div style={styles.divider}></div>

                    <h3>Learning Materials</h3>

                    {materialsLoading ? (
                      <p>Loading learning materials...</p>
                    ) : materialsError ? (
                      <p style={styles.error}>{materialsError}</p>
                    ) : materials.length === 0 ? (
                      <p>
                        No materials have been uploaded for this lesson yet.
                      </p>
                    ) : (
                      <div style={styles.materialList}>
                        {materials.map((material) => (
                          <div key={material.id} style={styles.materialCard}>
                            <h4>{material.title}</h4>

                            <p>
                              Type: {material.material_type.toUpperCase()}
                            </p>

                            {material.material_type === "video" ? (
                              <>
                                <video
                                  controls
                                  style={styles.video}
                                  src={getFileUrl(material.file_url)}
                                >
                                  Your browser does not support video playback.
                                </video>

                                <button
                                  onClick={() => downloadMaterial(material)}
                                  style={styles.downloadButton}
                                >
                                  Download Video
                                </button>
                              </>
                            ) : material.material_type === "pdf" ? (
                              <>
                                <iframe
                                  title={material.title}
                                  src={getFileUrl(material.file_url)}
                                  style={styles.pdf}
                                />

                                <a
                                  href={getFileUrl(material.file_url)}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={styles.materialLink}
                                >
                                  Open PDF
                                </a>

                                <button
                                  onClick={() => downloadMaterial(material)}
                                  style={styles.downloadButton}
                                >
                                  Download PDF
                                </button>
                              </>
                            ) : (
                              <>
                                <a
                                  href={getFileUrl(material.file_url)}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={styles.materialLink}
                                >
                                  Open Document
                                </a>

                                <button
                                  onClick={() => downloadMaterial(material)}
                                  style={styles.downloadButton}
                                >
                                  Download Document
                                </button>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </section>
            </div>
          </>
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
    padding: "20px 30px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px"
  },

  backButton: {
    padding: "11px 18px",
    background: "white",
    color: "#123c32",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer"
  },

  main: {
    padding: "30px",
    maxWidth: "1400px",
    margin: "auto"
  },

  progressCard: {
    background: "white",
    padding: "22px",
    borderRadius: "12px",
    marginTop: "25px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.05)"
  },

  progressHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px"
  },

  progressTitle: {
    margin: "0 0 8px",
    color: "#123c32"
  },

  progressDescription: {
    margin: 0,
    color: "#64748b"
  },

  percentage: {
    fontSize: "28px",
    color: "#087a50"
  },

  progressTrack: {
    height: "12px",
    background: "#e2e8f0",
    borderRadius: "20px",
    overflow: "hidden",
    marginTop: "22px"
  },

  progressFill: {
    height: "100%",
    background: "#087a50",
    borderRadius: "20px",
    transition: "width 0.3s ease"
  },

  progressStats: {
    display: "flex",
    justifyContent: "space-around",
    flexWrap: "wrap",
    gap: "20px",
    marginTop: "22px",
    textAlign: "center"
  },

  finishedMessage: {
    color: "#087a50",
    fontWeight: "bold",
    marginTop: "20px",
    marginBottom: 0
  },

  certificateSection: {
    marginTop: "25px",
    paddingTop: "20px",
    borderTop: "1px solid #e2e8f0"
  },

  certificateTitle: {
    color: "#123c32",
    marginBottom: "8px"
  },

  certificateButton: {
    marginTop: "15px",
    padding: "13px 20px",
    background: "#087a50",
    color: "white",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: "bold"
  },

  disabledButton: {
    background: "#94a3b8",
    cursor: "not-allowed"
  },

  certificateHint: {
    color: "#64748b",
    fontSize: "13px",
    marginTop: "10px"
  },

  certificateCard: {
    background: "#fff",
    border: "3px double #087a50",
    borderRadius: "10px",
    padding: "30px",
    marginTop: "25px",
    textAlign: "center"
  },

  certificateHeading: {
    color: "#123c32",
    marginBottom: "25px"
  },

  certificateStudent: {
    color: "#087a50",
    fontSize: "28px",
    margin: "15px 0"
  },

  certificateCourse: {
    color: "#123c32",
    fontSize: "21px",
    margin: "15px 0"
  },

  certificateNumber: {
    color: "#475569",
    fontSize: "13px",
    marginTop: "25px"
  },

  certificateDate: {
    color: "#475569",
    fontSize: "13px"
  },

  printButton: {
    marginTop: "15px",
    padding: "11px 20px",
    background: "#123c32",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer"
  },

  layout: {
    display: "grid",
    gridTemplateColumns: "minmax(220px, 300px) minmax(0, 1fr)",
    gap: "25px",
    marginTop: "25px"
  },

  lessonPanel: {
    background: "white",
    padding: "20px",
    borderRadius: "12px",
    height: "fit-content",
    boxShadow: "0 2px 10px rgba(0,0,0,0.05)"
  },

  lessonButton: {
    display: "flex",
    flexDirection: "column",
    gap: "7px",
    width: "100%",
    padding: "14px",
    marginTop: "10px",
    textAlign: "left",
    background: "#f1f5f9",
    border: "1px solid #e2e8f0",
    borderRadius: "7px",
    cursor: "pointer"
  },

  lessonStatus: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "8px",
    fontSize: "12px"
  },

  completedBadge: {
    color: "#087a50",
    fontWeight: "bold"
  },

  activeLesson: {
    background: "#dcfce7",
    border: "1px solid #087a50",
    color: "#123c32"
  },

  contentPanel: {
    background: "white",
    padding: "25px",
    borderRadius: "12px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
    minWidth: 0
  },

  description: {
    lineHeight: "1.7",
    color: "#475569",
    whiteSpace: "pre-wrap"
  },

  completionSection: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px",
    padding: "18px",
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "9px",
    marginTop: "20px"
  },

  completionDescription: {
    margin: "6px 0 0",
    color: "#64748b",
    fontSize: "14px"
  },

  completionButton: {
    padding: "12px 18px",
    background: "#087a50",
    color: "white",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: "bold"
  },

  incompleteButton: {
    background: "#64748b"
  },

  divider: {
    borderTop: "1px solid #e2e8f0",
    margin: "25px 0"
  },

  materialList: {
    display: "grid",
    gap: "20px",
    marginTop: "20px"
  },

  materialCard: {
    padding: "18px",
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: "9px",
    minWidth: 0
  },

  video: {
    width: "100%",
    maxHeight: "450px",
    marginTop: "12px",
    background: "#000",
    borderRadius: "8px"
  },

  pdf: {
    width: "100%",
    height: "500px",
    border: "1px solid #e2e8f0",
    borderRadius: "8px",
    marginTop: "12px"
  },

  materialLink: {
    display: "inline-block",
    marginTop: "12px",
    marginRight: "10px",
    padding: "10px 15px",
    background: "#087a50",
    color: "white",
    borderRadius: "6px",
    textDecoration: "none"
  },

  downloadButton: {
    display: "inline-block",
    marginTop: "12px",
    marginRight: "10px",
    padding: "10px 15px",
    background: "#123c32",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer"
  },

  empty: {
    background: "white",
    padding: "30px",
    borderRadius: "12px",
    marginTop: "25px"
  },

  loading: {
    padding: "30px"
  },

  error: {
    color: "#dc2626",
    padding: "15px"
  }
};

export default StudentCourse;
