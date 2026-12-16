
import { useContext, useEffect, useState } from "react";
import { SchoolContext, apiRequest } from "../context/SchoolContext";

const API_BASE = "http://localhost:5000";

function Settings() {
  const { settings, setSettings } = useContext(SchoolContext);

  // SCHOOL SETTINGS
  const [form, setForm] = useState({
    schoolName: "",
    registrationNumber: "",
    phone: "",
    email: "",
    address: "",
    academicYear: "2026",
    currentTerm: "Term 1",
    currency: "KES"
  });

  // APPEARANCE SETTINGS
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("schoolDarkMode") === "true"
  );

  const [compactMode, setCompactMode] = useState(
    () => localStorage.getItem("schoolCompactMode") === "true"
  );

  // SCHOOL LOGO
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");

  // LOADING AND SAVING
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // CHANGE PASSWORD
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const [message, setMessage] = useState("");

  // LOAD SCHOOL SETTINGS
  useEffect(() => {
    async function loadSettings() {
      try {
        const data = await apiRequest("/settings");
        const saved = data.settings;

        if (saved) {
          const loadedSettings = {
            schoolName: saved.school_name || "",
            registrationNumber: saved.registration_number || "",
            phone: saved.phone || "",
            email: saved.email || "",
            address: saved.address || "",
            academicYear: saved.academic_year || "2026",
            currentTerm: saved.current_term || "Term 1",
            currency: saved.currency || "KES",
            logoPath: saved.logo_path || ""
          };

          setForm((previous) => ({
            ...previous,
            ...loadedSettings
          }));

          setSettings((previous) => ({
            ...previous,
            ...loadedSettings
          }));

          setLogoPreview(
            saved.logo_path
              ? `${API_BASE}${saved.logo_path}`
              : ""
          );

          localStorage.setItem(
            "schoolSettings",
            JSON.stringify(loadedSettings)
          );
        }
      } catch (error) {
        setMessage(error.message);
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, [setSettings]);

  // APPLY DARK MODE
  useEffect(() => {
    document.body.classList.toggle("dark-mode", darkMode);
    localStorage.setItem("schoolDarkMode", darkMode);
  }, [darkMode]);

  // APPLY COMPACT MODE
  useEffect(() => {
    document.body.classList.toggle("compact-mode", compactMode);
    localStorage.setItem("schoolCompactMode", compactMode);
  }, [compactMode]);

  // HANDLE SCHOOL FORM INPUTS
  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  // SAVE SCHOOL SETTINGS
  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const data = await apiRequest("/settings", {
        method: "PUT",
        body: JSON.stringify(form)
      });

      setSettings((previous) => ({
        ...previous,
        ...form
      }));

      localStorage.setItem(
        "schoolSettings",
        JSON.stringify(form)
      );

      setMessage(
        data.message || "School settings saved successfully!"
      );
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  // SELECT SCHOOL LOGO
  function handleLogoChange(e) {
    const file = e.target.files[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
      setMessage("Please select a JPG, PNG or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Logo must not exceed 5 MB.");
      e.target.value = "";
      return;
    }

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    setMessage("");
  }

  // UPLOAD SCHOOL LOGO
  async function handleLogoUpload() {
    if (!logoFile) {
      setMessage("Please select a logo first.");
      return;
    }

    if (!form.schoolName.trim()) {
      setMessage("Enter and save the school name first.");
      return;
    }

    setUploading(true);
    setMessage("");

    try {
      await apiRequest("/settings", {
        method: "PUT",
        body: JSON.stringify(form)
      });

      const formData = new FormData();
      formData.append("logo", logoFile);

      const data = await apiRequest("/settings/logo", {
        method: "POST",
        body: formData
      });

      const updatedSettings = {
        ...form,
        logoPath: data.logoPath
      };

      setSettings((previous) => ({
        ...previous,
        ...updatedSettings
      }));

      localStorage.setItem(
        "schoolSettings",
        JSON.stringify(updatedSettings)
      );

      setLogoPreview(`${API_BASE}${data.logoPath}`);
      setLogoFile(null);

      setMessage(
        data.message || "School logo uploaded successfully!"
      );
    } catch (error) {
      setMessage(error.message);
    } finally {
      setUploading(false);
    }
  }

  // HANDLE PASSWORD INPUTS
  function handlePasswordChange(e) {
    const { name, value } = e.target;

    setPasswordForm((previous) => ({
      ...previous,
      [name]: value
    }));

    setPasswordMessage("");
    setPasswordError("");
  }

  // CHANGE PASSWORD
  async function handleChangePassword(e) {
    e.preventDefault();

    setPasswordMessage("");
    setPasswordError("");

    if (passwordForm.newPassword.length < 8) {
      setPasswordError(
        "New password must contain at least 8 characters."
      );
      return;
    }

    if (
      passwordForm.newPassword !== passwordForm.confirmPassword
    ) {
      setPasswordError("The new passwords do not match.");
      return;
    }

    if (
      passwordForm.currentPassword === passwordForm.newPassword
    ) {
      setPasswordError(
        "Your new password must be different from your current password."
      );
      return;
    }

    setChangingPassword(true);

    try {
      const data = await apiRequest("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword
        })
      });

      setPasswordMessage(
        data.message || "Password changed successfully!"
      );

      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
      });
    } catch (error) {
      setPasswordError(error.message);
    } finally {
      setChangingPassword(false);
    }
  }

  if (loading) {
    return <p>Loading school settings...</p>;
  }

  return (
    <div className="settings-page">

      <h1>Settings</h1>

      <p>
        Manage your school information, account and appearance.
      </p>

      {message && (
        <p role="status" style={{ margin: "15px 0" }}>
          {message}
        </p>
      )}

      {/* CHANGE PASSWORD */}
      <section className="settings-section">
        <h2>Account Security</h2>

        <p>
          Change your account password securely.
        </p>

        {passwordMessage && (
          <p
            role="status"
            style={{ color: "green", margin: "12px 0" }}
          >
            {passwordMessage}
          </p>
        )}

        {passwordError && (
          <p
            role="alert"
            style={{ color: "red", margin: "12px 0" }}
          >
            {passwordError}
          </p>
        )}

        <form onSubmit={handleChangePassword}>

          <label>Current Password</label>

          <input
            type={showPasswords ? "text" : "password"}
            name="currentPassword"
            value={passwordForm.currentPassword}
            onChange={handlePasswordChange}
            placeholder="Enter current password"
            autoComplete="current-password"
            required
          />

          <label>New Password</label>

          <input
            type={showPasswords ? "text" : "password"}
            name="newPassword"
            value={passwordForm.newPassword}
            onChange={handlePasswordChange}
            placeholder="Enter new password"
            autoComplete="new-password"
            minLength={8}
            required
          />

          <label>Confirm New Password</label>

          <input
            type={showPasswords ? "text" : "password"}
            name="confirmPassword"
            value={passwordForm.confirmPassword}
            onChange={handlePasswordChange}
            placeholder="Confirm new password"
            autoComplete="new-password"
            required
          />

          <label>
            <input
              type="checkbox"
              checked={showPasswords}
              onChange={(e) => setShowPasswords(e.target.checked)}
            />
            Show passwords
          </label>

          <br />

          <button
            type="submit"
            disabled={changingPassword}
          >
            {changingPassword
              ? "Changing Password..."
              : "Change Password"}
          </button>

        </form>
      </section>

      {/* SCHOOL INFORMATION */}
      <form onSubmit={handleSubmit}>
        <section className="settings-section">

          <h2>School Information</h2>

          <label>School Name</label>

          <input
            type="text"
            name="schoolName"
            value={form.schoolName}
            onChange={handleChange}
            placeholder="Enter school name"
            required
          />

          <label>Registration Number</label>

          <input
            type="text"
            name="registrationNumber"
            value={form.registrationNumber}
            onChange={handleChange}
          />

          <label>Phone Number</label>

          <input
            type="text"
            name="phone"
            value={form.phone}
            onChange={handleChange}
          />

          <label>Email Address</label>

          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
          />

          <label>School Address</label>

          <textarea
            name="address"
            value={form.address}
            onChange={handleChange}
          />

          <label>Academic Year</label>

          <input
            type="text"
            name="academicYear"
            value={form.academicYear}
            onChange={handleChange}
            required
          />

          <label>Current Term</label>

          <select
            name="currentTerm"
            value={form.currentTerm}
            onChange={handleChange}
          >
            <option>Term 1</option>
            <option>Term 2</option>
            <option>Term 3</option>
          </select>

          <label>Currency</label>

          <select
            name="currency"
            value={form.currency}
            onChange={handleChange}
          >
            <option value="KES">KES - Kenyan Shilling</option>
            <option value="USD">USD - US Dollar</option>
          </select>

          <button type="submit" disabled={saving}>
            {saving
              ? "Saving..."
              : "Save School Information"}
          </button>

        </section>
      </form>

      {/* SCHOOL LOGO */}
      <section className="settings-section">

        <h2>School Logo</h2>

        {logoPreview && (
          <div style={{ margin: "15px 0" }}>
            <img
              src={logoPreview}
              alt="School logo preview"
              style={{
                width: "130px",
                height: "130px",
                objectFit: "contain",
                border: "1px solid #ccc",
                padding: "8px",
                borderRadius: "8px"
              }}
            />
          </div>
        )}

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleLogoChange}
        />

        <button
          type="button"
          onClick={handleLogoUpload}
          disabled={!logoFile || uploading}
        >
          {uploading
            ? "Uploading..."
            : "Upload School Logo"}
        </button>

        <p>
          Accepted formats: JPG, PNG and WEBP.
          Maximum size: 5 MB.
        </p>

      </section>

      {/* APPEARANCE */}
      <section className="settings-section">

        <h2>Appearance</h2>

        <label>
          <input
            type="checkbox"
            checked={darkMode}
            onChange={(e) => setDarkMode(e.target.checked)}
          />
          Dark Mode
        </label>

        <br />

        <label>
          <input
            type="checkbox"
            checked={compactMode}
            onChange={(e) => setCompactMode(e.target.checked)}
          />
          Compact Layout
        </label>

      </section>

      {/* SCHOOL PREVIEW */}
      <section className="settings-section">

        <h2>School Name Preview</h2>

        <h3>
          {form.schoolName || "Your School Name"}
        </h3>

        <p>{form.address}</p>

      </section>

    </div>
  );
}

export default Settings;
