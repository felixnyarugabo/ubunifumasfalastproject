
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!token) {
      setError("Invalid reset link. Please request a new password reset link.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/reset-password",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            token,
            newPassword: password
          })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Password reset failed.");
      }

      setSuccess("Your password has been changed successfully.");

      setPassword("");
      setConfirmPassword("");

      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 2000);

    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "Cannot connect to the server. Make sure the backend is running."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.logo}>SMS</div>

        <h1 style={styles.heading}>Reset Password</h1>

        <p style={styles.subtitle}>
          Create a new password for your account.
        </p>

        {!token && (
          <div style={styles.error}>
            Invalid reset link. Please request a new one.
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label style={styles.label}>New Password</label>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter new password"
            minLength={8}
            required
            style={styles.input}
          />

          <label style={styles.label}>Confirm New Password</label>

          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
            minLength={8}
            required
            style={styles.input}
          />

          {error && (
            <div style={styles.error}>
              {error}
            </div>
          )}

          {success && (
            <div style={styles.success}>
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !token || Boolean(success)}
            style={styles.button}
          >
            {loading ? "Updating Password..." : "Reset Password"}
          </button>
        </form>

        <p style={styles.backLink}>
          <Link to="/login" style={styles.link}>
            Back to Login
          </Link>
        </p>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "#f1f5f9",
    padding: "20px"
  },
  card: {
    background: "#ffffff",
    width: "100%",
    maxWidth: "430px",
    padding: "40px",
    borderRadius: "14px",
    boxShadow: "0 10px 35px rgba(0,0,0,0.08)"
  },
  logo: {
    background: "#087A50",
    color: "white",
    width: "55px",
    height: "55px",
    borderRadius: "12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "bold",
    fontSize: "20px",
    marginBottom: "25px"
  },
  heading: {
    fontSize: "27px",
    color: "#172033",
    marginBottom: "10px"
  },
  subtitle: {
    color: "#64748b",
    lineHeight: "1.6",
    marginBottom: "25px"
  },
  label: {
    display: "block",
    fontWeight: "600",
    marginBottom: "8px",
    color: "#334155"
  },
  input: {
    width: "100%",
    padding: "13px",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    marginBottom: "20px",
    boxSizing: "border-box",
    fontSize: "15px"
  },
  button: {
    width: "100%",
    padding: "14px",
    background: "#087A50",
    color: "white",
    border: "none",
    borderRadius: "8px",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer"
  },
  error: {
    background: "#fee2e2",
    color: "#b91c1c",
    padding: "12px",
    borderRadius: "8px",
    marginBottom: "18px",
    fontSize: "14px"
  },
  success: {
    background: "#dcfce7",
    color: "#166534",
    padding: "12px",
    borderRadius: "8px",
    marginBottom: "18px",
    fontSize: "14px"
  },
  backLink: {
    textAlign: "center",
    marginTop: "25px"
  },
  link: {
    color: "#087A50",
    fontWeight: "600",
    textDecoration: "none"
  }
};

export default ResetPassword;

