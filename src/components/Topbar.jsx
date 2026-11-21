import React, { useEffect, useRef, useState } from "react";
import { Bell, Settings, User2, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";

export default function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const isStudent = user?.role === "student";
  useEffect(() => {
    const onClick = (e) => {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const handleSignOut = () => {
    logout();
    navigate("/auth?mode=signin");
  };

  const initials = (user?.name || "EduChain User")
    .split(" ")
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="topbar">
      <div className="topbar-left" style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12,
            fontWeight: 600,
            padding: "4px 10px",
            borderRadius: 999,
            background: "#eef2ff",
            color: "#4338ca",
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: "#16a34a",
              display: "inline-block",
            }}
          />
          Bộ môn Công nghệ Blockchain • Sepolia EVM
        </span>
      </div>

      <div className="topbar-right" ref={menuRef}>
        <button className="icon-round" aria-label="Notifications">
          <Bell size={18} />
        </button>

        <button
          className="avatar-btn"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((s) => !s)}
        >
          <span className="status-dot" />
          {/* ảnh thật nếu có: <img src={user?.avatarUrl} alt="avatar"/> */}
          <span className="avatar-fallback">{initials}</span>
        </button>
      {open && (
        <div className="dropdown">
          <div className="dropdown-header">
            <strong>{user?.name || "User"}</strong>
            < span className="muted">{user?.email}</span>
          </div>

          {/* <button
            className="dropdown-item"
            onClick={() => navigate(isStudent ? "/student" : "/settings")}
          >
            <Settings size={16} />
            <span>Settings</span>
          </button>

          <button
            className="dropdown-item"
            onClick={() => navigate(isStudent ? "/student" : "/profile")}
          >
            <User2 size={16} />
            <span>Profile</span>
          </button>

          <div className="dropdown-divider" /> */}

          {/* 👇 thêm nút Logout ở đây */}
          <button
            className="dropdown-item"
            onClick={handleSignOut}
          >
            <LogOut size={16} />
            <span>Đăng xuất</span>
          </button>
        </div>
      )}

      </div>
    </header>
  );
}
