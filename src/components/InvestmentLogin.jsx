import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import sun from "../assets/sun.png";
import LogoSpinner from "./LogoSpinner";


export default function InvestmentLogin() {
  const navigate = useNavigate();

  const [userID, setUserID] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      const savedUser = localStorage.getItem("user");
      if (savedUser) {
        try {
          const u = JSON.parse(savedUser);
          if (String(u?.role || "").toUpperCase() === "ADMIN") {
            navigate("/admin/dashboard", { replace: true });
            return;
          }
        } catch { }
      }
      navigate("/dashboard", { replace: true });
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!userID.trim() || !password.trim()) {
      setError("Please fill in both Investment User ID and Password.");
      return;
    }

    try {
      setLoading(true);
      const res = await axiosInstance.post("/api/investment/login", {
        userID: userID.trim(),
        password: password.trim(),
      });

      const data = res?.data || {};

      if (data?.success || res?.status === 200) {
        if (data.token) localStorage.setItem("token", data.token);
        if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
        if (data.investment) localStorage.setItem("investment", JSON.stringify(data.investment));
        localStorage.setItem("loginType", "INVESTMENT");

        setSuccessMsg(data.msg || "Login successful!");
        window.dispatchEvent(new Event("storage"));

        setTimeout(() => {
          const role = String(data?.user?.role || "").toUpperCase();
          if (role === "ADMIN") navigate("/admin/dashboard", { replace: true });
          else navigate("/dashboard", { replace: true });
        }, 500);
      } else {
        setError(data?.msg || "Login failed. Please check your credentials.");
      }
    } catch (err) {
      const msg =
        err?.response?.data?.msg ||
        err?.response?.data?.message ||
        err?.message ||
        "Login failed. Please check your User ID and Password.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Dancing+Script:wght@700&family=Inter:wght@400;500;600;700;800;900&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .ilp-page {
          min-height: 100vh;
          background: #f4f6f8;
          font-family: 'Inter', system-ui, sans-serif;
          display: flex;
          flex-direction: column;
        }

        /* ── HERO SPLIT ── */
        .ilp-split {
          display: grid;
          grid-template-columns: 1fr 1fr;
          min-height: calc(100vh - 200px);
        }

        /* LEFT PANEL */
        .ilp-left {
          background: linear-gradient(160deg, #004b93 0%, #00376d 55%, #002244 100%);
          padding: 64px 56px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          position: relative;
          overflow: hidden;
        }

        .ilp-left::before {
          content: '';
          position: absolute;
          top: -80px; right: -80px;
          width: 320px; height: 320px;
          border-radius: 50%;
          background: rgba(255,255,255,0.04);
        }

        .ilp-left::after {
          content: '';
          position: absolute;
          bottom: -60px; left: -60px;
          width: 240px; height: 240px;
          border-radius: 50%;
          background: rgba(201,168,76,0.07);
        }

        .ilp-portal-tag {
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 3px;
          color: #bae6fd;
          text-transform: uppercase;
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 28px;
        }

        .ilp-portal-tag::after {
          content: '';
          flex: 1;
          max-width: 60px;
          height: 2px;
          background: #bae6fd;
          opacity: 0.5;
        }

        .ilp-hero-heading {
          font-size: clamp(34px, 4vw, 52px);
          font-weight: 900;
          line-height: 1.1;
          color: #ffffff;
          margin-bottom: 28px;
        }

        .ilp-hero-heading span {
          color: #fbbf24;
          display: block;
        }

        .ilp-hero-sub {
          font-size: 16px;
          color: #bae6fd;
          line-height: 1.6;
          margin-bottom: 36px;
          font-weight: 500;
        }

        .ilp-features {
          display: flex;
          flex-direction: column;
          gap: 14px;
          margin-bottom: 44px;
        }

        .ilp-feature-row {
          display: flex;
          align-items: center;
          gap: 14px;
          color: #e0f2fe;
          font-size: 14px;
          font-weight: 600;
        }

        .ilp-feature-icon {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background: rgba(255,255,255,0.10);
          border: 1px solid rgba(255,255,255,0.15);
          display: grid;
          place-items: center;
          font-size: 17px;
          flex-shrink: 0;
        }

        .ilp-cursive {
          font-family: 'Dancing Script', cursive;
          font-size: 28px;
          color: #fbbf24;
          line-height: 1.4;
          opacity: 0.92;
        }

        /* CHART DECORATION */
        .ilp-chart-deco {
          position: absolute;
          bottom: 40px;
          right: 40px;
          opacity: 0.12;
          font-size: 120px;
          line-height: 1;
          z-index: 0;
        }

        /* RIGHT PANEL */
        .ilp-right {
          background: #f8fafc;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 48px 40px;
        }

        .ilp-card {
          width: 100%;
          max-width: 420px;
          background: #ffffff;
          border-radius: 24px;
          padding: 40px 36px;
          box-shadow: 0 20px 60px rgba(0,0,0,0.10);
          border: 1px solid #e2e8f0;
          text-align: center;
        }

        .ilp-card-logo-wrap {
          width: 80px;
          height: 80px;
          border-radius: 50%;
          background: linear-gradient(135deg, #004b93 0%, #002952 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 14px;
          box-shadow: 0 6px 20px rgba(0,75,147,0.35);
          border: 2px solid #c9a84c;
        }

        .ilp-card-logo {
          width: 62px;
          height: 62px;
          object-fit: contain;
          border-radius: 50%;
        }

        .ilp-card-brand {
          font-size: 17px;
          font-weight: 900;
          color: #0f172a;
          letter-spacing: 2px;
          text-transform: uppercase;
          margin-bottom: 2px;
        }

        .ilp-card-brand-sub {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 1.5px;
          color: #004b93;
          text-transform: uppercase;
          margin-bottom: 2px;
        }

        .ilp-card-tagline {
          font-size: 12px;
          color: #64748b;
          font-style: italic;
          margin-bottom: 20px;
          padding-bottom: 20px;
          border-bottom: 1px solid #f1f5f9;
        }

        .ilp-card-title {
          font-size: 22px;
          font-weight: 800;
          color: #0f172a;
          margin-bottom: 6px;
        }

        .ilp-card-desc {
          font-size: 13px;
          color: #64748b;
          margin-bottom: 26px;
          line-height: 1.6;
        }

        /* INPUTS */
        .ilp-field {
          position: relative;
          margin-bottom: 16px;
          text-align: left;
        }

        .ilp-field-icon {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: #94a3b8;
          font-size: 16px;
          pointer-events: none;
        }

        .ilp-input {
          width: 100%;
          height: 50px;
          border: 1.5px solid #e2e8f0;
          border-radius: 12px;
          padding: 0 40px 0 42px;
          font-size: 14px;
          font-family: inherit;
          color: #0f172a;
          background: #f8fafc;
          outline: none;
          transition: all 0.2s;
        }

        .ilp-input:focus {
          border-color: #004b93;
          background: #fff;
          box-shadow: 0 0 0 3px rgba(0,75,147,0.14);
        }

        .ilp-input::placeholder { color: #94a3b8; }

        .ilp-hint {
          font-size: 11px;
          color: #94a3b8;
          margin-top: 4px;
          padding-left: 4px;
        }

        .ilp-eye-btn {
          position: absolute;
          right: 12px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          cursor: pointer;
          color: #94a3b8;
          font-size: 16px;
          padding: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: color 0.2s;
        }
        .ilp-eye-btn:hover { color: #004b93; }

        .ilp-forgot {
          text-align: right;
          margin-bottom: 20px;
          margin-top: -6px;
        }
        .ilp-forgot a {
          font-size: 13px;
          font-weight: 700;
          color: #004b93;
          text-decoration: none;
        }
        .ilp-forgot a:hover { text-decoration: underline; }

        .ilp-submit-btn {
          width: 100%;
          height: 50px;
          border: none;
          border-radius: 12px;
          background: linear-gradient(135deg, #004b93 0%, #00366b 100%);
          color: #fff;
          font-size: 15px;
          font-weight: 800;
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
          box-shadow: 0 4px 16px rgba(0,75,147,0.35);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          letter-spacing: 0.5px;
          margin-bottom: 18px;
        }
        .ilp-submit-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(0,75,147,0.45);
        }
        .ilp-submit-btn:disabled { opacity: 0.6; cursor: not-allowed; }

        .ilp-register-row {
          font-size: 13px;
          color: #64748b;
        }
        .ilp-register-row a {
          color: #004b93;
          font-weight: 800;
          text-decoration: none;
        }
        .ilp-register-row a:hover { text-decoration: underline; }

        .ilp-error-box {
          margin-bottom: 14px;
          padding: 10px 14px;
          border-radius: 10px;
          background: rgba(225,29,72,0.06);
          border: 1px solid rgba(225,29,72,0.2);
          color: #be123c;
          font-size: 13px;
          font-weight: 700;
          text-align: left;
          animation: ilpShake 0.35s ease;
        }
        .ilp-success-box {
          margin-bottom: 14px;
          padding: 10px 14px;
          border-radius: 10px;
          background: rgba(0,75,147,0.08);
          border: 1px solid rgba(0,75,147,0.3);
          color: #004b93;
          font-size: 13px;
          font-weight: 700;
          text-align: left;
        }

        @keyframes ilpShake {
          0%   { transform: translateX(0); }
          20%  { transform: translateX(-5px); }
          40%  { transform: translateX(5px); }
          60%  { transform: translateX(-4px); }
          80%  { transform: translateX(4px); }
          100% { transform: translateX(0); }
        }

        /* ── STATS STRIP ── */
        .ilp-stats-strip {
          background: #f0f7ff;
          border-top: 1px solid #bfdbfe;
          padding: 40px 24px;
        }

        .ilp-stats-inner {
          max-width: 1100px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
          text-align: center;
        }

        .ilp-stat-item { display: flex; flex-direction: column; align-items: center; gap: 10px; }

        .ilp-stat-ico {
          width: 60px;
          height: 60px;
          border-radius: 50%;
          background: #004b93;
          color: #fff;
          display: grid;
          place-items: center;
          font-size: 26px;
          box-shadow: 0 4px 14px rgba(0,75,147,0.25);
        }

        .ilp-stat-label {
          font-size: 13px;
          font-weight: 800;
          color: #004b93;
          text-transform: uppercase;
          letter-spacing: 1px;
        }

        .ilp-stat-desc {
          font-size: 12px;
          color: #475569;
          font-weight: 500;
        }

        .ilp-stats-tagline {
          text-align: center;
          margin-top: 28px;
          font-family: 'Dancing Script', cursive;
          font-size: 26px;
          color: #004b93;
        }

        .ilp-stats-tagline span {
          color: #c9a84c;
        }

        /* ── RESPONSIVE ── */
        @media (max-width: 900px) {
          .ilp-split { grid-template-columns: 1fr; }
          .ilp-left { display: none; }
          .ilp-stats-strip { display: none; }
          /* Card sits right under the header on mobile (no vertical centering gap); bottom space clears the fixed bottom nav */
          .ilp-right { padding: 16px 16px 110px; min-height: auto; align-items: flex-start; }
          .ilp-card { padding: 30px 22px; }
          .ilp-stats-inner { grid-template-columns: repeat(2, 1fr); }
          .ilp-chart-deco { display: none; }
        }

        @media (max-width: 480px) {
          .ilp-stats-inner { grid-template-columns: repeat(2, 1fr); }
        }
      `}</style>

      <div className="ilp-page">

        {/* ── SPLIT LAYOUT ── */}
        <div className="ilp-split">

          {/* LEFT HERO PANEL */}
          <div className="ilp-left">
            <div className="ilp-portal-tag">Investment Portal</div>

            <h1 className="ilp-hero-heading">
              Grow<br />
              <span>Your Wealth</span>
              With Us
            </h1>

            <p className="ilp-hero-sub">
              Smart Investments<br />
              Better Returns<br />
              Brighter Tomorrow
            </p>

            <div className="ilp-features">
              <div className="ilp-feature-row">
                
                Track Your Investments
              </div>
              <div className="ilp-feature-row">
                
                Manage Your Wallet
              </div>
              <div className="ilp-feature-row">
                
                View Your Earnings
              </div>
              <div className="ilp-feature-row">
                
                Secure &amp; Reliable Platform
              </div>
            </div>

            <div className="ilp-cursive">
              Invest Today<br />
              for a Brighter Tomorrow
            </div>

            
          </div>

          {/* RIGHT FORM CARD */}
          <div className="ilp-right">
            <div className="ilp-card">

              {/* Logo */}
              <div className="ilp-card-logo-wrap">
                <img src={sun} alt="Sun Distributors" className="ilp-card-logo" />
              </div>
              <div className="ilp-card-brand">Sun Distributors</div>
              <div className="ilp-card-brand-sub">Investment Portal</div>
              <div className="ilp-card-tagline">Change Your Thought, Change Your Life</div>

              <div className="ilp-card-title">Welcome Back!</div>
              <div className="ilp-card-desc">
                Login to access your investment account,<br />wallet &amp; earnings.
              </div>

              <form onSubmit={handleSubmit} noValidate>

                {/* User ID */}
                <div className="ilp-field">
                  
                  <input
                    className="ilp-input"
                    type="text"
                    placeholder="Investment User ID"
                    value={userID}
                    onChange={(e) => setUserID(e.target.value.toUpperCase().trim())}
                    autoComplete="username"
                    required
                  />
                </div>
                <div className="ilp-hint" style={{ marginTop: '-10px', marginBottom: '14px' }}>e.g. SI100001</div>

                {/* Password */}
                <div className="ilp-field">
                  
                  <input
                    className="ilp-input"
                    type={showPassword ? "text" : "password"}
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="ilp-eye-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex="-1"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    ) : (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    )}
                  </button>
                </div>

                <div className="ilp-forgot">
                  <a href="#!">Forgot Password?</a>
                </div>

                {error && <div className="ilp-error-box">{error}</div>}
                {successMsg && <div className="ilp-success-box">{successMsg}</div>}

                <button className="ilp-submit-btn" type="submit" disabled={loading}>
                  {loading
                    ? <LogoSpinner size="sm" inline />
                    : <>Login to Investment Portal →</>}
                </button>

                <div className="ilp-register-row">
                  Don't have an Investment Account?{" "}
                  <Link to="/investment-register">Register Here</Link>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* ── BOTTOM STATS STRIP ── */}
        <div className="ilp-stats-strip">
          <div className="ilp-stats-inner">
            <div className="ilp-stat-item">
              
              <div className="ilp-stat-label">Wealth Growth</div>
              <div className="ilp-stat-desc">Build your financial future</div>
            </div>
            <div className="ilp-stat-item">
              
              <div className="ilp-stat-label">Safe &amp; Secure</div>
              <div className="ilp-stat-desc">Your data is always protected</div>
            </div>
            <div className="ilp-stat-item">
              
              <div className="ilp-stat-label">Trusted Platform</div>
              <div className="ilp-stat-desc">Thousands of happy investors</div>
            </div>
            <div className="ilp-stat-item">
              
              <div className="ilp-stat-label">Dedicated Support</div>
              <div className="ilp-stat-desc">We are here to help you</div>
            </div>
          </div>
          <div className="ilp-stats-tagline">
            Your Success is Our <span>Priority</span>
          </div>
        </div>

      </div>
    </>
  );
}
