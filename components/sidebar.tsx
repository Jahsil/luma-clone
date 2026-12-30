"use client";
import {
  BarChart3,
  CalendarDays,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  ScanLine,
  Settings,
  Users,
} from "lucide-react";
import { User } from "@/components/login";

export function Sidebar({
  active,
  onNavigate,
  onSignOut,
  user,
}: {
  active: string;
  onNavigate: (name: string) => void;
  onSignOut: () => void;
  user: User;
}) {
  const items = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Attendees", icon: Users },
    { name: "Check-in", icon: ScanLine },
    { name: "Events", icon: CalendarDays },
    { name: "Analytics", icon: BarChart3 },
  ];
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">G</span>
        <span>
          <strong>GW OSPO</strong>
          <small>Luma events</small>
        </span>
      </div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>
        {items.map(({ name, icon: Icon }) => (
          <button
            key={name}
            className={active === name ? "nav-item active" : "nav-item"}
            onClick={() => onNavigate(name)}
          >
            <Icon size={18} /> <span>{name}</span>
            {name === "Check-in" && <span className="nav-badge">LIVE</span>}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <button
          className={active === "Settings" ? "nav-item active" : "nav-item"}
          onClick={() => onNavigate("Settings")}
        >
          <Settings size={18} /> <span>Settings</span>
        </button>
        <button
          className={active === "Help center" ? "nav-item active" : "nav-item"}
          onClick={() => onNavigate("Help center")}
        >
          <HelpCircle size={18} /> <span>Help center</span>
        </button>
        <button className="nav-item" onClick={onSignOut}>
          <LogOut size={18} /> <span>Sign out</span>
        </button>
        <div className="powered">
          <span className="powered-dot" />{" "}
          <span>
            Signed in as <strong>{user.email}</strong>
          </span>
        </div>
      </div>
    </aside>
  );
}
