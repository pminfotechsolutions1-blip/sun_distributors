import React from "react";
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// User Investment & Auth Components
import InvestmentLogin from "./components/InvestmentLogin";
import InvestmentRegister from "./components/InvestmentRegister";
import Dashboard from "./components/Dashboard";
import RegisterSuccess from "./components/RegisterSuccess";
import OfflineDetector from "./components/OfflineDetector";

import Myprofile from "./Pages/Myprofile";
import ChangePassword from "./Pages/ChangePassword";
import InvestmentPlan from "./Pages/InvestmentPlan";
import BalanceHistory from "./Pages/BalanceHistory";
import LevelIncentives from "./Pages/LevelIncentives";
import Documents from "./Pages/Documents";
import { Home, About, Contact } from "./Pages/CompanyPages";

// Layout & Global Components
import Navbar, { Footer } from "./components/Navbar";
import ScrollToTop from "./components/ScrollToTop";
import CursorBubbles from "./components/CursorBubbles";

// Admin Investment Components
import AdminLogin from "./admin/AdminLogin";
import AdminDashboard from "./admin/AdminDashboard";
import AdminUsers from "./admin/AdminUsers";
import AdminTopUp from "./admin/AdminTopUp";
import AdminInvestments from "./admin/AdminInvestments";
import AdminUserInvestmentDetails from "./admin/AdminUserInvestmentDetails";
import AdminInvestmentSettings from "./admin/AdminInvestmentSettings";
import AdminInvestmentWithdrawals from "./admin/AdminInvestmentWithdrawals";
import AdminWithdrawReport from "./admin/AdminWithdrawReport";
import AdminUserTree from "./admin/AdminUserTree";
import AdminContacts from "./admin/AdminContacts";
import AdminDeposits from "./admin/AdminDeposits";
import AdminPaymentSettings from "./admin/AdminPaymentSettings";
import AdminLayout from "./admin/AdminLayout";

// Check if user is logged in
const isAuthenticated = () => {
  return !!(
    localStorage.getItem("token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("jwt")
  );
};

// Protect private routes — redirect to login (/) if not logged in
function AuthRoute({ children }) {
  return isAuthenticated() ? children : <Navigate to="/" replace />;
}

function AppRoutes() {
  const location = useLocation();
  const isAdminPath = location.pathname.startsWith("/admin");
  // Admin login page stays full-screen; every other admin page gets the sidebar layout
  const isAdminPanel = isAdminPath && !/^\/admin\/?$/.test(location.pathname);
  const Shell = isAdminPanel ? AdminLayout : React.Fragment;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: '#004b93' }}>
      <ToastContainer position="top-right" autoClose={3000} theme="light" />
      {!isAdminPath && <Navbar />}

      <div style={{ flexGrow: 1 }}>
        <Shell>
        <Routes>

          {/* USER INVESTMENT & AUTH ROUTES */}
          <Route path="/" element={<InvestmentLogin />} />
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="/investment-login" element={<Navigate to="/" replace />} />
          <Route path="/register" element={<Navigate to="/investment-register" replace />} />
          <Route path="/investment-register" element={<InvestmentRegister />} />
          <Route path="/RegisterSuccess" element={<RegisterSuccess />} />

          {/* PUBLIC COMPANY PAGES */}
          <Route path="/home" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />

          {/* COMPANY DOCUMENTS — public, so guests can verify the firm too */}
          <Route path="/documents" element={<Documents />} />

          {/* PROTECTED USER INVESTMENT ROUTES */}
          <Route path="/dashboard" element={<AuthRoute><Dashboard /></AuthRoute>} />
          <Route path="/Myprofile" element={<AuthRoute><Myprofile /></AuthRoute>} />
          <Route path="/ChangePassword" element={<AuthRoute><ChangePassword /></AuthRoute>} />
          <Route path="/InvestmentPlan" element={<AuthRoute><InvestmentPlan /></AuthRoute>} />
          <Route path="/investment-plan" element={<AuthRoute><InvestmentPlan /></AuthRoute>} />
          <Route path="/roi-history" element={<AuthRoute><BalanceHistory type="roi" /></AuthRoute>} />
          <Route path="/referral-history" element={<AuthRoute><BalanceHistory type="referral" /></AuthRoute>} />
          <Route path="/withdrawal-history" element={<AuthRoute><BalanceHistory type="withdrawal" /></AuthRoute>} />
          <Route path="/available-balance-history" element={<AuthRoute><BalanceHistory type="available" /></AuthRoute>} />
          <Route path="/level-incentives" element={<AuthRoute><LevelIncentives /></AuthRoute>} />
          <Route path="/level-incentives/:level" element={<AuthRoute><LevelIncentives /></AuthRoute>} />
          <Route path="/level-incentives/:level/members/:memberId" element={<AuthRoute><LevelIncentives /></AuthRoute>} />

          {/* ADMIN INVESTMENT ROUTES */}
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/topup" element={<AdminTopUp />} />
          <Route path="/admin/investments" element={<AdminInvestments />} />
          <Route path="/admin/user-investment/:userID" element={<AdminUserInvestmentDetails />} />
          <Route path="/admin/roi-history/:userID" element={<BalanceHistory type="roi" admin />} />
          <Route path="/admin/referral-history/:userID" element={<BalanceHistory type="referral" admin />} />
          <Route path="/admin/withdrawal-history/:userID" element={<BalanceHistory type="withdrawal" admin />} />
          <Route path="/admin/available-balance-history/:userID" element={<BalanceHistory type="available" admin />} />
          <Route path="/admin/level-incentives/:userID" element={<LevelIncentives admin />} />
          <Route path="/admin/level-incentives/:userID/:level" element={<LevelIncentives admin />} />
          <Route path="/admin/level-incentives/:userID/:level/members/:memberId" element={<LevelIncentives admin />} />
          <Route path="/admin/investment-settings" element={<AdminInvestmentSettings />} />
          <Route path="/admin/investment-withdrawals" element={<AdminInvestmentWithdrawals key="all-withdrawals" />} />
          <Route path="/admin/withdraw-report" element={<AdminWithdrawReport />} />
          <Route path="/admin/referral-withdraw-report" element={<AdminInvestmentWithdrawals key="referral-withdrawals" referralOnly />} />
          <Route path="/admin/user-tree/:userID" element={<AdminUserTree />} />
          <Route path="/admin/user-tree" element={<AdminUserTree />} />
          <Route path="/admin/investment-tree" element={<AdminUserTree />} />
          <Route path="/admin/contacts" element={<AdminContacts />} />
          <Route path="/admin/deposits" element={<AdminDeposits />} />
          <Route path="/admin/payment-settings" element={<AdminPaymentSettings />} />
          {/* Fix Balances page hidden from admin — direct URL goes back to dashboard */}
          <Route path="/admin/fix-balances" element={<Navigate to="/admin/dashboard" replace />} />

          {/* FALLBACK ROUTE */}
          <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>
        </Shell>
      </div>
      {!isAdminPath && <Footer />}
    </div>
  );
}

// Web Audio synthesizer for crisp, tactile "tup/pop" click sound
const playClickSound = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      ctx.resume();
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    // Rapid pitch sweep from 360Hz down to 90Hz creates a crisp "tup" pop sound
    osc.frequency.setValueAtTime(360, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + 0.04);

    // Fast exponential decay envelope for clean feedback
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.04);
  } catch {
    // Ignore audio context restrictions
  }
};

export default function App() {
  React.useEffect(() => {
    let lastSoundTime = 0;
    const handleGlobalClick = (e) => {
      const target = e.target.closest("button, a, input[type='submit'], input[type='button'], [role='button'], .guest-nav-link, .menuRow, .subRow, .mFBtn, .ft-li-btn, .ft-soc-btn, .btn-primary, .btn-secondary");
      if (target) {
        const now = Date.now();
        if (now - lastSoundTime > 80) {
          lastSoundTime = now;
          playClickSound();
        }
      }
    };

    window.addEventListener("click", handleGlobalClick, { capture: true });
    return () => {
      window.removeEventListener("click", handleGlobalClick, { capture: true });
    };
  }, []);

  return (
    <Router>
      <CursorBubbles />
      <OfflineDetector />
      <ScrollToTop />
      <AppRoutes />
    </Router>
  );
}