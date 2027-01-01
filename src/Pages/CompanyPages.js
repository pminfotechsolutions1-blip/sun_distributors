import React, { useState } from "react";
import { Link } from "react-router-dom";
import "./CompanyPages.css";
import sceneHome from "../assets/scene-home.svg";
import sceneAbout from "../assets/scene-about.svg";
import sceneContact from "../assets/scene-contact.svg";
import certificate from "../assets/image.jpeg";

/* Public company pages: Home, About, Contact.
   Firm details below are taken from the Registrar of Firms certificate on /documents. */
const PHONE = "9182729720";
const EMAIL = "info@mysun.in";
const OFFICE = "F. No 101, 48-13-17, Sringar, Janakirama Street, Near RTC Complex, Visakhapatnam-16";
const MAP_QUERY = "RTC+Complex,+Visakhapatnam";
const TOPICS = ["General enquiry", "Firm documents", "Help with my account", "Complaint"];

const FIRM = [
  ["Firm name", "SUN DISTRIBUTORS"],
  ["Type", "Partnership firm (Indian Partnership Act, 1932)"],
  ["Registration No.", "889 of 2026"],
  ["Registered with", "Registrar of Firms, Visakhapatnam"],
  ["Registration date", "09/09/2026"],
  ["Principal place of business", "39-3-17, Flat No 101, Ground Floor, GVS Homes, Sector-3, Murali Nagar, Madhavadhara, Visakhapatnam, Andhra Pradesh"],
];

function Hero({ image, title, text, tall, children }) {
  return (
    <section className={`cp-hero${tall ? " tall" : ""}`} style={{ backgroundImage: `url("${image}")` }}>
      <div className="cp-wrap">
        <h1>{title}</h1>
        <p>{text}</p>
        {children && <div className="cp-actions">{children}</div>}
      </div>
    </section>
  );
}

function Facts({ rows }) {
  return (
    <dl className="cp-facts">
      {rows.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  );
}

function RegistrationNote() {
  return (
    <p className="cp-note">This is a partnership firm registration. It is not a SEBI or RBI approval of any investment.</p>
  );
}

function CertificatePhoto() {
  return (
    <Link to="/documents" className="cp-cert">
      <img src={certificate} alt="Acknowledgement of Registration of Firm for SUN Distributors" />
      <span>View all documents</span>
    </Link>
  );
}

export function Home() {
  return (
    <main className="cp">
      <Hero image={sceneHome} tall title="SUN Distributors" text="A registered partnership firm based in Visakhapatnam, Andhra Pradesh.">
        <Link className="cp-btn gold" to="/contact">Contact us</Link>
        <Link className="cp-btn ghost" to="/about">About the firm</Link>
      </Hero>

      <section className="cp-wrap cp-split">
        <CertificatePhoto />
        <div>
          <h2>Check our registration</h2>
          <p className="cp-lead">The firm is entered in the Register of Firms at Visakhapatnam. You can open the certificate and PAN card and read them in full.</p>
          <Facts rows={FIRM.slice(2, 5)} />
          <RegistrationNote />
        </div>
      </section>

      <section className="cp-band">
        <div className="cp-wrap">
          <div>
            <h2>Have a question?</h2>
            <p>Call or message +91 {PHONE}, or write to us with the contact form.</p>
          </div>
          <div className="cp-actions">
            <a className="cp-btn gold" href={`tel:+91${PHONE}`}>Call us</a>
            <Link className="cp-btn ghost" to="/contact">Open contact form</Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export function About() {
  return (
    <main className="cp">
      <Hero image={sceneAbout} title="About us" text="SUN Distributors is a partnership firm registered in Visakhapatnam in 2026." />
      <section className="cp-wrap cp-split wide-right">
        <CertificatePhoto />
        <div>
          <h2>Firm details</h2>
          <Facts rows={FIRM} />
          <RegistrationNote />
        </div>
      </section>
    </main>
  );
}

function EnquiryForm() {
  const [form, setForm] = useState({ name: "", phone: "", topic: TOPICS[0], message: "" });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("");

  const change = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((x) => ({ ...x, [name]: undefined }));
    setStatus("");
  };

  // There is no backend call: the enquiry opens in the visitor's own WhatsApp or email app.
  const submit = (e) => {
    e.preventDefault();
    const via = e.nativeEvent.submitter?.value === "email" ? "email" : "whatsapp";
    const digits = form.phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    const found = {};
    if (!form.name.trim()) found.name = "Enter your name.";
    if (!/^[6-9]\d{9}$/.test(digits)) found.phone = "Enter a 10-digit mobile number.";
    if (!form.message.trim()) found.message = "Write your message.";
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      setStatus("");
      e.currentTarget.elements[first].focus();
      return;
    }

    const text = `Name: ${form.name.trim()}\nPhone: ${digits}\nTopic: ${form.topic}\n\n${form.message.trim()}`;
    if (via === "email") {
      window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(form.topic)}&body=${encodeURIComponent(text)}`;
      setStatus("Your email app should open with the message ready. Press send there to finish.");
    } else {
      window.open(`https://wa.me/91${PHONE}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
      setStatus("WhatsApp should open with the message ready. Press send there to finish.");
    }
  };

  const field = (name) => ({
    id: `cp-${name}`, name, value: form[name], onChange: change,
    "aria-invalid": !!errors[name], "aria-describedby": errors[name] ? `cp-${name}-error` : undefined,
  });
  const error = (name) => errors[name] && <span className="cp-error" id={`cp-${name}-error`}>{errors[name]}</span>;

  return (
    <form className="cp-form" onSubmit={submit} noValidate>
      <h2>Send an enquiry</h2>
      <div className="cp-row">
        <div className="cp-field">
          <label htmlFor="cp-name">Your name</label>
          <input {...field("name")} type="text" autoComplete="name" maxLength={80} />
          {error("name")}
        </div>
        <div className="cp-field">
          <label htmlFor="cp-phone">Mobile number</label>
          <input {...field("phone")} type="tel" autoComplete="tel" maxLength={16} />
          {error("phone")}
        </div>
      </div>
      <div className="cp-field">
        <label htmlFor="cp-topic">Topic</label>
        <select {...field("topic")}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select>
      </div>
      <div className="cp-field">
        <label htmlFor="cp-message">Message</label>
        <textarea {...field("message")} rows={5} maxLength={1000} />
        {error("message")}
      </div>
      <div className="cp-actions">
        <button className="cp-btn navy" type="submit" value="whatsapp">Send on WhatsApp</button>
        <button className="cp-btn line" type="submit" value="email">Send by email</button>
      </div>
      <p className="cp-status" role="status">{status}</p>
    </form>
  );
}

export function Contact() {
  return (
    <main className="cp">
      <Hero image={sceneContact} title="Contact us" text="Call, message or email us, or visit our office in Visakhapatnam." />
      <section className="cp-wrap cp-contact">
        <EnquiryForm />
        <div className="cp-reach">
          <h2>Reach us directly</h2>
          <dl className="cp-facts stacked">
            <div><dt>Phone</dt><dd><a href={`tel:+91${PHONE}`}>+91 {PHONE}</a></dd></div>
            <div><dt>WhatsApp</dt><dd><a href={`https://wa.me/91${PHONE}`} target="_blank" rel="noopener noreferrer">+91 {PHONE}</a></dd></div>
            <div><dt>Email</dt><dd><a href={`mailto:${EMAIL}`}>{EMAIL}</a></dd></div>
            <div><dt>Office</dt><dd>{OFFICE}</dd></div>
          </dl>
        </div>
      </section>
      <section className="cp-wrap cp-map">
        <h2>Find the RTC Complex area</h2>
        <iframe title="Map of RTC Complex, Visakhapatnam" src={`https://www.google.com/maps?q=${MAP_QUERY}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        <a href={`https://www.google.com/maps/search/?api=1&query=${MAP_QUERY}`} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
      </section>
    </main>
  );
}
