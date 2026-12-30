"use client";

import { FormEvent, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import "./register.css";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8010";
type Registration = {
  name: string;
  email: string;
  organization: string;
  code: string;
  registered_at: string;
  email_sent?: boolean;
};

export default function RegisterPage() {
  const [form, setForm] = useState({ name: "", email: "", organization: "" });
  const [registration, setRegistration] = useState<Registration | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API}/api/public/registrations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, event_id: "oscon-2027" }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok)
        throw new Error(
          data?.detail || "We could not complete your registration.",
        );
      setRegistration(data);
    } catch (submissionError) {
      setError(
        submissionError instanceof TypeError
          ? "Registration service is temporarily unavailable. Please try again in a moment."
          : submissionError instanceof Error
            ? submissionError.message
            : "We could not complete your registration.",
      );
    } finally {
      setLoading(false);
    }
  }

  function downloadPass() {
    if (!registration) return;
    const svg = document.querySelector(
      ".registration-qr svg",
    ) as SVGElement | null;
    if (!svg) return;
    const source = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `oscon-2027-${registration.code}.svg`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <main className="registration-shell">
      <header className="registration-nav">
        <a href="/" className="registration-brand">
          <span className="brand-mark">G</span>
          <span>
            <strong>GW OSPO</strong>
            <small>OSCON 2027</small>
          </span>
        </a>
        <span className="registration-nav-note">
          Open Source Program Office
        </span>
      </header>
      <section className="registration-content">
        <div className="registration-intro">
          <p className="eyebrow">GEORGE WASHINGTON UNIVERSITY</p>
          <h1>Join OSCON 2027.</h1>
          <p>
            Register for the GW OSPO open source community event. Your digital
            pass will be ready as soon as you finish.
          </p>
          <div className="registration-details">
            <span>
              <CheckCircle2 size={17} /> Free community registration
            </span>
            <span>
              <ShieldCheck size={17} /> Secure event check-in
            </span>
          </div>
        </div>
        {registration ? (
          <div className="registration-card success-card">
            <div className="success-icon">
              <CheckCircle2 size={24} />
            </div>
            <p className="eyebrow">YOU&apos;RE REGISTERED</p>
            <h2>See you at OSCON 2027, {registration.name.split(" ")[0]}.</h2>
            <p className="registration-muted">
              Show this QR pass at the check-in desk when you arrive.
            </p>
            <p className={`email-status ${registration.email_sent ? "sent" : "pending"}`}>
              {registration.email_sent
                ? "A copy of your QR pass was emailed to you."
                : "Your pass is ready. Email delivery will be enabled by the event team."}
            </p>
            <div className="registration-qr">
              <QRCodeSVG
                value={registration.code}
                size={210}
                bgColor="#ffffff"
                fgColor="#17243c"
                level="M"
              />
              <code>{registration.code}</code>
            </div>
            <div className="registration-pass-meta">
              <span>
                <strong>{registration.name}</strong>
                <small>{registration.organization}</small>
              </span>
              <span>
                <strong>OSCON 2027</strong>
                <small>GW OSPO</small>
              </span>
            </div>
            <div className="registration-actions">
              <button className="button primary" onClick={downloadPass}>
                <Download size={16} /> Download QR pass
              </button>
              <a
                className="button outline"
                href={`mailto:${registration.email}?subject=Your%20OSCON%202027%20QR%20pass&body=Your%20OSCON%202027%20pass%20code%20is%20${registration.code}`}
              >
                <Mail size={16} /> Email pass
              </a>
            </div>
          </div>
        ) : (
          <form
            className="registration-card registration-form-public"
            onSubmit={submit}
          >
            <div className="registration-card-heading">
              <span className="registration-card-icon">OS</span>
              <div>
                <h2>Reserve your place</h2>
                <p>It takes less than a minute.</p>
              </div>
            </div>
            <label>
              Full name
              <input
                required
                autoComplete="name"
                placeholder="e.g. Taylor Kim"
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
              />
            </label>
            <label>
              Email address
              <input
                required
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={form.email}
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
              />
            </label>
            <label>
              Organization or school
              <input
                required
                autoComplete="organization"
                placeholder="e.g. GW School of Engineering"
                value={form.organization}
                onChange={(event) =>
                  setForm({ ...form, organization: event.target.value })
                }
              />
            </label>
            {error && <p className="form-error">{error}</p>}
            <button
              className="button primary registration-submit"
              disabled={loading}
            >
              {loading ? "Creating your pass…" : "Register for OSCON 2027"}
              <ArrowRight size={16} />
            </button>
            <small className="registration-privacy">
              Your information is used only for event registration and check-in.
            </small>
          </form>
        )}
      </section>
      <footer className="registration-footer">
        GW OSPO · Open Source Program Office · OSCON 2027
      </footer>
    </main>
  );
}
