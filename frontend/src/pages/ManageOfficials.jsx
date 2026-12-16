
import { useEffect, useState } from "react";
import { apiRequest } from "../context/SchoolContext";

function ManageOfficials() {
  const [officials, setOfficials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadOfficials = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest("/admin/officials");
      setOfficials(data.officials || []);
    } catch (err) {
      setError(err.message || "Could not load officials.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOfficials();
  }, []);

  const createOfficial = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    try {
      setSaving(true);

      const data = await apiRequest("/admin/officials", {
        method: "POST",
        body: JSON.stringify({
          fullName,
          email,
          password
        })
      });

      setMessage(data.message || "Official created successfully.");

      setFullName("");
      setEmail("");
      setPassword("");

      await loadOfficials();
    } catch (err) {
      setError(err.message || "Could not create official.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (official) => {
    const action = Number(official.is_active) === 1
      ? "deactivate"
      : "activate";

    if (!window.confirm(`Are you sure you want to ${action} ${official.full_name}?`)) {
      return;
    }

    setError("");
    setMessage("");

    try {
      const data = await apiRequest(
        `/admin/officials/${official.id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({
            isActive: Number(official.is_active) !== 1
          })
        }
      );

      setMessage(data.message || "Official status updated.");
      await loadOfficials();
    } catch (err) {
      setError(err.message || "Could not update official status.");
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.heading}>
        <div>
          <h1>Manage Officials</h1>
          <p>Create and manage administrator accounts.</p>
        </div>
      </div>

      {error && <div style={styles.error}>{error}</div>}
      {message && <div style={styles.success}>{message}</div>}

      <section style={styles.card}>
        <h2>Create New Official</h2>

        <form onSubmit={createOfficial} style={styles.form}>
          <div>
            <label style={styles.label}>Full Name</label>
            <input
              style={styles.input}
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter official's full name"
              required
            />
          </div>

          <div>
            <label style={styles.label}>Email Address</label>
            <input
              style={styles.input}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email address"
              required
            />
          </div>

          <div>
            <label style={styles.label}>Temporary Password</label>
            <input
              style={styles.input}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              minLength={8}
              required
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            style={styles.primaryButton}
          >
            {saving ? "Creating..." : "Create Official"}
          </button>
        </form>
      </section>

      <section style={styles.card}>
        <h2>Administrator Accounts</h2>

        {loading ? (
          <p>Loading officials...</p>
        ) : officials.length === 0 ? (
          <p>No officials found.</p>
        ) : (
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Name</th>
                  <th style={styles.th}>Email</th>
                  <th style={styles.th}>Status</th>
                  <th style={styles.th}>Account Type</th>
                  <th style={styles.th}>Action</th>
                </tr>
              </thead>

              <tbody>
                {officials.map((official) => {
                  const active = Number(official.is_active) === 1;
                  const mainAdmin = Number(official.is_main_admin) === 1;

                  return (
                    <tr key={official.id}>
                      <td style={styles.td}>{official.full_name}</td>
                      <td style={styles.td}>{official.email}</td>

                      <td style={styles.td}>
                        <span style={{
                          ...styles.status,
                          background: active ? "#dcfce7" : "#fee2e2",
                          color: active ? "#166534" : "#991b1b"
                        }}>
                          {active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td style={styles.td}>
                        {mainAdmin ? "Main Administrator" : "Official"}
                      </td>

                      <td style={styles.td}>
                        {mainAdmin ? (
                          <span style={styles.protected}>Protected</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleStatus(official)}
                            style={{
                              ...styles.actionButton,
                              background: active ? "#dc2626" : "#087a50"
                            }}
                          >
                            {active ? "Deactivate" : "Activate"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

const styles = {
  page: {
    padding: "24px",
    maxWidth: "1200px",
    margin: "0 auto",
    fontFamily: "Arial, sans-serif"
  },
  heading: {
    marginBottom: "24px"
  },
  card: {
    background: "#ffffff",
    padding: "24px",
    borderRadius: "12px",
    marginBottom: "24px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.06)"
  },
  form: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "16px",
    alignItems: "end"
  },
  label: {
    display: "block",
    marginBottom: "8px",
    fontWeight: "600",
    color: "#334155"
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "14px"
  },
  primaryButton: {
    padding: "13px 18px",
    background: "#087a50",
    color: "white",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: "600"
  },
  tableWrapper: {
    width: "100%",
    overflowX: "auto"
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: "750px"
  },
  th: {
    textAlign: "left",
    padding: "13px",
    background: "#f1f5f9",
    color: "#334155"
  },
  td: {
    padding: "13px",
    borderBottom: "1px solid #e2e8f0"
  },
  status: {
    padding: "6px 10px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "600"
  },
  protected: {
    color: "#64748b",
    fontSize: "13px"
  },
  actionButton: {
    padding: "8px 12px",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer"
  },
  error: {
    background: "#fee2e2",
    color: "#991b1b",
    padding: "12px",
    borderRadius: "7px",
    marginBottom: "16px"
  },
  success: {
    background: "#dcfce7",
    color: "#166534",
    padding: "12px",
    borderRadius: "7px",
    marginBottom: "16px"
  }
};

export default ManageOfficials;
