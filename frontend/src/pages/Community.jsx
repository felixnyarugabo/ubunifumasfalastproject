
import { useState, useEffect, useRef, useContext } from "react";
import { io } from "socket.io-client";
import { useNavigate } from "react-router";
import { SchoolContext } from "../context/SchoolContext";
import "./Community.css";

const SERVER_URL = "http://localhost:5000";

function Community() {
  const { apiRequest: request } = useContext(SchoolContext);
  const navigate = useNavigate();

  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const user = JSON.parse(
    localStorage.getItem("schoolUser") || "null"
  );

  const token = localStorage.getItem("schoolToken");
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    let active = true;

    async function loadMessages() {
      try {
        const data = await request("/community");

        if (active) {
          setMessages(data.messages || []);
        }
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadMessages();

    const socket = io(SERVER_URL, {
      auth: { token }
    });

    socket.on("new-message", (newMessage) => {
      setMessages((previous) => {
        if (previous.some((message) => message.id === newMessage.id)) {
          return previous;
        }

        return [...previous, newMessage];
      });
    });

    socket.on("message-deleted", ({ id }) => {
      setMessages((previous) =>
        previous.filter((message) => Number(message.id) !== Number(id))
      );
    });

    socket.on("connect_error", (err) => {
      console.error("Community connection error:", err.message);
    });

    return () => {
      active = false;
      socket.disconnect();
    };
  }, [request, token]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [messages]);

  async function handleSend(event) {
    event.preventDefault();

    if (!messageText.trim() && !selectedFile) {
      return;
    }

    const formData = new FormData();

    formData.append("message_text", messageText.trim());

    if (selectedFile) {
      formData.append("file", selectedFile);
    }

    setSending(true);
    setError("");

    try {
      await request("/community", {
        method: "POST",
        body: formData
      });

      setMessageText("");
      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  async function handleDelete(messageId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this message?"
    );

    if (!confirmed) return;

    setError("");

    try {
      await request(`/community/${messageId}`, {
        method: "DELETE"
      });
    } catch (err) {
      setError(err.message);
    }
  }

  function formatDate(date) {
    return new Date(date).toLocaleString();
  }

  function renderAttachment(message) {
    if (!message.attachment_url) return null;

    const fileUrl = `${SERVER_URL}${message.attachment_url}`;

    if (message.attachment_type === "image") {
      return (
        <img
          src={fileUrl}
          alt="Community attachment"
          className="community-image"
        />
      );
    }

    if (message.attachment_type === "video") {
      return (
        <video
          src={fileUrl}
          controls
          className="community-video"
        />
      );
    }

    if (message.attachment_type === "audio") {
      return (
        <audio
          src={fileUrl}
          controls
          className="community-audio"
        />
      );
    }

    return null;
  }

  return (
    <div className="community-page">
      <div className="community-header">
        <div>
          <h1>School Community</h1>
          <p>Connect with teachers, students and administrators.</p>
        </div>

        <button
          className="community-back-button"
          onClick={() => {
            if (user?.role === "admin") navigate("/admin");
            else if (user?.role === "teacher") navigate("/teacher");
            else navigate("/student");
          }}
        >
          Back to Dashboard
        </button>
      </div>

      <div className="community-chat">
        <div className="community-chat-header">
          <div>
            <h2>Community Chat</h2>
            <span>School members conversation</span>
          </div>

          <span className="community-online">
            ● Live chat
          </span>
        </div>

        {error && (
          <div className="community-error">
            {error}
          </div>
        )}

        <div className="community-messages">
          {loading ? (
            <p className="community-empty">Loading messages...</p>
          ) : messages.length === 0 ? (
            <div className="community-empty">
              <h3>Welcome to the school community!</h3>
              <p>There are no messages yet. Start the conversation.</p>
            </div>
          ) : (
            messages.map((message) => {
              const isOwner =
                Number(message.sender_id) === Number(user?.id);

              const canDelete = isAdmin || isOwner;

              return (
                <div className="community-message" key={message.id}>
                  <div className="community-message-top">
                    <div>
                      <strong>{message.sender_name}</strong>

                      <span className="community-role">
                        {message.sender_role}
                      </span>
                    </div>

                    <small>{formatDate(message.created_at)}</small>
                  </div>

                  {message.message_text && (
                    <p className="community-message-text">
                      {message.message_text}
                    </p>
                  )}

                  {renderAttachment(message)}

                  {canDelete && (
                    <button
                      className="community-delete-button"
                      onClick={() => handleDelete(message.id)}
                    >
                      Delete message
                    </button>
                  )}
                </div>
              );
            })
          )}

          <div ref={messagesEndRef} />
        </div>

        <form className="community-form" onSubmit={handleSend}>
          {selectedFile && (
            <div className="community-selected-file">
              {selectedFile.name}

              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);

                  if (fileInputRef.current) {
                    fileInputRef.current.value = "";
                  }
                }}
              >
                Remove
              </button>
            </div>
          )}

          <div className="community-input-area">
            <button
              type="button"
              className="community-attach-button"
              onClick={() => fileInputRef.current?.click()}
              title="Attach image, video or audio"
            >
              +
            </button>

            <input
              type="file"
              ref={fileInputRef}
              accept="image/*,video/*,audio/*"
              hidden
              onChange={(event) => {
                const file = event.target.files[0];

                if (file) {
                  setSelectedFile(file);
                }
              }}
            />

            <input
              type="text"
              placeholder="Write a message..."
              value={messageText}
              onChange={(event) => setMessageText(event.target.value)}
            />

            <button
              type="submit"
              className="community-send-button"
              disabled={sending || (!messageText.trim() && !selectedFile)}
            >
              {sending ? "Sending..." : "Send"}
            </button>
          </div>

          <small className="community-file-note">
            Images, videos and audio files up to 30 MB.
          </small>
        </form>
      </div>
    </div>
  );
}

export default Community;
