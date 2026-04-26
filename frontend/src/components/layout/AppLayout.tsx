import React from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";

const AppLayout: React.FC = () => {
  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar />
      <main
        style={{
          flex: 1,
          marginLeft: 260,
          transition: "margin-left 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
          background: "var(--bg-primary)",
          minHeight: "100vh",
          overflowAnchor: "none",
          transform: "translateZ(0)",
        }}
      >
        <Outlet />
      </main>
    </div>
  );
};

export default AppLayout;
