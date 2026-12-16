
import { useState } from "react";
import { useNavigate } from "react-router";
import { apiRequest } from "../context/SchoolContext";

function AccountSettings() {
  const navigate = useNavigate();

  const user = JSON.parse(
    localStorage.getItem("schoolUser") || "null"
  );

  // Email form
  const [emailPassword, setEmailPassword] = useState("");
  const [newEmail, setNewEmail] = useState(user?.email || "");
  const [emailLoading, setEmailLoading] = useState(false);

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);

  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const goBack = () => {
    if (user?.role === "admin") {
      navigate("/admin");
    } else if (user?.role === "teacher") {
      navigate("/teacher");
    } else {
      navigate("/student");
    }
  };

  const changeEmail = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!emailPassword) {
      setError("Enter your current password.");
      return;
    }

    try {
      setEmailLoading(true);

      const data = await apiRequest("/auth/change-email", {
        method: "PATCH",
        body: JSON.stringify({
          currentPassword: emailPassword,
          newEmail
        })
      });

      const updatedUser = {
        ...user,
        email: data.email || newEmail.trim().toLowerCase()
      };

      localStorage.setItem(
        "schoolUser",
        JSON.stringify(updatedUser)
      );

      setMessage(data.message || "Email address changed successfully.");
      setEmailPassword("");
      setNewEmail(updatedUser.email);
    } catch (err) {
      setError(err.message || "Could not change your email address.");
    } finally {
      setEmailLoading(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (newPassword.length < 8) {
      setError("Your new password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("The new passwords do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("Your new password must be different from your current password.");
      return;
    }

    try {
      setPasswordLoading(true);

      const data = await apiRequest("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({
          currentPassword,
          newPassword
        })
      });

      setMessage(data.message || "Password changed successfully.");

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.message || "Could not change your password.");
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <h1>MASFA SCHOOL</h1>

        <button onClick={goBack} style={styles.backButton}>
          Back to Dashboard
        </button>
      </header>

      <main style={styles.main}>
        <section style={styles.card}>
          <h2>Account Settings</h2>

          <p style={styles.description}>
            Manage your personal account details and security.
          </p>

          <div style={styles.accountInfo}>
            <strong>Account role:</strong>{" "}
            {user?.role || "User"}
            <br />
            <strong>Current email:</strong>{" "}
            {user?.email || "Not available"}
          </div>

          {error && (
            <div style={styles.error}>
              {error}
            </div>
          )}

          {message && (
            <div style={styles.success}>
              {message}
            </div>
          )}

          {/* CHANGE EMAIL */}
          <div style={styles.section}>
            <h3>Change Email Address</h3>

            <p style={styles.description}>
              You must enter your current password to change your email.
            </p>

            <form onSubmit={changeEmail}>
              <label style={styles.label}>
                New Email Address
              </label>

              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                required
                style={styles.input}
                autoComplete="email"
              />

              <label style={styles.label}>
                Current Password
              </label>

              <input
                type={showPasswords ? "text" : "password"}
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
                required
                style={styles.input}
                autoComplete="current-password"
              />

              <button
                type="submit"
                disabled={emailLoading}
                style={styles.submitButton}
              >
                {emailLoading ? "Updating Email..." : "Change Email"}
              </button>
            </form>
          </div>

          <div style={styles.divider} />

          {/* CHANGE PASSWORD */}
          <div style={styles.section}>
            <h3>Change Password</h3>

            <p style={styles.description}>
              Choose a strong password that contains at least 8 characters.
            </p>

            <form onSubmit={changePassword}>
              <label style={styles.label}>
                Current Password
              </label>

              <input
                type={showPasswords ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                style={styles.input}
                autoComplete="current-password"
              />

              <label style={styles.label}>
                New Password
              </label>

              <input
                type={showPasswords ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
                style={styles.input}
                autoComplete="new-password"
              />

              <label style={styles.label}>
                Confirm New Password
              </label>

              <input
                type={showPasswords ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                style={styles.input}
                autoComplete="new-password"
              />

              <label style={styles.showPassword}>
                <input
                  type="checkbox"
                  checked={showPasswords}
                  onChange={(e) => setShowPasswords(e.target.checked)}
                />
                Show passwords
              </label>

              <button
                type="submit"
                disabled={passwordLoading}
                style={styles.submitButton}
              >
                {passwordLoading
                  ? "Changing Password..."
                  : "Change Password"}
              </button>
            </form>
          </div>
        </section>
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
    gap: "12px"
  },
  backButton: {
    padding: "10px 16px",
    border: "none",
    borderRadius: "6px",
    background: "white",
    color: "#123c32",
    cursor: "pointer"
  },
  main: {
    maxWidth: "650px",
    margin: "40px auto",
    padding: "0 18px"
  },
  card: {
    background: "white",
    padding: "28px",
    borderRadius: "12px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.05)"
  },
  description: {
    color: "#64748b",
    marginBottom: "22px",
    lineHeight: "1.5"
  },
  accountInfo: {
    padding: "12px",
    background: "#f1f5f9",
    borderRadius: "6px",
    marginBottom: "22px",
    lineHeight: "1.8",
    overflowWrap: "anywhere"
  },
  section: {
    marginTop: "20px"
  },
  divider: {
    borderTop: "1px solid #e2e8f0",
    margin: "30px 0"
  },
  label: {
    display: "block",
    fontWeight: "600",
    margin: "16px 0 7px",
    color: "#334155"
  },
  input: {
    width: "100%",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    boxSizing: "border-box",
    fontSize: "15px"
  },
  showPassword: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    marginTop: "15px",
    color: "#334155"
  },
  submitButton: {
    width: "100%",
    padding: "13px",
    marginTop: "22px",
    background: "#087a50",
    color: "white",
    border: "none",
    borderRadius: "7px",
    fontWeight: "600",
    cursor: "pointer"
  },
  error: {
    background: "#fee2e2",
    color: "#b91c1c",
    padding: "12px",
    borderRadius: "7px",
    marginBottom: "15px"
  },
  success: {
    background: "#dcfce7",
    color: "#166534",
    padding: "12px",
    borderRadius: "7px",
    marginBottom: "15px"
  }
};

export default AccountSettings;
