"use client";

import { useMemo, useState } from "react";

import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Download,
  HelpCircle,
  MapPin,
  Plus,
  ScanLine,
  Search,
  Settings,
  Users,
} from "lucide-react";
import { Attendee, EventItem } from "@/lib/types";
import { ManualCheckIn } from "@/components/manual-checkin";
import { User } from "@/components/login";

function CheckInPage({
  attendees,
  token,
  checkedIn,
  onScan,
  onScanned,
  onPass,
  onToast,
}: {
  attendees: Attendee[];
  token: string;
  checkedIn: number;
  onScan: () => void;
  onScanned: (attendee: Attendee) => void;
  onPass: (person: Attendee) => void;
  onToast: (message: string) => void;
}) {
  const [search, setSearch] = useState("");
  const checkedInAttendees = useMemo(
    () =>
      attendees.filter(
        (person) =>
          person.status === "checked-in" &&
          `${person.name} ${person.email} ${person.organization}`
            .toLowerCase()
            .includes(search.toLowerCase()),
      ),
    [attendees, search],
  );

  return (
    <section className="page-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">LIVE EVENT</p>
          <h1>Check-in desk</h1>
          <p className="subheading">Scan attendee QR passes as they arrive.</p>
        </div>
        <span className="desk-status">
          <span /> Desk online
        </span>
      </div>
      <div className="checkin-layout">
        <div className="panel checkin-card">
          <div className="checkin-icon">
            <ScanLine size={26} />
          </div>
          <h2>Ready to scan</h2>
          <p>
            Use the camera to read an attendee&apos;s QR code. Their pass will
            be checked in immediately.
          </p>
          <button className="button primary" onClick={onScan}>
            <ScanLine size={16} /> Open camera scanner
          </button>
          <small>
            Camera access is requested only when you open the scanner.
          </small>
          <ManualCheckIn
            attendees={attendees}
            token={token}
            onScanned={onScanned}
            onError={onToast}
          />
        </div>
        <div className="panel checkin-summary">
          <p className="eyebrow">TODAY&apos;S PROGRESS</p>
          <strong>
            {checkedIn}
            <em> / {attendees.length}</em>
          </strong>
          <span>attendees checked in</span>
          <div className="progress">
            <i
              style={{
                width: `${Math.round((checkedIn / Math.max(attendees.length, 1)) * 100)}%`,
              }}
            />
          </div>
          <button
            className="text-button"
            onClick={() => onToast("Showing recent check-ins")}
          >
            View recent check-ins <ArrowRight size={14} />
          </button>
        </div>
      </div>
      <div className="panel checked-in-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">ARRIVALS</p>
            <h3>Checked-in attendees</h3>
          </div>
          <span className="status-pill checked-in">
            {checkedInAttendees.length} checked in
          </span>
        </div>
        <div className="search-box">
          <Search size={17} />
          <input
            aria-label="Search checked-in attendees"
            placeholder="Search by name, email, or organization"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="checked-in-list">
          {checkedInAttendees.length ? (
            checkedInAttendees.map((person) => (
              <button
                className="table-row"
                key={person.id}
                onClick={() => onPass(person)}
              >
                <span className="person-avatar">
                  {person.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </span>
                <span className="person-info">
                  <strong>{person.name}</strong>
                  <small>
                    {person.organization} ·{" "}
                    {person.checked_in_at || "Checked in"}
                  </small>
                </span>
                <span className="status-pill checked-in">Checked in</span>
                <ArrowRight size={15} />
              </button>
            ))
          ) : (
            <p className="empty-state">
              No checked-in attendees match your search.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export function WorkspacePage({
  active,
  user,
  attendees,
  events,
  token,
  onRegister,
  onScan,
  onScanned,
  onPass,
  onExport,
  onToast,
}: {
  active: string;
  user: User;
  attendees: Attendee[];
  events: EventItem[];
  token: string;
  onRegister: () => void;
  onScan: () => void;
  onScanned: (attendee: Attendee) => void;
  onPass: (person: Attendee) => void;
  onExport: () => void;
  onToast: (message: string) => void;
}) {
  const checkedIn = attendees.filter((a) => a.status === "checked-in").length;
  if (active === "Check-in")
    return (
      <CheckInPage
        attendees={attendees}
        token={token}
        checkedIn={checkedIn}
        onScan={onScan}
        onScanned={onScanned}
        onPass={onPass}
        onToast={onToast}
      />
    );
  if (active === "Attendees")
    return (
      <section className="page-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">WORKSPACE</p>
            <h1>Attendees</h1>
            <p className="subheading">
              Everyone registered for your upcoming events.
            </p>
          </div>
          <button className="button primary" onClick={onRegister}>
            <Plus size={17} /> Register attendee
          </button>
        </div>
        <div className="panel table-panel">
          <div className="table-toolbar">
            <strong>{attendees.length} attendees</strong>
            <button className="button outline" onClick={onExport}>
              <Download size={15} /> Export CSV
            </button>
          </div>
          <div className="attendee-table">
            {attendees.map((person) => (
              <button
                className="table-row"
                key={person.id}
                onClick={() => onPass(person)}
              >
                <span className="person-avatar">
                  {person.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </span>
                <span className="person-info">
                  <strong>{person.name}</strong>
                  <small>{person.email}</small>
                </span>
                <span className="org-col">{person.organization}</span>
                <span className={`status-pill ${person.status}`}>
                  {person.status === "checked-in" ? "Checked in" : "Registered"}
                </span>
                <ArrowRight size={15} />
              </button>
            ))}
          </div>
        </div>
      </section>
    );
  if (active === "Check-in")
    return (
      <section className="page-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">LIVE EVENT</p>
            <h1>Check-in desk</h1>
            <p className="subheading">
              Scan attendee QR passes as they arrive.
            </p>
          </div>
          <span className="desk-status">
            <span /> Desk online
          </span>
        </div>
        <div className="checkin-layout">
          <div className="panel checkin-card">
            <div className="checkin-icon">
              <ScanLine size={26} />
            </div>
            <h2>Ready to scan</h2>
            <p>
              Use the camera to read an attendee&apos;s QR code. Their pass will
              be checked in immediately.
            </p>
            <button className="button primary" onClick={onScan}>
              <ScanLine size={16} /> Open camera scanner
            </button>
            <small>
              Camera access is requested only when you open the scanner.
            </small>
            <ManualCheckIn
              attendees={attendees}
              token={token}
              onScanned={onScanned}
              onError={onToast}
            />
          </div>
          <div className="panel checkin-summary">
            <p className="eyebrow">TODAY&apos;S PROGRESS</p>
            <strong>
              {checkedIn}
              <em> / {attendees.length}</em>
            </strong>
            <span>attendees checked in</span>
            <div className="progress">
              <i
                style={{
                  width: `${Math.round((checkedIn / Math.max(attendees.length, 1)) * 100)}%`,
                }}
              />
            </div>
            <button
              className="text-button"
              onClick={() => onToast("Showing recent check-ins")}
            >
              View recent check-ins <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </section>
    );
  if (active === "Events")
    return (
      <section className="page-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">WORKSPACE</p>
            <h1>Events</h1>
            <p className="subheading">Plan and manage your OSPO gatherings.</p>
          </div>
          <button
            className="button primary"
            onClick={() =>
              onToast("Event creation is ready for your next event")
            }
          >
            <Plus size={17} /> Create event
          </button>
        </div>
        <div className="event-cards">
          {events.map((event) => (
            <div className="panel event-card" key={event.id}>
              <div className={`event-card-bar ${event.color}`} />
              <div className="event-card-content">
                <div className="event-card-top">
                  <span className="status-pill checked-in">Published</span>
                  <button
                    className="dots"
                    onClick={() => onToast(`${event.name} options opened`)}
                  >
                    •••
                  </button>
                </div>
                <h2>{event.name}</h2>
                <p>
                  <CalendarDays size={14} /> {event.date} · {event.time}
                </p>
                <p>
                  <MapPin size={14} /> {event.location}
                </p>
                <div className="event-card-bottom">
                  <strong>
                    {event.attendees}
                    <small> / {event.capacity} spots</small>
                  </strong>
                  <button
                    className="text-button"
                    onClick={() => onToast(`Opening ${event.name}`)}
                  >
                    Manage event <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  if (active === "Analytics")
    return (
      <section className="page-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">INSIGHTS</p>
            <h1>Analytics</h1>
            <p className="subheading">
              A quick read on your event performance.
            </p>
          </div>
          <button className="button outline" onClick={onExport}>
            <Download size={15} /> Download report
          </button>
        </div>
        <div className="analytics-grid">
          <div className="panel analytics-number">
            <BarChart3 size={20} />
            <small>Attendance rate</small>
            <strong>
              {Math.round((checkedIn / Math.max(attendees.length, 1)) * 100)}%
            </strong>
            <span>for Open Source Summit</span>
          </div>
          <div className="panel analytics-number">
            <Users size={20} />
            <small>Registrations</small>
            <strong>{attendees.length}</strong>
            <span>total attendees</span>
          </div>
          <div className="panel analytics-number">
            <CheckCircle2 size={20} />
            <small>Checked in</small>
            <strong>{checkedIn}</strong>
            <span>confirmed arrivals</span>
          </div>
          <div className="panel chart-panel">
            <p className="eyebrow">CHECK-IN ACTIVITY</p>
            <h3>Arrivals by hour</h3>
            <div className="fake-chart">
              {[35, 52, 78, 64, 88, 46, 22].map((height, index) => (
                <div key={index}>
                  <i style={{ height: `${height}%` }} />
                  <small>{index + 8}:00</small>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  if (active === "Settings")
    return (
      <section className="page-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">WORKSPACE</p>
            <h1>Settings</h1>
            <p className="subheading">
              Your workspace, personalized for {user.name}.
            </p>
          </div>
        </div>
        <div className="panel settings-card">
          <div className="settings-icon">
            <Settings size={20} />
          </div>
          <div>
            <h2>{user.name}&apos;s GW OSPO workspace</h2>
            <p>
              George Washington University · {user.role} · {user.email}
            </p>
          </div>
          <button
            className="button outline"
            onClick={() => onToast("Workspace settings saved")}
          >
            Save changes
          </button>
        </div>
        <div className="panel settings-row">
          <div>
            <strong>Camera scanning</strong>
            <small>Allow staff to use the device camera for QR check-in.</small>
          </div>
          <span
            className="toggle on"
            onClick={() => onToast("Camera scanning is enabled")}
          >
            <i />
          </span>
        </div>
      </section>
    );
  return (
    <section className="page-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">SUPPORT</p>
          <h1>Help center</h1>
          <p className="subheading">
            Quick answers for running a smooth check-in desk.
          </p>
        </div>
      </div>
      <div className="help-grid">
        <div className="panel help-card">
          <ScanLine size={22} />
          <h2>How do I scan a pass?</h2>
          <p>
            Open Check-in from the sidebar, choose Open camera scanner, and
            allow camera access. QR codes are read in your browser.
          </p>
          <button className="text-button" onClick={onScan}>
            Open scanner <ArrowRight size={14} />
          </button>
        </div>
        <div className="panel help-card">
          <Users size={22} />
          <h2>How do I register someone?</h2>
          <p>
            Create an attendee from any page using Register attendee. Their
            digital pass is generated instantly.
          </p>
          <button className="text-button" onClick={onRegister}>
            Register attendee <ArrowRight size={14} />
          </button>
        </div>
        <div className="panel help-card">
          <HelpCircle size={22} />
          <h2>Need more help?</h2>
          <p>
            Contact the OSPO event team for help with events, access, or your
            check-in setup.
          </p>
          <button
            className="text-button"
            onClick={() => onToast("Email support@ospo.gwu.edu for help")}
          >
            Contact support <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </section>
  );
}
