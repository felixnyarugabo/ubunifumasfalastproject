
import { useState } from "react";
import { useNavigate, Link } from "react-router";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ email, password })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Login failed");
      }

      localStorage.setItem("schoolToken", data.token);
      localStorage.setItem(
        "schoolUser",
        JSON.stringify(data.user)
      );

      if (data.user.role === "admin") {
        navigate("/admin", { replace: true });
      } else if (data.user.role === "student") {
        navigate("/student", { replace: true });
      } else if (data.user.role === "teacher") {
        navigate("/teacher", { replace: true });
      } else {
        throw new Error("Your account role is not supported.");
      }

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

        <h1 style={styles.heading}>Welcome Back</h1>

        <p style={styles.subtitle}>
          Sign in to your School Management System
        </p>

        <form onSubmit={handleLogin}>
          <label style={styles.label}>Email Address</label>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            required
            style={styles.input}
          />

          <label style={styles.label}>Password</label>

          <div style={styles.passwordWrapper}>
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              style={styles.passwordInput}
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={styles.showButton}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          <div style={styles.forgotPasswordContainer}>
            <Link to="/forgot-password" style={styles.forgotPassword}>
              Forgot Password?
            </Link>
          </div>

          {error && (
            <div style={styles.error}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={styles.loginButton}
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p style={styles.footer}>
          MASFA SCHOOL Administration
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
    maxWidth: "420px",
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
    fontSize: "28px",
    margin: "0 0 8px",
    color: "#172033"
  },
  subtitle: {
    color: "#64748b",
    marginBottom: "30px"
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
    marginBottom: "22px",
    boxSizing: "border-box",
    fontSize: "15px"
  },
  passwordWrapper: {
    display: "flex",
    border: "1px solid #cbd5e1",
    borderRadius: "8px",
    marginBottom: "8px",
    overflow: "hidden"
  },
  passwordInput: {
    flex: 1,
    minWidth: 0,
    padding: "13px",
    border: "none",
    outline: "none",
    fontSize: "15px"
  },
  showButton: {
    border: "none",
    background: "white",
    padding: "0 12px",
    cursor: "pointer",
    color: "#087A50",
    fontWeight: "600"
  },
  forgotPasswordContainer: {
    textAlign: "right",
    marginBottom: "20px"
  },
  forgotPassword: {
    color: "#087A50",
    fontSize: "14px",
    fontWeight: "600",
    textDecoration: "none"
  },
  error: {
    background: "#fee2e2",
    color: "#b91c1c",
    padding: "12px",
    borderRadius: "8px",
    marginBottom: "18px",
    fontSize: "14px"
  },
  loginButton: {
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
  footer: {
    textAlign: "center",
    color: "#94a3b8",
    fontSize: "13px",
    marginTop: "28px"
  }
};

export default Login;
