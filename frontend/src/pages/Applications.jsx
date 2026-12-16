import { useEffect, useState } from "react";
import { CheckCircle, XCircle, RefreshCw } from "lucide-react";

function Applications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState(null);

  const API_URL = "http://localhost:5000/api/admin/approvals";

  const loadApplications = async () => {
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("schoolToken");

      const response = await fetch(`${API_URL}/pending`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load applications.");
      }

      setApplications(data.applications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  const handleDecision = async (userId, decision) => {
    const action = decision === "approve" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this application?`
    );

    if (!confirmed) return;

    setProcessingId(userId);
    setMessage("");
    setError("");

    try {
      const token = localStorage.getItem("schoolToken");

      const response = await fetch(`${API_URL}/${userId}/${action}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "The action could not be completed.");
      }

      setMessage(data.message);
      await loadApplications();
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="applications-page">
      <div className="applications-header">
        <div>
          <h1>Applications</h1>
          <p>Review and manage student and teacher registrations.</p>
        </div>

        <button
          className="application-refresh"
          onClick={loadApplications}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="application-summary">
        <div>
          <span>Pending Applications</span>
          <strong>{applications.length}</strong>
        </div>
        <div>
          <span>Students</span>
          <strong>
            {applications.filter((app) => app.role === "student").length}
          </strong>
        </div>
        <div>
          <span>Teachers</span>
          <strong>
            {applications.filter((app) => app.role === "teacher").length}
          </strong>
        </div>
      </div>

      {message && (
        <div className="application-message success-message">
          {message}
        </div>
      )}

      {error && (
        <div className="application-message error-message">
          {error}
        </div>
      )}

      <div className="applications-list">
        {loading ? (
          <p className="application-empty">Loading applications...</p>
        ) : applications.length === 0 ? (
          <p className="application-empty">
            There are no pending applications.
          </p>
        ) : (
          applications.map((app) => (
            <div className="application-card" key={app.userId}>
              <div className="application-card-top">
                <div>
                  <h3>{app.fullName}</h3>
                  <p>{app.email}</p>
                </div>

                <span className={`application-role ${app.role}`}>
                  {app.role}
                </span>
              </div>

              {app.role === "student" && (
                <div className="application-details">
                  <p><strong>Gender:</strong> {app.studentGender || "Not provided"}</p>
                  <p><strong>Date of birth:</strong> {app.dateOfBirth ? String(app.dateOfBirth).slice(0, 10) : "Not provided"}</p>
                  <p><strong>Address:</strong> {app.studentAddress || "Not provided"}</p>
                </div>
              )}

              {app.role === "teacher" && (
                <div className="application-details">
                  <p><strong>Phone:</strong> {app.teacherPhone || "Not provided"}</p>
                  <p><strong>Gender:</strong> {app.teacherGender || "Not provided"}</p>
                  <p><strong>Qualification:</strong> {app.qualification || "Not provided"}</p>
                </div>
              )}

              <p className="application-date">
                Applied: {app.applicationDate
                  ? new Date(app.applicationDate).toLocaleDateString()
                  : "Date unavailable"}
              </p>

              <div className="application-actions">
                <button
                  className="approve-button"
                  disabled={processingId === app.userId}
                  onClick={() => handleDecision(app.userId, "approve")}
                >
                  <CheckCircle size={17} />
                  Approve
                </button>

                <button
                  className="reject-button"
                  disabled={processingId === app.userId}
                  onClick={() => handleDecision(app.userId, "reject")}
                >
                  <XCircle size={17} />
                  Reject
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Applications;