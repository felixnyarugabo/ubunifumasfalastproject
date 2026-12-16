
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000/api/visitors";

function VisitorMessages() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("schoolToken")}`
  });

  const fetchMessages = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/messages`, {
        headers: getHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load messages.");
      }

      setMessages(data.messages || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, []);

  const markAsRead = async (id) => {
    try {
      const response = await fetch(`${API_URL}/messages/${id}/read`, {
        method: "PATCH",
        headers: getHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update message.");
      }

      setMessages((previous) =>
        previous.map((item) =>
          item.id === id ? { ...item, is_read: 1 } : item
        )
      );

      setNotice("Message marked as read.");
    } catch (err) {
      setNotice(err.message);
    }
  };

  const deleteMessage = async (id) => {
    if (!window.confirm("Are you sure you want to delete this message?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/messages/${id}`, {
        method: "DELETE",
        headers: getHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not delete message.");
      }

      setMessages((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setNotice("Message deleted successfully.");
    } catch (err) {
      setNotice(err.message);
    }
  };

  const unreadCount = messages.filter(
    (item) => !item.is_read
  ).length;

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Visitor Messages</h1>
          <p style={styles.subtitle}>
            Messages submitted through the public MASFA website.
          </p>
        </div>

        <button style={styles.refreshButton} onClick={fetchMessages}>
          Refresh
        </button>
      </div>

      <div style={styles.summary}>
        <div style={styles.summaryCard}>
          <span>Total Messages</span>
          <strong>{messages.length}</strong>
        </div>

        <div style={styles.summaryCard}>
          <span>Unread Messages</span>
          <strong>{unreadCount}</strong>
        </div>
      </div>

      {notice && (
        <p style={styles.notice}>{notice}</p>
      )}

      {loading && <p>Loading visitor messages...</p>}

      {error && (
        <div style={styles.error}>
          {error}
        </div>
      )}

      {!loading && !error && messages.length === 0 && (
        <div style={styles.empty}>
          <h3>No visitor messages yet</h3>
          <p>Messages from your public website will appear here.</p>
        </div>
      )}

      <div style={styles.messageList}>
        {messages.map((item) => (
          <article key={item.id} style={styles.messageCard}>
            <div style={styles.messageHeader}>
              <div>
                <h3 style={styles.name}>{item.name}</h3>
                <p style={styles.date}>
                  {new Date(item.created_at).toLocaleString()}
                </p>
              </div>

              <span
                style={{
                  ...styles.status,
                  background: item.is_read ? "#e5e7eb" : "#dcfce7",
                  color: item.is_read ? "#374151" : "#166534"
                }}
              >
                {item.is_read ? "Read" : "Unread"}
              </span>
            </div>

            {item.email && (
              <p style={styles.detail}>
                <strong>Email:</strong> {item.email}
              </p>
            )}

            {item.phone && (
              <p style={styles.detail}>
                <strong>Phone:</strong> {item.phone}
              </p>
            )}

            <div style={styles.messageBody}>
              {item.message}
            </div>

            <div style={styles.actions}>
              {!item.is_read && (
                <button
                  style={styles.readButton}
                  onClick={() => markAsRead(item.id)}
                >
                  Mark as read
                </button>
              )}

              <button
                style={styles.deleteButton}
                onClick={() => deleteMessage(item.id)}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

const styles = {
  page: {
    padding: "25px",
    maxWidth: "1100px",
    margin: "0 auto"
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    flexWrap: "wrap",
    marginBottom: "25px"
  },
  title: {
    margin: 0,
    color: "#123c32"
  },
  subtitle: {
    color: "#64748b",
    marginTop: "8px"
  },
  refreshButton: {
    background: "#123c32",
    color: "white",
    border: "none",
    padding: "11px 20px",
    borderRadius: "7px",
    cursor: "pointer"
  },
  summary: {
    display: "flex",
    gap: "15px",
    flexWrap: "wrap",
    marginBottom: "25px"
  },
  summaryCard: {
    background: "white",
    padding: "20px",
    borderRadius: "10px",
    minWidth: "170px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    color: "#64748b"
  },
  notice: {
    padding: "12px",
    background: "#ecfdf5",
    color: "#166534",
    borderRadius: "7px"
  },
  error: {
    padding: "15px",
    background: "#fee2e2",
    color: "#991b1b",
    borderRadius: "7px"
  },
  empty: {
    background: "white",
    padding: "35px",
    textAlign: "center",
    borderRadius: "10px",
    color: "#64748b"
  },
  messageList: {
    display: "grid",
    gap: "18px"
  },
  messageCard: {
    background: "white",
    padding: "22px",
    borderRadius: "10px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.06)"
  },
  messageHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: "12px",
    alignItems: "center"
  },
  name: {
    margin: 0,
    color: "#123c32"
  },
  date: {
    color: "#64748b",
    fontSize: "13px"
  },
  status: {
    padding: "6px 12px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "bold"
  },
  detail: {
    color: "#475569",
    fontSize: "14px"
  },
  messageBody: {
    background: "#f8fafc",
    padding: "15px",
    borderRadius: "7px",
    marginTop: "15px",
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere"
  },
  actions: {
    display: "flex",
    gap: "10px",
    marginTop: "18px",
    flexWrap: "wrap"
  },
  readButton: {
    background: "#087a50",
    color: "white",
    border: "none",
    padding: "9px 15px",
    borderRadius: "6px",
    cursor: "pointer"
  },
  deleteButton: {
    background: "#dc2626",
    color: "white",
    border: "none",
    padding: "9px 15px",
    borderRadius: "6px",
    cursor: "pointer"
  }
};

export default VisitorMessages;
