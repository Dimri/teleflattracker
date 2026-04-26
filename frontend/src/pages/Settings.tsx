import TopBar from "@/components/layout/TopBar";
import { Bell, Globe, Lock, Palette, Save, User } from "lucide-react";
import React, { useState } from "react";

const SettingsPage: React.FC = () => {
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const Section = ({
    icon: Icon,
    title,
    children,
  }: {
    icon: React.ElementType;
    title: string;
    children: React.ReactNode;
  }) => (
    <div className="glass-card" style={{ padding: "1.5rem", marginBottom: "1.25rem" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          marginBottom: "1.25rem",
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: "var(--radius-md)",
            background: "rgba(99, 102, 241, 0.1)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon size={18} style={{ color: "var(--accent-primary)" }} />
        </div>
        <h3
          style={{
            fontSize: "0.95rem",
            fontWeight: 700,
            color: "var(--text-primary)",
          }}
        >
          {title}
        </h3>
      </div>
      {children}
    </div>
  );

  const SettingRow = ({
    label,
    description,
    children,
  }: {
    label: string;
    description?: string;
    children: React.ReactNode;
  }) => (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "0.85rem 0",
        borderBottom: "1px solid var(--border-primary)",
      }}
    >
      <div>
        <div
          style={{
            fontSize: "0.85rem",
            fontWeight: 500,
            color: "var(--text-primary)",
          }}
        >
          {label}
        </div>
        {description && (
          <div
            style={{
              fontSize: "0.72rem",
              color: "var(--text-tertiary)",
              marginTop: "0.15rem",
            }}
          >
            {description}
          </div>
        )}
      </div>
      {children}
    </div>
  );

  const Toggle = ({
    defaultChecked = false,
  }: {
    defaultChecked?: boolean;
  }) => {
    const [on, setOn] = useState(defaultChecked);
    return (
      <button
        onClick={() => setOn(!on)}
        style={{
          width: 44,
          height: 24,
          borderRadius: 12,
          background: on ? "var(--accent-primary)" : "var(--bg-tertiary)",
          border: "1px solid",
          borderColor: on ? "var(--accent-primary)" : "var(--border-secondary)",
          cursor: "pointer",
          position: "relative",
          transition: "all 0.2s",
          flexShrink: 0,
        }}
      >
        <span
          style={{
            position: "absolute",
            top: 2,
            left: on ? 22 : 2,
            width: 18,
            height: 18,
            borderRadius: "50%",
            background: "white",
            transition: "left 0.2s",
            boxShadow: "var(--shadow-sm)",
          }}
        />
      </button>
    );
  };

  return (
    <>
      <TopBar title="Settings" subtitle="Manage your preferences" />
      <div
        className="page-enter"
        style={{ padding: "1.5rem 2rem 2rem", maxWidth: 720 }}
      >
        <Section icon={Palette} title="Appearance">
          <SettingRow
            label="Dark Mode"
            description="Use dark theme across the application"
          >
            <Toggle defaultChecked={true} />
          </SettingRow>
          <SettingRow
            label="Compact Mode"
            description="Reduce spacing for denser data view"
          >
            <Toggle />
          </SettingRow>
        </Section>

        <Section icon={Bell} title="Notifications">
          <SettingRow
            label="New Listings"
            description="Get notified when new listings match your criteria"
          >
            <Toggle defaultChecked={true} />
          </SettingRow>
          <SettingRow
            label="Price Drops"
            description="Alert when rent drops in saved areas"
          >
            <Toggle defaultChecked={true} />
          </SettingRow>
          <SettingRow
            label="Weekly Digest"
            description="Weekly summary of market trends"
          >
            <Toggle />
          </SettingRow>
        </Section>

        <Section icon={Globe} title="Data Source">
          <SettingRow
            label="API Endpoint"
            description="Backend server URL for fetching messages"
          >
            <input
              className="filter-input"
              defaultValue="http://localhost:8000"
              style={{ maxWidth: 240 }}
            />
          </SettingRow>
          <SettingRow
            label="Auto Refresh"
            description="Automatically refresh data every 5 minutes"
          >
            <Toggle defaultChecked={true} />
          </SettingRow>
        </Section>

        <Section icon={User} title="Profile">
          <SettingRow label="Display Name">
            <input
              className="filter-input"
              defaultValue="Dimri"
              style={{ maxWidth: 200 }}
            />
          </SettingRow>
        </Section>

        <Section icon={Lock} title="Privacy">
          <SettingRow
            label="Analytics Tracking"
            description="Help improve the product with anonymous usage data"
          >
            <Toggle />
          </SettingRow>
        </Section>

        {/* Save Button */}
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "0.5rem" }}>
          <button className="btn btn-primary" onClick={handleSave}>
            <Save size={14} />
            {saved ? "Saved!" : "Save Changes"}
          </button>
        </div>
      </div>
    </>
  );
};

export default SettingsPage;
