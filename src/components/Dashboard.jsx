import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import InvestmentPlan from "../Pages/InvestmentPlan";

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loginType, setLoginType] = useState("");

  useEffect(() => {
    const token =
      localStorage.getItem("token") ||
      localStorage.getItem("accessToken") ||
      localStorage.getItem("jwt");

    if (!token) {
      navigate("/investment-login", { replace: true });
      return;
    }

    const type = localStorage.getItem("loginType") || "";
    setLoginType(type);

    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      try {
        const u = JSON.parse(savedUser);
        setUser(u);
        
        // ADMIN GUARD: If role is ADMIN, NEVER open user panel, redirect directly to Admin Panel
        if (String(u?.role || "").toUpperCase() === "ADMIN") {
          navigate("/admin/dashboard", { replace: true });
          return;
        }

        if (!type && u?.userID && String(u.userID).startsWith("SI")) {
          setLoginType("INVESTMENT");
        }
      } catch {
        setUser(null);
      }
    }
  }, [navigate]);

  // If user is Admin, return null while redirecting to avoid flickering user UI
  if (String(user?.role || "").toUpperCase() === "ADMIN") {
    return null;
  }

  return (
    <>
      <style>{`
        *{ box-sizing:border-box; }
        html, body, #root{
          height:100%;
          width:100%;
          font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial;
        }
      `}</style>

      {/* DIRECT INVESTMENT PLAN DASHBOARD FOR USERS */}
      <InvestmentPlan />
    </>
  );
}
