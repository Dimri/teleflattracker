import { ChevronRight } from "lucide-react";
import React from "react";

interface TopBarProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: Array<{ label: string; href?: string }>;
}

const TopBar: React.FC<TopBarProps> = ({ title, subtitle, breadcrumbs }) => {
  return (
    <header
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "1rem 2rem",
        borderBottom: "1px solid var(--border-primary)",
        background: "var(--bg-secondary)",
        position: "sticky",
        top: 0,
        zIndex: 30,
      }}
    >
      <div>
        {/* Breadcrumbs */}
        {breadcrumbs && breadcrumbs.length > 0 && (
          <div className="breadcrumb" style={{ marginBottom: "0.35rem" }}>
            {breadcrumbs.map((crumb, i) => (
              <React.Fragment key={i}>
                {i > 0 && (
                  <ChevronRight size={12} className="separator" />
                )}
                {crumb.href ? (
                  <a href={crumb.href}>{crumb.label}</a>
                ) : (
                  <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>
                    {crumb.label}
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>
        )}

        <h1
          style={{
            fontSize: "1.4rem",
            fontWeight: 700,
            color: "var(--text-primary)",
            letterSpacing: "-0.02em",
          }}
        >
          {title}
        </h1>
        {subtitle && (
          <p
            style={{
              fontSize: "0.82rem",
              color: "var(--text-tertiary)",
              marginTop: "0.15rem",
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
    </header>
  );
};

export default TopBar;
