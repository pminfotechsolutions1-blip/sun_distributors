import React, { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import "./admin.css";

const NAV = [
  { to: "/admin/dashboard", icon: "", label: "Dashboard", color: "#6366f1" },
  { to: "/admin/users", icon: "", label: "Users", color: "#0ea5e9" },
  { to: "/admin/investments", icon: "", label: "Investments", color: "#10b981", match: ["/admin/user-investment", "/admin/roi-history", "/admin/referral-history", "/admin/level-incentives", "/admin/withdrawal-history", "/admin/available-balance-history"] },
  { to: "/admin/deposits", icon: "", label: "Deposit Requests", color: "#f59e0b" },
  { to: "/admin/topup", icon: "", label: "Investment Top Up", color: "#8b5cf6" },
  { to: "/admin/investment-withdrawals", icon: "", label: "Withdrawals", color: "#ef4444" },
  { to: "/admin/withdraw-report", icon: "", label: "Withdraw Report", color: "#0f766e" },
  { to: "/admin/referral-withdraw-report", icon: "", label: "Referral Withdraw Report", color: "#7c3aed" },
  { to: "/admin/user-tree", icon: "", label: "Referral Tree", color: "#22c55e", match: ["/admin/investment-tree"] },
  { to: "/admin/contacts", icon: "", label: "Contact Enquiries", color: "#ec4899" },
  { to: "/admin/investment-settings", icon: "", label: "Investment Settings", color: "#64748b" },
  { to: "/admin/payment-settings", icon: "", label: "Payment Settings", color: "#14b8a6" },
];

export default function AdminLayout({ children }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  // Close the mobile drawer whenever the route changes
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  })();
  const name = user?.name || user?.fullName || "Admin";

  const logout = () => {
    localStorage.clear();
    navigate("/login", { replace: true });
  };

  const isActive = (item) =>
    pathname.startsWith(item.to) || (item.match || []).some((p) => pathname.startsWith(p));

  const current = NAV.find(isActive);

  return (
    <div className="adm-shell">
      {/* Mobile top bar */}
      <header className="adm-topbar">
        <button className="adm-burger" onClick={() => setOpen(true)} aria-label="Open menu">☰</button>
        <div className="adm-topbar-title">
          {current?.label || "Admin"}
        </div>
        <button className="adm-topbar-logout" onClick={logout} aria-label="Logout">⏻</button>
      </header>

      {open && <div className="adm-overlay" onClick={() => setOpen(false)} />}

      <aside className={`adm-sidebar ${open ? "is-open" : ""}`}>
        <div className="adm-brand">
          <img src="/sun.png" alt="" className="adm-brand-logo" onError={(e) => { e.currentTarget.style.display = "none"; }} />
          <div>
            <div className="adm-brand-name">MySun Admin</div>
            <div className="adm-brand-sub">Investment Panel</div>
          </div>
          <button className="adm-close" onClick={() => setOpen(false)} aria-label="Close menu">✕</button>
        </div>

        <nav className="adm-nav">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={`adm-nav-link ${isActive(item) ? "active" : ""}`}
              style={{ "--accent": item.color }}
            >
              
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="adm-user">
          <div className="adm-avatar">{String(name).charAt(0).toUpperCase()}</div>
          <div className="adm-user-info">
            <div className="adm-user-name">{name}</div>
            <div className="adm-user-role">{user?.role || "ADMIN"}</div>
          </div>
          <button className="adm-logout" onClick={logout}>Logout</button>
        </div>
      </aside>

      <main className="adm-main">{children}</main>
    </div>
  );
}
