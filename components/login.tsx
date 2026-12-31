"use client";

import { useEffect, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";

export type User = { name: string; email: string; role: string };

export function Login({
  api,
}: {
  onLogin: (token: string, user: User) => void;
  api: string;
}) {
  const googleButton = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("auth_error") || "";
  });
  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId) {
      setError("Google sign-in needs NEXT_PUBLIC_GOOGLE_CLIENT_ID configured.");
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      const google = (
        window as Window & {
          google?: {
            accounts: {
              id: {
                initialize: (options: object) => void;
                renderButton: (element: HTMLElement, options: object) => void;
              };
            };
          };
        }
      ).google;
      if (!google || !googleButton.current) {
        setError("Google sign-in could not load.");
        return;
      }
      google.accounts.id.initialize({
        client_id: clientId,
        ux_mode: "redirect",
        login_uri: `${api}/api/auth/google/callback`,
        auto_select: false,
      });
      google.accounts.id.renderButton(googleButton.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: 340,
      });
    };
    script.onerror = () =>
      setError("Google sign-in could not load. Check your connection.");
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [api]);
  return (
    <main className="auth-shell">
      <div className="auth-panel">
        <div className="auth-brand">
          <span className="brand-mark">G</span>
          <span>
            <strong>GW OSPO</strong>
            <small>Luma events</small>
          </span>
        </div>
        <div className="auth-copy">
          <p className="eyebrow">EVENT OPERATIONS</p>
          <h1>Welcome back.</h1>
          <p>
            Sign in with your GW Google account to manage registrations and
            welcome your open source community.
          </p>
        </div>
        <div className="google-login">
          <div ref={googleButton} />
          <div className="google-loading">
            <ShieldCheck size={15} /> Secure Google sign-in · same tab
          </div>
        </div>
        {error && <p className="form-error auth-error">{error}</p>}
        <p className="auth-hint">
          Your Google account is only used to verify your identity.
        </p>
        <a className="public-registration-link" href="/register">
          Register for OSCON 2027 →
        </a>
      </div>
      <div className="auth-art">
        <div className="auth-circle" />
        <div className="auth-art-copy">
          <span>GW</span>
          <strong>
            Open source
            <br />
            starts here.
          </strong>
          <small>
            George Washington University
            <br />
            Open Source Program Office
          </small>
        </div>
      </div>
    </main>
  );
}
