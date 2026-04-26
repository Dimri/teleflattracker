import {
  Building2,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  List,
  TrendingUp,
} from "lucide-react";
import React, { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

const navItems = [
  { path: "/", label: "Overview", icon: LayoutDashboard },
  { path: "/listings", label: "Listings", icon: List },
  { path: "/analytics", label: "Analytics", icon: TrendingUp },
];

const Sidebar: React.FC = () => {
  const [expanded, setExpanded] = useState(true);
  const location = useLocation();

  return (
    <aside
      className={`sidebar ${expanded ? "sidebar-expanded" : "sidebar-collapsed"}`}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          padding: "1rem 0.75rem",
        }}
      >
        {/* Logo */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            padding: "0.5rem 0.75rem",
            marginBottom: "1.75rem",
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: "var(--radius-md)",
              background: "var(--accent-gradient)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Building2 size={20} color="white" />
          </div>
          {expanded && (
            <div style={{ overflow: "hidden" }}>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: "1rem",
                  color: "var(--text-primary)",
                  whiteSpace: "nowrap",
                }}
              >
                FlatTracker
              </div>
              <div
                style={{
                  fontSize: "0.65rem",
                  color: "var(--text-tertiary)",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                }}
              >
                Telegram Monitor
              </div>
            </div>
          )}
        </div>

        {/* Main Navigation */}
        <nav
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.2rem",
          }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={`nav-item ${isActive ? "active" : ""}`}
                title={!expanded ? item.label : undefined}
              >
                <Icon size={18} style={{ flexShrink: 0 }} />
                {expanded && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* User Card */}
        {expanded && (
          <div className="user-card">
            <div
              className="avatar"
              style={{ background: "var(--accent-gradient)" }}
            >
              D
            </div>
            <div style={{ overflow: "hidden" }}>
              <div
                style={{
                  fontSize: "0.82rem",
                  fontWeight: 600,
                  color: "var(--text-primary)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                Dimri
              </div>
              <div
                style={{
                  fontSize: "0.7rem",
                  color: "var(--text-tertiary)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                dimri@flattracker
              </div>
            </div>
          </div>
        )}

        {/* Collapse Toggle */}
        <button
          className="btn-icon"
          onClick={() => setExpanded(!expanded)}
          style={{
            alignSelf: expanded ? "flex-end" : "center",
            marginTop: "0.5rem",
          }}
        >
          {expanded ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
