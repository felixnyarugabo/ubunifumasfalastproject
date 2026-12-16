
import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import {
  MessageSquare,
  Send,
  Search,
  ArrowLeft,
  UserRound,
  AlertTriangle,
  RefreshCw
} from "lucide-react";

import PushNotifications from "../components/PushNotifications";
import "./Messaging.css";

const API_URL = "http://localhost:5000/api/messaging";
const SOCKET_URL = "http://localhost:5000";

function Messaging() {
  const token = localStorage.getItem("schoolToken");
  const user = JSON.parse(localStorage.getItem("schoolUser") || "null");

  const [contacts, setContacts] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [mobileChatOpen, setMobileChatOpen] = useState(false);

  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);

  const request = useCallback(async (url, options = {}) => {
    const response = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...options.headers
      }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "The request failed.");
    }

    return data;
  }, [token]);

  const loadConversations = useCallback(async () => {
    const data = await request(`${API_URL}/conversations`);
    setConversations(data.conversations || []);
    return data.conversations || [];
  }, [request]);

  const loadContacts = useCallback(async () => {
    const data = await request(`${API_URL}/contacts`);
    setContacts(data.contacts || []);
  }, [request]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialData() {
      setLoading(true);
      setError("");

      try {
        const [contactsData, conversationsData] = await Promise.all([
          request(`${API_URL}/contacts`),
          request(`${API_URL}/conversations`)
        ]);

        if (cancelled) return;

        setContacts(contactsData.contacts || []);
        setConversations(conversationsData.conversations || []);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadInitialData();

    return () => {
      cancelled = true;
    };
  }, [request]);

  // Real-time private messages.
  useEffect(() => {
    if (!token) return;

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket", "polling"]
    });

    socketRef.current = socket;

    socket.on("private-message", (newMessage) => {
      if (
        Number(newMessage.conversation_id) ===
        Number(selectedConversation?.id)
      ) {
        setMessages((current) => {
          if (current.some((item) => item.id === newMessage.id)) {
            return current;
          }

          return [...current, newMessage];
        });

        if (Number(newMessage.sender_user_id) !== Number(user?.id)) {
          request(
            `${API_URL}/conversations/${selectedConversation.id}/read`,
            { method: "PATCH" }
          ).catch(() => {});
        }
      }

      loadConversations().catch(() => {});
    });

    socket.on("conversation-updated", () => {
      loadConversations().catch(() => {});
    });

    socket.on("connect_error", (err) => {
      console.error("Private messaging socket error:", err.message);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [
    token,
    user?.id,
    selectedConversation?.id,
    request,
    loadConversations
  ]);

  // Load the selected conversation's message history.
  useEffect(() => {
    if (!selectedConversation?.id) {
      setMessages([]);
      return;
    }

    let cancelled = false;

    async function loadMessages() {
      setMessagesLoading(true);
      setError("");

      try {
        const data = await request(
          `${API_URL}/conversations/${selectedConversation.id}/messages`
        );

        if (cancelled) return;

        setMessages(data.messages || []);

        await request(
          `${API_URL}/conversations/${selectedConversation.id}/read`,
          { method: "PATCH" }
        );

        await loadConversations();
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setMessagesLoading(false);
      }
    }

    loadMessages();

    return () => {
      cancelled = true;
    };
  }, [selectedConversation?.id, request, loadConversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [messages]);

  async function startConversation(contact) {
    setError("");

    try {
      const data = await request(`${API_URL}/conversations`, {
        method: "POST",
        body: JSON.stringify({
          recipientUserId: contact.id
        })
      });

      const updated = await loadConversations();

      const conversation =
        updated.find(
          (item) => Number(item.id) === Number(data.conversationId)
        ) || {
          id: data.conversationId,
          other_user_id: contact.id,
          other_user_name: contact.full_name,
          other_user_role: contact.role,
          last_message: "",
          unread_count: 0,
          status: "active"
        };

      setSelectedConversation(conversation);
      setMobileChatOpen(true);
    } catch (err) {
      setError(err.message);
    }
  }

  async function sendMessage(event) {
    event.preventDefault();

    const cleanMessage = messageText.trim();

    if (!cleanMessage || !selectedConversation || sending) return;

    setSending(true);
    setError("");

    try {
      const data = await request(
        `${API_URL}/conversations/${selectedConversation.id}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ message: cleanMessage })
        }
      );

      setMessages((current) => {
        if (current.some((item) => item.id === data.newMessage.id)) {
          return current;
        }

        return [...current, data.newMessage];
      });

      setMessageText("");
      await loadConversations();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  async function reportMessage(message) {
    const reason = window.prompt(
      "Why are you reporting this message?"
    );

    if (!reason?.trim()) return;

    try {
      await request(
        `${API_URL}/conversations/${selectedConversation.id}/messages/${message.id}/report`,
        {
          method: "POST",
          body: JSON.stringify({ reason: reason.trim() })
        }
      );

      window.alert("Message reported successfully.");
    } catch (err) {
      setError(err.message);
    }
  }

  const filteredContacts = contacts.filter((contact) =>
    `${contact.full_name} ${contact.email} ${contact.role}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const filteredConversations = conversations.filter((conversation) =>
    `${conversation.other_user_name || ""} ${conversation.other_user_role || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  if (!token || !user) {
    return (
      <div className="messaging-page">
        Please log in to use messaging.
      </div>
    );
  }

  return (
    <main className="messaging-page">
      <header className="messaging-header">
        <div>
          <h1>
            <MessageSquare size={25} />
            Private Messages
          </h1>

          <p>Send direct messages to members of your school.</p>
        </div>

        <div className="messaging-header-actions">
          <PushNotifications token={token} />

          <button
            type="button"
            className="messaging-refresh"
            onClick={() => {
              loadContacts().catch((err) => setError(err.message));
              loadConversations().catch((err) => setError(err.message));
            }}
            title="Refresh messages"
          >
            <RefreshCw size={18} />
          </button>
        </div>
      </header>

      {error && (
        <div className="messaging-error" role="alert">
          {error}
          <button
            type="button"
            onClick={() => setError("")}
          >
            ×
          </button>
        </div>
      )}

      <section
        className={`messaging-layout ${
          mobileChatOpen ? "chat-open" : ""
        }`}
      >
        <aside className="messaging-sidebar">
          <div className="messaging-search">
            <Search size={18} />

            <input
              type="search"
              placeholder="Search people or conversations..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="messaging-section-title">
            <h2>Conversations</h2>
          </div>

          {loading ? (
            <p className="messaging-empty">
              Loading conversations...
            </p>
          ) : filteredConversations.length === 0 ? (
            <p className="messaging-empty">
              No conversations yet.
            </p>
          ) : (
            <div className="messaging-conversation-list">
              {filteredConversations.map((conversation) => (
                <button
                  type="button"
                  key={conversation.id}
                  className={`messaging-person ${
                    Number(selectedConversation?.id) ===
                    Number(conversation.id)
                      ? "selected"
                      : ""
                  }`}
                  onClick={() => {
                    setSelectedConversation(conversation);
                    setMobileChatOpen(true);
                  }}
                >
                  <span className="messaging-avatar">
                    <UserRound size={21} />
                  </span>

                  <span className="messaging-person-info">
                    <strong>
                      {conversation.other_user_name || "School member"}
                    </strong>

                    <small>
                      {conversation.last_message || "Start a conversation"}
                    </small>

                    <small className="messaging-role">
                      {conversation.other_user_role || ""}
                    </small>
                  </span>

                  {Number(conversation.unread_count) > 0 && (
                    <span className="messaging-unread">
                      {conversation.unread_count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          <div className="messaging-section-title messaging-contacts-title">
            <h2>Start a conversation</h2>
          </div>

          <div className="messaging-contact-list">
            {filteredContacts.map((contact) => (
              <button
                type="button"
                key={contact.id}
                className="messaging-contact"
                onClick={() => startConversation(contact)}
              >
                <span className="messaging-avatar">
                  <UserRound size={20} />
                </span>

                <span>
                  <strong>{contact.full_name}</strong>
                  <small>{contact.role}</small>
                </span>
              </button>
            ))}

            {!loading && filteredContacts.length === 0 && (
              <p className="messaging-empty">
                No matching contacts.
              </p>
            )}
          </div>
        </aside>

        <section className="messaging-chat">
          {!selectedConversation ? (
            <div className="messaging-welcome">
              <MessageSquare size={52} />

              <h2>Your private messages</h2>

              <p>
                Select a conversation or choose a contact to start messaging.
              </p>
            </div>
          ) : (
            <>
              <div className="messaging-chat-header">
                <button
                  type="button"
                  className="messaging-back"
                  onClick={() => setMobileChatOpen(false)}
                  aria-label="Back to conversations"
                >
                  <ArrowLeft size={21} />
                </button>

                <span className="messaging-avatar">
                  <UserRound size={22} />
                </span>

                <div>
                  <h2>
                    {selectedConversation.other_user_name || "School member"}
                  </h2>

                  <small>
                    {selectedConversation.other_user_role || ""}
                  </small>
                </div>
              </div>

              <div className="messaging-messages">
                {messagesLoading ? (
                  <p className="messaging-empty">
                    Loading messages...
                  </p>
                ) : messages.length === 0 ? (
                  <div className="messaging-empty-chat">
                    <MessageSquare size={35} />
                    <p>No messages yet. Send the first message.</p>
                  </div>
                ) : (
                  messages.map((message) => {
                    const isMine =
                      Number(message.sender_user_id) === Number(user.id);

                    return (
                      <article
                        key={message.id}
                        className={`messaging-message ${
                          isMine ? "mine" : "theirs"
                        }`}
                      >
                        <div className="messaging-bubble">
                          {!isMine && (
                            <strong>
                              {message.sender_name || "School member"}
                            </strong>
                          )}

                          <p>{message.message}</p>

                          <time>
                            {message.created_at
                              ? new Date(
                                  message.created_at
                                ).toLocaleString()
                              : ""}
                          </time>
                        </div>

                        {!isMine && (
                          <button
                            type="button"
                            className="messaging-report"
                            title="Report this message"
                            onClick={() => reportMessage(message)}
                          >
                            <AlertTriangle size={15} />
                          </button>
                        )}
                      </article>
                    );
                  })
                )}

                <div ref={messagesEndRef} />
              </div>

              <form
                className="messaging-compose"
                onSubmit={sendMessage}
              >
                <textarea
                  value={messageText}
                  onChange={(event) => setMessageText(event.target.value)}
                  placeholder="Write a message..."
                  maxLength={5000}
                  rows={2}
                  disabled={
                    selectedConversation.status === "blocked" ||
                    selectedConversation.status === "closed"
                  }
                />

                <button
                  type="submit"
                  disabled={
                    !messageText.trim() ||
                    sending ||
                    selectedConversation.status === "blocked" ||
                    selectedConversation.status === "closed"
                  }
                  title="Send message"
                >
                  <Send size={19} />

                  <span>
                    {sending ? "Sending..." : "Send"}
                  </span>
                </button>
              </form>
            </>
          )}
        </section>
      </section>
    </main>
  );
}

export default Messaging;
