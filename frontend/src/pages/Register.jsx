
import { useState } from "react";
import { Link } from "react-router";
import {
  GraduationCap,
  UserRound,
  School,
  ArrowRight
} from "lucide-react";

function Register() {
  const [accountType, setAccountType] = useState("student");

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    fullName: "",
    email: "",
    password: "",
    gender: "",
    dateOfBirth: "",
    address: "",
    phone: "",
    qualification: ""
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleAccountType = (type) => {
    setAccountType(type);
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const endpoint =
        accountType === "student"
          ? "student"
          : "teacher";

      const payload =
        accountType === "student"
          ? {
              firstName: formData.firstName,
              lastName: formData.lastName,
              email: formData.email,
              password: formData.password,
              gender: formData.gender,
              dateOfBirth: formData.dateOfBirth,
              address: formData.address
            }
          : {
              fullName: formData.fullName,
              email: formData.email,
              password: formData.password,
              phone: formData.phone,
              gender: formData.gender,
              qualification: formData.qualification
            };

      const response = await fetch(
        `http://localhost:5000/api/auth/register/${endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Registration failed.");
      }

      setSuccess(data.message);

      setFormData({
        firstName: "",
        lastName: "",
        fullName: "",
        email: "",
        password: "",
        gender: "",
        dateOfBirth: "",
        address: "",
        phone: "",
        qualification: ""
      });

    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "Cannot connect to the server. Please make sure the backend is running."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <header className="register-header">
        <Link to="/" className="register-logo">
          <School size={30} />
          MASFA SCHOOL
        </Link>

        <Link to="/login">
          Already have an account? Login
        </Link>
      </header>

      <div className="register-container">
        <div className="register-heading">
          <span>JOIN MASFA SCHOOL</span>
          <h1>Create Your Account</h1>
          <p>
            Register to access learning materials, online classes,
            announcements and school services.
          </p>
        </div>

        <div className="account-options">
          <button
            type="button"
            className={
              accountType === "student"
                ? "account-option active"
                : "account-option"
            }
            onClick={() => handleAccountType("student")}
          >
            <GraduationCap size={30} />
            <strong>Student</strong>
            <span>Join as a student</span>
          </button>

          <button
            type="button"
            className={
              accountType === "teacher"
                ? "account-option active"
                : "account-option"
            }
            onClick={() => handleAccountType("teacher")}
          >
            <UserRound size={30} />
            <strong>Teacher</strong>
            <span>Join as a teacher</span>
          </button>
        </div>

        <div className="registration-notice">
          {accountType === "student"
            ? "Your student account will require approval from the admissions office."
            : "Your teacher account will require verification by the school administration."}
        </div>

        <form className="registration-form" onSubmit={handleSubmit}>
          <h3>
            {accountType === "student"
              ? "Student Information"
              : "Teacher Information"}
          </h3>

          {accountType === "student" ? (
            <>
              <div className="register-form-grid">
                <div className="register-field">
                  <label>First Name *</label>
                  <input
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    placeholder="First name"
                    required
                  />
                </div>

                <div className="register-field">
                  <label>Last Name *</label>
                  <input
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    placeholder="Last name"
                    required
                  />
                </div>
              </div>

              <div className="register-field">
                <label>Date of Birth</label>
                <input
                  type="date"
                  name="dateOfBirth"
                  value={formData.dateOfBirth}
                  onChange={handleChange}
                />
              </div>

              <div className="register-field">
                <label>Gender</label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="register-field">
                <label>Home Address</label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Enter your address"
                  rows="3"
                />
              </div>
            </>
          ) : (
            <>
              <div className="register-field">
                <label>Full Name *</label>
                <input
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  required
                />
              </div>

              <div className="register-field">
                <label>Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="Enter phone number"
                />
              </div>

              <div className="register-field">
                <label>Gender</label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="register-field">
                <label>Academic Qualification</label>
                <input
                  name="qualification"
                  value={formData.qualification}
                  onChange={handleChange}
                  placeholder="e.g. Bachelor's Degree in Education"
                />
              </div>
            </>
          )}

          <div className="register-field">
            <label>Email Address *</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter your email"
              required
            />
          </div>

          <div className="register-field">
            <label>Password *</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="At least 8 characters"
              minLength={8}
              required
            />
          </div>

          {error && (
            <div className="registration-error">
              {error}
            </div>
          )}

          {success && (
            <div className="registration-success">
              {success}
              <p>
                You can sign in after your account has been approved.
              </p>
              <Link to="/login">Go to Login</Link>
            </div>
          )}

          <button
            type="submit"
            className="registration-submit"
            disabled={loading}
          >
            {loading ? "Submitting..." : "Create Account"}
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        <p className="register-footer">
          By registering, you agree to follow MASFA SCHOOL rules
          and policies.
        </p>
      </div>
    </div>
  );
}

export default Register;
