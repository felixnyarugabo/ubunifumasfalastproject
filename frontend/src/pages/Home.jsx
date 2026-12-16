
import { useEffect, useState } from "react";
import { Link } from "react-router";

import {
  GraduationCap,
  MapPin,
  MessageCircle,
  Phone,
  ArrowUpRight,
  Send,
  X
} from "lucide-react";

const API_URL = "http://localhost:5000/api";

const defaultContent = {
  hero_heading: "Skills Today. Opportunities Tomorrow.",
  hero_description:
    "Empowering learners with knowledge, practical skills and opportunities to build a better future.",
  about_text:
    "MASFA Skills Academy is committed to helping learners develop valuable knowledge and practical skills. Our goal is to create opportunities for personal, academic and professional growth through education.",
  location_text:
    "Visit MASFA Skills Academy and connect with our team. Contact us for directions and location details.",
  maps_url:
    "https://www.google.com/maps/search/?api=1&query=MASFA+Skills+Academy",
  phone_number: "+254 700 000 000",
  whatsapp_number: "254700000000"
};

function Home() {
  const [content, setContent] = useState(defaultContent);
  const [loading, setLoading] = useState(true);

  const [messageOpen, setMessageOpen] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    message: ""
  });

  const [sending, setSending] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const [formError, setFormError] = useState(false);

  // LOAD HOMEPAGE CONTENT FROM MYSQL
  useEffect(() => {
    const loadHomepage = async () => {
      try {
        const response = await fetch(`${API_URL}/homepage`);
        const data = await response.json();

        if (response.ok && data.success && data.content) {
          setContent({
            ...defaultContent,
            ...data.content
          });
        }
      } catch (error) {
        console.error("Could not load homepage content:", error);
      } finally {
        setLoading(false);
      }
    };

    loadHomepage();
  }, []);

  const whatsappNumber = (content.whatsapp_number || "").replace(/\D/g, "");
  const phoneNumber = content.phone_number || "";

  const whatsappLink = whatsappNumber
    ? `https://wa.me/${whatsappNumber}`
    : null;

  const locationLink = content.maps_url || defaultContent.maps_url;

  const inputStyle = {
    width: "100%",
    padding: "11px 13px",
    border: "1px solid #d1d5db",
    borderRadius: "8px",
    fontSize: "14px",
    boxSizing: "border-box",
    fontFamily: "inherit"
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  // SEND VISITOR MESSAGE WITHOUT LOGIN
  const handleSubmit = async (e) => {
    e.preventDefault();

    setSending(true);
    setFormMessage("");
    setFormError(false);

    try {
      const response = await fetch(`${API_URL}/visitors/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(form)
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not send your message.");
      }

      setFormMessage(
        "Your message has been sent successfully. Thank you for contacting MASFA!"
      );

      setForm({
        name: "",
        email: "",
        phone: "",
        message: ""
      });
    } catch (error) {
      setFormError(true);
      setFormMessage(
        error.message || "Something went wrong. Please try again."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="masfa-home">

      {/* NAVIGATION */}
      <header className="masfa-navbar">
        <Link to="/" className="masfa-logo">
          <GraduationCap size={30} />
          <span>MASFA SKILLS ACADEMY</span>
        </Link>

        <nav>
          <a href="#about">About</a>
          <a href="#location">Location</a>
          <a href="#contact">Contact</a>
        </nav>

        <div className="masfa-nav-actions">
          <Link to="/login" className="masfa-login">
            Login
          </Link>

          <Link to="/register" className="masfa-register">
            Sign Up
          </Link>
        </div>
      </header>

      {/* HERO */}
      <section className="masfa-hero">
        <div className="masfa-hero-content">
          <span className="masfa-eyebrow">
            WELCOME TO MASFA SKILLS ACADEMY
          </span>

          <h1>
            {loading
              ? defaultContent.hero_heading
              : content.hero_heading}
          </h1>

          <p>{content.hero_description}</p>

          <div className="masfa-hero-actions">
            <a href="#about" className="masfa-primary-button">
              Discover MASFA
              <ArrowUpRight size={18} />
            </a>

            {whatsappLink && (
              <a
                href={whatsappLink}
                target="_blank"
                rel="noreferrer"
                className="masfa-whatsapp-button"
              >
                <MessageCircle size={19} />
                WhatsApp Us
              </a>
            )}
          </div>
        </div>

        <div className="masfa-hero-mark">
          <GraduationCap size={115} strokeWidth={1.2} />
          <span>LEARN • GROW • SUCCEED</span>
        </div>
      </section>

      {/* ABOUT */}
      <section className="masfa-section masfa-about" id="about">
        <span className="masfa-section-label">ABOUT US</span>

        <h2>About MASFA Skills Academy</h2>

        <p>{content.about_text}</p>
      </section>

      {/* LOCATION */}
      <section className="masfa-section masfa-location" id="location">
        <div className="masfa-location-icon">
          <MapPin size={32} />
        </div>

        <div>
          <span className="masfa-section-label">FIND US</span>
          <h2>Our Location</h2>

          <p>{content.location_text}</p>

          <a
            href={locationLink}
            target="_blank"
            rel="noreferrer"
            className="masfa-text-link"
          >
            View on Google Maps
            <ArrowUpRight size={17} />
          </a>
        </div>
      </section>

      {/* CONTACT */}
      <section className="masfa-section masfa-contact" id="contact">
        <span className="masfa-section-label">GET IN TOUCH</span>

        <h2>Contact MASFA</h2>

        <p>
          Have a question or need more information?
          Our team is ready to assist you.
        </p>

        <div className="masfa-contact-details">
          {phoneNumber && (
            <a href={`tel:${phoneNumber.replace(/\s/g, "")}`}>
              <Phone size={20} />
              {phoneNumber}
            </a>
          )}

          {whatsappLink && (
            <a
              href={whatsappLink}
              target="_blank"
              rel="noreferrer"
              className="masfa-contact-whatsapp"
            >
              <MessageCircle size={20} />
              Chat with us on WhatsApp
              <ArrowUpRight size={17} />
            </a>
          )}
        </div>
      </section>

      {/* FLOATING MESSAGE BUTTON */}
      <button
        type="button"
        onClick={() => {
          setMessageOpen(!messageOpen);
          setFormMessage("");
        }}
        aria-label={messageOpen ? "Close message form" : "Open message form"}
        title="Send us a message"
        style={{
          position: "fixed",
          right: "25px",
          bottom: "25px",
          width: "62px",
          height: "62px",
          borderRadius: "50%",
          border: "none",
          background: "#087a50",
          color: "#ffffff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          zIndex: 1001,
          boxShadow: "0 5px 20px rgba(0,0,0,0.22)"
        }}
      >
        {messageOpen ? <X size={27} /> : <MessageCircle size={29} />}
      </button>

      {/* FLOATING MESSAGE POPUP */}
      {messageOpen && (
        <div
          style={{
            position: "fixed",
            right: "25px",
            bottom: "100px",
            width: "min(380px, calc(100vw - 32px))",
            maxHeight: "min(570px, calc(100vh - 130px))",
            overflowY: "auto",
            background: "#ffffff",
            borderRadius: "14px",
            boxShadow: "0 8px 35px rgba(0,0,0,0.2)",
            zIndex: 1000,
            boxSizing: "border-box"
          }}
        >
          {/* POPUP HEADER */}
          <div
            style={{
              background: "#087a50",
              color: "#ffffff",
              padding: "17px 20px",
              borderRadius: "14px 14px 0 0",
              display: "flex",
              alignItems: "center",
              gap: "12px"
            }}
          >
            <MessageCircle size={25} />

            <div>
              <strong style={{ fontSize: "16px" }}>
                Message MASFA
              </strong>
              <div style={{ fontSize: "12px", opacity: 0.9 }}>
                We're happy to hear from you
              </div>
            </div>
          </div>

          {/* POPUP FORM */}
          <div style={{ padding: "20px" }}>
            <p style={{ fontSize: "13px", color: "#64748b", marginTop: 0 }}>
              Send us a message. No account is required.
            </p>

            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: "12px" }}>
                <label htmlFor="visitor-name">Your name *</label>
                <input
                  id="visitor-name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your name"
                  maxLength={150}
                  required
                  style={inputStyle}
                />
              </div>

              <div style={{ marginBottom: "12px" }}>
                <label htmlFor="visitor-email">Email address</label>
                <input
                  id="visitor-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Enter your email"
                  maxLength={150}
                  style={inputStyle}
                />
              </div>

              <div style={{ marginBottom: "12px" }}>
                <label htmlFor="visitor-phone">Phone number</label>
                <input
                  id="visitor-phone"
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Enter your phone number"
                  maxLength={30}
                  style={inputStyle}
                />
              </div>

              <div style={{ marginBottom: "14px" }}>
                <label htmlFor="visitor-message">Your message *</label>
                <textarea
                  id="visitor-message"
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  placeholder="How can we help you?"
                  rows={4}
                  maxLength={10000}
                  required
                  style={{
                    ...inputStyle,
                    resize: "vertical"
                  }}
                />
              </div>

              {formMessage && (
                <p
                  role="status"
                  style={{
                    color: formError ? "#b91c1c" : "#087a50",
                    fontSize: "13px",
                    fontWeight: "600"
                  }}
                >
                  {formMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={sending}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "9px",
                  padding: "12px",
                  border: "none",
                  borderRadius: "8px",
                  background: "#087a50",
                  color: "#ffffff",
                  fontSize: "15px",
                  fontWeight: "600",
                  cursor: sending ? "not-allowed" : "pointer",
                  opacity: sending ? 0.7 : 1
                }}
              >
                <Send size={17} />
                {sending ? "Sending..." : "Send Message"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="masfa-footer">
        <div className="masfa-logo">
          <GraduationCap size={25} />
          <strong>MASFA SKILLS ACADEMY</strong>
        </div>

        <p>
          © {new Date().getFullYear()} MASFA Skills Academy.
          All rights reserved.
        </p>
      </footer>

    </main>
  );
}

export default Home;
