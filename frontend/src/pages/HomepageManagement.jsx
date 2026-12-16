
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000/api/homepage";

const initialContent = {
  hero_heading: "",
  hero_description: "",
  about_text: "",
  location_text: "",
  maps_url: "",
  phone_number: "",
  whatsapp_number: ""
};

function HomepageManagement() {
  const [content, setContent] = useState(initialContent);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const getHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("schoolToken")}`
  });

  useEffect(() => {
    const fetchHomepage = async () => {
      try {
        setLoading(true);

        const response = await fetch(API_URL);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not load homepage.");
        }

        setContent({
          ...initialContent,
          ...data.content
        });
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchHomepage();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setContent((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setNotice("");

      const response = await fetch(API_URL, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify(content)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not save homepage.");
      }

      setContent({
        ...initialContent,
        ...data.content
      });

      setNotice("Homepage content updated successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const renderField = (
    label,
    name,
    options = {}
  ) => (
    <div style={styles.field}>
      <label htmlFor={name} style={styles.label}>
        {label}
      </label>

      {options.multiline ? (
        <textarea
          id={name}
          name={name}
          value={content[name] || ""}
          onChange={handleChange}
          rows={options.rows || 4}
          placeholder={options.placeholder || ""}
          style={styles.textarea}
        />
      ) : (
        <input
          id={name}
          name={name}
          type={options.type || "text"}
          value={content[name] || ""}
          onChange={handleChange}
          placeholder={options.placeholder || ""}
          style={styles.input}
        />
      )}
    </div>
  );

  if (loading) {
    return <div style={styles.page}>Loading homepage content...</div>;
  }

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <h1 style={styles.title}>Homepage Management</h1>
        <p style={styles.subtitle}>
          Edit the information visitors see on your public MASFA website.
        </p>
      </div>

      {notice && (
        <div style={styles.success}>{notice}</div>
      )}

      {error && (
        <div style={styles.error}>{error}</div>
      )}

      <form onSubmit={handleSubmit} style={styles.form}>
        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>Homepage Hero Section</h2>

          {renderField("Main Heading", "hero_heading", {
            placeholder: "Skills Today. Opportunities Tomorrow."
          })}

          {renderField("Hero Description", "hero_description", {
            multiline: true
          })}
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>About MASFA</h2>

          {renderField("About Description", "about_text", {
            multiline: true,
            rows: 6
          })}
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>Location</h2>

          {renderField("Location Description", "location_text", {
            multiline: true
          })}

          {renderField("Google Maps URL", "maps_url", {
            type: "url",
            placeholder: "https://www.google.com/maps/..."
          })}
        </section>

        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>Contact Information</h2>

          {renderField("Phone Number", "phone_number", {
            placeholder: "+254 700 000 000"
          })}

          {renderField("WhatsApp Number", "whatsapp_number", {
            placeholder: "254700000000"
          })}
        </section>

        <button
          type="submit"
          disabled={saving}
          style={{
            ...styles.saveButton,
            opacity: saving ? 0.7 : 1
          }}
        >
          {saving ? "Saving..." : "Save Homepage Changes"}
        </button>
      </form>
    </div>
  );
}

const styles = {
  page: {
    maxWidth: "1000px",
    padding: "25px",
    margin: "0 auto"
  },
  header: {
    marginBottom: "25px"
  },
  title: {
    color: "#123c32",
    marginBottom: "8px"
  },
  subtitle: {
    color: "#64748b"
  },
  form: {
    display: "grid",
    gap: "20px"
  },
  section: {
    background: "white",
    padding: "22px",
    borderRadius: "10px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.06)"
  },
  sectionTitle: {
    color: "#123c32",
    fontSize: "19px",
    marginTop: 0,
    marginBottom: "20px"
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    marginBottom: "17px"
  },
  label: {
    color: "#334155",
    fontWeight: "600"
  },
  input: {
    width: "100%",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "15px",
    boxSizing: "border-box"
  },
  textarea: {
    width: "100%",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    fontSize: "15px",
    resize: "vertical",
    boxSizing: "border-box",
    fontFamily: "inherit"
  },
  saveButton: {
    background: "#087a50",
    color: "white",
    padding: "14px 22px",
    border: "none",
    borderRadius: "7px",
    fontSize: "16px",
    fontWeight: "bold",
    cursor: "pointer"
  },
  success: {
    background: "#dcfce7",
    color: "#166534",
    padding: "12px",
    borderRadius: "7px",
    marginBottom: "15px"
  },
  error: {
    background: "#fee2e2",
    color: "#991b1b",
    padding: "12px",
    borderRadius: "7px",
    marginBottom: "15px"
  }
};

export default HomepageManagement;
