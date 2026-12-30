"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  MapPin,
  Plus,
  ScanLine,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Sidebar } from "@/components/sidebar";
import { Modal } from "@/components/modal";
import { Scanner } from "@/components/scanner";
import { Login, User } from "@/components/login";
import { WorkspacePage } from "@/components/workspace-page";
import { Attendee, EventItem } from "@/lib/types";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8010";
const demoAttendees: Attendee[] = [
  {
    id: "1",
    name: "Maya Thompson",
    email: "maya.t@gwu.edu",
    organization: "GW Student",
    event: "Open Source Summit",
    code: "GW-OSPO-9F2K7L",
    status: "checked-in",
    registered_at: "Today, 8:42 AM",
    checked_in_at: "Today, 9:16 AM",
  },
  {
    id: "2",
    name: "Jordan Lee",
    email: "jordan.lee@github.com",
    organization: "GitHub",
    event: "Open Source Summit",
    code: "GW-OSPO-4D8Q1M",
    status: "registered",
    registered_at: "Today, 8:38 AM",
  },
  {
    id: "3",
    name: "Samira Patel",
    email: "samira.patel@gwu.edu",
    organization: "GW School of Engineering",
    event: "Open Source Summit",
    code: "GW-OSPO-7A3N6P",
    status: "registered",
    registered_at: "Today, 8:21 AM",
  },
  {
    id: "4",
    name: "Chris Morgan",
    email: "chris@opensource.org",
    organization: "Open Source Initiative",
    event: "Open Source Summit",
    code: "GW-OSPO-2C5V9X",
    status: "checked-in",
    registered_at: "Yesterday, 6:11 PM",
    checked_in_at: "Today, 9:02 AM",
  },
];
const events: EventItem[] = [
  {
    id: "open-source-summit",
    name: "Open Source Summit",
    date: "Thu, Apr 24, 2025",
    time: "9:00 AM — 4:30 PM",
    location: "Innovation Hall, Arlington",
    attendees: 184,
    capacity: 240,
    color: "coral",
  },
  {
    id: "maintainer-meetup",
    name: "Maintainer Meetup",
    date: "Tue, May 13, 2025",
    time: "5:30 PM — 8:00 PM",
    location: "Gelman Library, 6th floor",
    attendees: 62,
    capacity: 90,
    color: "blue",
  },
  {
    id: "community-lab",
    name: "Community Lab: Git & GitHub",
    date: "Sat, Jun 07, 2025",
    time: "11:00 AM — 2:00 PM",
    location: "Science & Engineering Hall",
    attendees: 28,
    capacity: 40,
    color: "gold",
  },
];

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || "there";
}
function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "GW"
  );
}
function organizationFromEmail(email: string) {
  const domain = email.split("@")[1]?.split(".")[0];
  return domain ? domain.toUpperCase() : "GW OSPO";
}

export default function Home() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [token, setToken] = useState("");
  const [active, setActive] = useState("Overview");
  const [attendees, setAttendees] = useState<Attendee[]>(demoAttendees);
  const [showRegistration, setShowRegistration] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [showPass, setShowPass] = useState<Attendee | null>(null);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  useEffect(() => {
    const authHash = window.location.hash.match(/auth_token=([^&]+)/)?.[1];
    if (authHash) {
      window.history.replaceState(null, "", window.location.pathname);
      fetch(`${API}/api/auth/me`, {
        headers: { Authorization: `Bearer ${decodeURIComponent(authHash)}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((signedInUser) => {
          if (signedInUser) {
            signIn(decodeURIComponent(authHash), signedInUser);
          } else setUser(null);
        })
        .catch(() => setUser(null));
      return;
    }
    try {
      const savedToken = window.localStorage.getItem("gw-ospo-token");
      const savedUser = window.localStorage.getItem("gw-ospo-user");
      if (savedToken && savedUser) {
        const parsedUser = JSON.parse(savedUser) as User;
        if (parsedUser?.email && parsedUser?.name) {
          setToken(savedToken);
          setUser(parsedUser);
          return;
        }
      }
    } catch {
      window.localStorage.removeItem("gw-ospo-token");
      window.localStorage.removeItem("gw-ospo-user");
    }
    setUser(null);
  }, []);
  useEffect(() => {
    if (!token) return;
    fetch(`${API}/api/attendees?event_id=all`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (r) => {
        if (r.status === 401) {
          window.localStorage.removeItem("gw-ospo-token");
          window.localStorage.removeItem("gw-ospo-user");
          setToken("");
          setUser(null);
          return null;
        }
        return r.ok ? r.json() : null;
      })
      .then((data) => data?.length && setAttendees(data))
      .catch(() => undefined);
  }, [token]);
  function signIn(newToken: string, newUser: User) {
    setToken(newToken);
    setUser(newUser);
    window.localStorage.setItem("gw-ospo-token", newToken);
    window.localStorage.setItem("gw-ospo-user", JSON.stringify(newUser));
  }
  function signOut() {
    if (token !== "demo-token")
      fetch(`${API}/api/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => undefined);
    window.localStorage.removeItem("gw-ospo-token");
    window.localStorage.removeItem("gw-ospo-user");
    setToken("");
    setUser(null);
  }
  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  }
  function onRegistered(attendee: Attendee) {
    setAttendees((current) => [attendee, ...current]);
    setShowRegistration(false);
    setShowPass(attendee);
    notify("Registration complete — pass created");
  }
  function onScanned(attendee: Attendee) {
    setAttendees((current) =>
      current.map((a) => (String(a.id) === String(attendee.id) ? attendee : a)),
    );
    setShowScanner(false);
    setShowPass(attendee);
    notify(`${attendee.name} checked in successfully`);
  }

  function printBadge() {
    window.print();
  }
  function exportAttendees() {
    const csv = [
      "Name,Email,Organization,Status,Pass code",
      ...attendees.map((a) =>
        [a.name, a.email, a.organization, a.status, a.code]
          .map((value) => `"${value.replaceAll('"', '""')}"`)
          .join(","),
      ),
    ].join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = "gw-ospo-attendees.csv";
    link.click();
    URL.revokeObjectURL(link.href);
    notify("CSV export downloaded");
  }
  const filtered = useMemo(
    () =>
      attendees.filter((a) =>
        `${a.name} ${a.email} ${a.organization}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [attendees, search],
  );
  if (user === undefined)
    return (
      <div className="loading-screen">
        <span className="brand-mark">G</span> Loading workspace…
      </div>
    );
  if (!user) return <Login api={API} onLogin={signIn} />;
  const checkedIn = attendees.filter((a) => a.status === "checked-in").length;
  const shellProps = {
    token,
    onRegister: () => setShowRegistration(true),
    onScan: () => setShowScanner(true),
    onScanned,
    onPass: setShowPass,
    onExport: exportAttendees,
    onToast: notify,
  };
  return (
    <div className="app-shell">
      <Sidebar
        active={active}
        onNavigate={setActive}
        onSignOut={signOut}
        user={user}
      />
      <main className="main-content">
        <header className="topbar">
          <div className="mobile-brand">
            <span className="brand-mark small">G</span> GW OSPO
          </div>
          <div className="topbar-right">
            <div className="live-dot">
              <span /> Live system
            </div>
            <div className="avatar">{initials(user.name)}</div>
            <div className="user-copy">
              <strong>{user.name}</strong>
              <small>
                {user.role} · {organizationFromEmail(user.email)}
              </small>
            </div>
          </div>
        </header>
        {active !== "Overview" ? (
          <WorkspacePage
            active={active}
            user={user}
            attendees={attendees}
            events={events}
            {...shellProps}
          />
        ) : (
          <Overview
            user={user}
            attendees={attendees}
            filtered={filtered}
            search={search}
            onSearch={setSearch}
            checkedIn={checkedIn}
            events={events}
            onRegister={() => setShowRegistration(true)}
            onScan={() => setShowScanner(true)}
            onNavigate={setActive}
            onPass={setShowPass}
            onExport={exportAttendees}
          />
        )}
      </main>
      {showRegistration && (
        <RegistrationModal
          token={token}
          onClose={() => setShowRegistration(false)}
          onRegistered={onRegistered}
        />
      )}
      {showScanner && (
        <Modal
          title="Check in attendee"
          subtitle="Point the camera at their event pass"
          onClose={() => setShowScanner(false)}
        >
          <Scanner
            attendees={attendees}
            token={token}
            onScanned={onScanned}
            onError={notify}
          />
        </Modal>
      )}
      {showPass && (
        <Modal
          title="Event pass"
          subtitle="Show this code at the check-in desk"
          onClose={() => setShowPass(null)}
        >
          <div className="pass-modal">
            <div className="pass-event">
              <span className="brand-mark">G</span>
              <div>
                <strong>GW OSPO</strong>
                <small>Open Source Summit</small>
              </div>
            </div>
            <div className="pass-name">
              <small>ATTENDEE</small>
              <h2>{showPass.name}</h2>
              <p>{showPass.organization}</p>
            </div>
            <div className="qr-wrap">
              <QRCodeSVG
                value={showPass.code}
                size={178}
                bgColor="#ffffff"
                fgColor="#17243c"
                level="M"
              />
              <code>{showPass.code}</code>
            </div>
            <div className="pass-footer">
              <span>Keep this pass handy</span>
              <span className={`status-pill ${showPass.status}`}>
                {showPass.status === "checked-in"
                  ? "Checked in"
                  : "Ready to check in"}
              </span>
            </div>
            <button className="button primary print-badge-button" onClick={printBadge}>
              Print badge
            </button>
          </div>
        </Modal>
      )}
      {toast && (
        <div className="toast">
          <CheckCircle2 size={17} /> {toast}
        </div>
      )}
    </div>
  );
}

function Overview({
  user,
  attendees,
  filtered,
  search,
  onSearch,
  checkedIn,
  events,
  onRegister,
  onScan,
  onNavigate,
  onPass,
  onExport,
}: {
  user: User;
  attendees: Attendee[];
  filtered: Attendee[];
  search: string;
  onSearch: (value: string) => void;
  checkedIn: number;
  events: EventItem[];
  onRegister: () => void;
  onScan: () => void;
  onNavigate: (page: string) => void;
  onPass: (attendee: Attendee) => void;
  onExport: () => void;
}) {
  return (
    <div className="page-wrap">
      <div className="page-heading">
        <div>
          <p className="eyebrow">THURSDAY, APRIL 24, 2025</p>
          <h1>
            Good morning, {firstName(user.name)} <span>✦</span>
          </h1>
          <p className="subheading">
            Here&apos;s what&apos;s happening at GW OSPO today,{" "}
            {firstName(user.name)}.
          </p>
        </div>
        <button className="button primary" onClick={onRegister}>
          <Plus size={17} /> Register attendee
        </button>
      </div>
      <section className="hero-card">
        <div className="hero-copy">
          <div className="event-kicker">
            <span className="event-dot" /> LIVE EVENT
          </div>
          <h2>Open Source Summit</h2>
          <p>
            Connecting builders, maintainers, and open source advocates across
            GW and beyond.
          </p>
          <div className="hero-meta">
            <span>
              <CalendarDays size={15} /> Apr 24, 2025
            </span>
            <span>
              <Clock3 size={15} /> 9:00 AM — 4:30 PM
            </span>
            <span>
              <MapPin size={15} /> Innovation Hall
            </span>
          </div>
        </div>
        <div className="hero-stat">
          <div className="stat-circle">
            <strong>
              {Math.round((checkedIn / Math.max(attendees.length, 1)) * 100)}%
            </strong>
            <small>checked in</small>
          </div>
          <div>
            <strong>
              {checkedIn} <em>/ {attendees.length}</em>
            </strong>
            <small>attendees checked in</small>
          </div>
        </div>
      </section>
      <div className="stat-grid">
        <div className="metric-card">
          <div className="metric-icon blue-bg">
            <Users size={19} />
          </div>
          <div>
            <small>Total registered</small>
            <strong>{attendees.length}</strong>
            <span className="trend">
              ↑ 12% <i>vs. last event</i>
            </span>
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-icon green-bg">
            <CheckCircle2 size={19} />
          </div>
          <div>
            <small>Checked in</small>
            <strong>{checkedIn}</strong>
            <span className="trend green-text">
              ↑ 8% <i>in the last hour</i>
            </span>
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-icon gold-bg">
            <ShieldCheck size={19} />
          </div>
          <div>
            <small>Check-in rate</small>
            <strong>
              {Math.round((checkedIn / Math.max(attendees.length, 1)) * 100)}%
            </strong>
            <span className="trend muted">
              Peak time <i>9:00 — 10:00 AM</i>
            </span>
          </div>
        </div>
        <button className="metric-card action-card" onClick={onScan}>
          <div className="metric-icon coral-bg">
            <ScanLine size={19} />
          </div>
          <div>
            <strong>Scan a pass</strong>
            <small>Use camera to check someone in</small>
          </div>
          <ArrowRight size={18} />
        </button>
      </div>
      <section className="content-grid">
        <div className="panel attendees-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">ATTENDEE ACTIVITY</p>
              <h3>Recent registrations</h3>
            </div>
            <button
              className="text-button"
              onClick={() => onNavigate("Attendees")}
            >
              View all <ArrowRight size={14} />
            </button>
          </div>
          <div className="search-box">
            <Search size={17} />
            <input
              placeholder="Search attendees"
              value={search}
              onChange={(e) => onSearch(e.target.value)}
            />
          </div>
          <div className="attendee-list">
            {filtered.slice(0, 4).map((person) => (
              <div className="attendee-row" key={person.id}>
                <div className="person-avatar">
                  {person.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </div>
                <div className="person-info">
                  <strong>{person.name}</strong>
                  <small>{person.organization}</small>
                </div>
                <span className={`status-pill ${person.status}`}>
                  {person.status === "checked-in" ? "Checked in" : "Registered"}
                </span>
                <button className="dots" onClick={() => onPass(person)}>
                  •••
                </button>
              </div>
            ))}
          </div>
        </div>
        <div className="panel events-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">UP NEXT</p>
              <h3>Upcoming events</h3>
            </div>
            <button
              className="icon-button"
              onClick={() => onNavigate("Events")}
            >
              <Plus size={17} />
            </button>
          </div>
          {events.map((event) => (
            <button
              className="event-row"
              key={event.id}
              onClick={() => onNavigate("Events")}
            >
              <div className={`event-bar ${event.color}`} />
              <div className="event-info">
                <strong>{event.name}</strong>
                <small>
                  {event.date} · {event.time}
                </small>
                <small>
                  <MapPin size={12} /> {event.location}
                </small>
              </div>
              <span className="event-count">
                {event.attendees}
                <small>/{event.capacity}</small>
              </span>
            </button>
          ))}
        </div>
      </section>
      <section className="quick-actions">
        <div>
          <p className="eyebrow">QUICK ACTIONS</p>
          <h3>Keep things moving</h3>
        </div>
        <div className="quick-grid">
          <button onClick={onScan}>
            <span className="quick-icon coral-bg">
              <ScanLine size={20} />
            </span>
            <span>
              <strong>Check in attendee</strong>
              <small>Scan their event pass</small>
            </span>
            <ArrowRight size={16} />
          </button>
          <button onClick={onRegister}>
            <span className="quick-icon blue-bg">
              <Plus size={20} />
            </span>
            <span>
              <strong>Register someone</strong>
              <small>Create a new event pass</small>
            </span>
            <ArrowRight size={16} />
          </button>
          <button onClick={onExport}>
            <span className="quick-icon gold-bg">
              <Download size={20} />
            </span>
            <span>
              <strong>Export attendee list</strong>
              <small>Download a CSV file</small>
            </span>
            <ArrowRight size={16} />
          </button>
        </div>
      </section>
    </div>
  );
}

function RegistrationModal({
  token,
  onClose,
  onRegistered,
}: {
  token: string;
  onClose: () => void;
  onRegistered: (attendee: Attendee) => void;
}) {
  const [form, setForm] = useState({ name: "", email: "", organization: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const r = await fetch(`${API}/api/attendees`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...form, event_id: "open-source-summit" }),
      });
      if (!r.ok)
        throw new Error(
          (await r.json().catch(() => null))?.detail ||
            "Unable to register attendee",
        );
      onRegistered(await r.json());
    } catch (error) {
      if (token === "demo-token")
        onRegistered({
          id: String(Date.now()),
          ...form,
          event: "Open Source Summit",
          code: `GW-OSPO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          status: "registered",
          registered_at: "Just now",
        });
      else
        setError(
          error instanceof Error
            ? error.message
            : "Unable to register attendee",
        );
    } finally {
      setLoading(false);
    }
  }
  return (
    <Modal
      title="Register attendee"
      subtitle="Create a digital event pass in seconds"
      onClose={onClose}
    >
      <form className="registration-form" onSubmit={submit}>
        <label>
          Full name
          <input
            required
            placeholder="e.g. Taylor Kim"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </label>
        <label>
          Email address
          <input
            required
            type="email"
            placeholder="name@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>
        <label>
          Organization or school
          <input
            required
            placeholder="e.g. GW School of Engineering"
            value={form.organization}
            onChange={(e) => setForm({ ...form, organization: e.target.value })}
          />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button className="button primary full" disabled={loading}>
          {loading ? "Creating pass…" : "Create event pass"}
          <ArrowRight size={16} />
        </button>
      </form>
    </Modal>
  );
}
