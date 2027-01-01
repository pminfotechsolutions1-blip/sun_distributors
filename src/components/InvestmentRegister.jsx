import React, { useEffect, useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";

export default function InvestmentRegister() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [referralCode, setReferralCode] = useState("");

  const [isLockedSponsor, setIsLockedSponsor] = useState(false);
  const [sponsorDetails, setSponsorDetails] = useState(null); // { name, userID, exists }
  const [sponsorLoading, setSponsorLoading] = useState(false);
  const [sponsorError, setSponsorError] = useState("");

  const [showPwd, setShowPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successInfo, setSuccessInfo] = useState(null);

  // Fetch sponsor information from API
  const fetchSponsorInfo = async (code) => {
    const cleanCode = (code || "").trim().toUpperCase();
    if (!cleanCode || cleanCode.length < 3) {
      setSponsorDetails(null);
      setSponsorError("");
      return;
    }

    try {
      setSponsorLoading(true);
      setSponsorError("");

      const res = await axiosInstance.get(`/api/investment/sponsor-info/${cleanCode}`);
      const data = res?.data || {};

      if (data.exists && (data.name || data.sponsorName)) {
        setSponsorDetails({
          name: data.sponsorName || data.name,
          userID: data.userID || cleanCode,
          exists: true,
        });
        setSponsorError("");
      } else {
        setSponsorDetails(null);
        setSponsorError(data.msg || "Invalid Sponsor ID. Please check and re-enter.");
      }
    } catch (err) {
      console.error("Sponsor info fetch error:", err);
      if (err?.response?.data?.name || err?.response?.data?.sponsorName) {
        setSponsorDetails({
          name: err.response.data.sponsorName || err.response.data.name,
          userID: cleanCode,
          exists: true,
        });
        setSponsorError("");
      } else {
        setSponsorDetails(null);
        setSponsorError("Invalid Sponsor ID or sponsor not found.");
      }
    } finally {
      setSponsorLoading(false);
    }
  };

  // Check URL query parameters for referral link (e.g. ?ref=SI564946 or ?sponsor=SI564946)
  useEffect(() => {
    const refFromUrl =
      searchParams.get("ref") ||
      searchParams.get("sponsor") ||
      searchParams.get("referralCode") ||
      searchParams.get("sponsorId");

    if (refFromUrl) {
      const formattedCode = refFromUrl.trim().toUpperCase();
      setReferralCode(formattedCode);
      setIsLockedSponsor(true);
      fetchSponsorInfo(formattedCode);
    }
  }, [searchParams]);

  // Debounced auto-fetch on typing if not locked via URL
  useEffect(() => {
    if (isLockedSponsor) return;

    if (!referralCode || referralCode.length < 3) {
      setSponsorDetails(null);
      setSponsorError("");
      return;
    }

    const timer = setTimeout(() => {
      fetchSponsorInfo(referralCode);
    }, 450);

    return () => clearTimeout(timer);
  }, [referralCode, isLockedSponsor]);

  // Redirect if already logged in
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      navigate("/dashboard", { replace: true });
    }
  }, [navigate]);

  const onPhone = (v) => {
    const digits = String(v || "").replace(/\D/g, "").slice(0, 10);
    setPhone(digits);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessInfo(null);

    if (!name.trim() || !email.trim() || !phone.trim() || !referralCode.trim() || !password || !confirmPassword) {
      setError("Please fill all required fields including Sponsor ID.");
      return;
    }

    if (phone.length !== 10) {
      setError("Phone number must be exactly 10 digits.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    try {
      setLoading(true);

      const payload = {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password: password,
        referralCode: referralCode.trim().toUpperCase(),
        sponsorId: referralCode.trim().toUpperCase(),
      };

      const res = await axiosInstance.post("/api/investment/register", payload);
      const data = res?.data || {};

      if (data?.success || res?.status === 200 || res?.status === 201) {
        const regUser = data?.user || {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          referralCode: referralCode.trim().toUpperCase(),
          userID: data?.user?.userID || data?.user?.id || data?.userID || "",
        };

        setSuccessInfo({
          msg: data.msg || "Investment Account registered successfully!",
          userID: data?.user?.userID || data?.user?.id || data?.userID || "",
          user: regUser,
          sponsorName: sponsorDetails?.name || "",
        });

        // Dispatch storage event so header updates
        window.dispatchEvent(new Event("storage"));
      } else {
        setError(data?.msg || "Investment Registration failed.");
      }
    } catch (err) {
      console.error("Investment Register error:", err);
      const msg =
        err?.response?.data?.msg ||
        err?.response?.data?.message ||
        err?.message ||
        "Registration failed. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        *, *::before, *::after {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }

        .inv-reg-page {
          min-height: calc(100vh - 72px);
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 30px 16px 60px;
          background: linear-gradient(135deg, #004b93 0%, #002b54 100%);
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
        }

        .inv-reg-card {
          width: 100%;
          max-width: 480px;
          padding: 36px 30px;
          text-align: center;
          background: #ffffff;
          border-radius: 24px;
          box-shadow: 0 20px 45px rgba(0,0,0,0.35);
          border: 1px solid rgba(201, 168, 76, 0.3);
        }

        .inv-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(201, 168, 76, 0.15);
          color: #b48608;
          border: 1px solid rgba(201, 168, 76, 0.4);
          padding: 4px 14px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 1px;
          text-transform: uppercase;
          margin-bottom: 12px;
        }

        .inv-reg-title {
          font-size: 26px;
          font-weight: 900;
          color: #0f172a;
          margin-bottom: 4px;
        }

        .inv-reg-subtitle {
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 1px;
          color: #004b93;
          margin-bottom: 16px;
        }

        .inv-reg-welcome {
          font-size: 13px;
          color: #64748b;
          margin-bottom: 24px;
          line-height: 1.6;
          font-weight: 500;
        }

        .inv-field {
          margin-top: 16px;
          text-align: left;
        }

        .inv-label {
          font-size: 12px;
          font-weight: 800;
          margin-bottom: 6px;
          color: #475569;
          display: block;
        }

        .inv-input {
          width: 100%;
          height: 48px;
          padding: 0 14px;
          border-radius: 12px;
          border: 1.5px solid #cbd5e1;
          outline: none;
          font-size: 14px;
          transition: border-color 0.2s, box-shadow 0.2s;
          font-family: inherit;
        }

        .inv-input:focus {
          border-color: #004b93;
          box-shadow: 0 0 0 3px rgba(0, 75, 147, 0.15);
        }

        .inv-pwdWrap {
          position: relative;
          width: 100%;
        }

        .inv-pwdInput {
          width: 100%;
          height: 48px;
          padding: 0 45px 0 14px;
          border-radius: 12px;
          border: 1.5px solid #cbd5e1;
          outline: none;
          font-size: 14px;
          transition: border-color 0.2s, box-shadow 0.2s;
          font-family: inherit;
        }

        .inv-pwdInput:focus {
          border-color: #004b93;
          box-shadow: 0 0 0 3px rgba(0, 75, 147, 0.15);
        }

        .inv-eyeBtn {
          position: absolute;
          right: 12px;
          top: 50%;
          transform: translateY(-50%);
          border: none;
          background: none;
          cursor: pointer;
          font-size: 18px;
          color: #94a3b8;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 5px;
          transition: color 0.1s;
        }

        .inv-eyeBtn:hover {
          color: #004b93;
        }

        .inv-reg-btn {
          width: 100%;
          margin-top: 24px;
          height: 50px;
          border-radius: 12px;
          border: none;
          background: linear-gradient(135deg, #004b93 0%, #00366b 100%);
          color: #fff;
          font-size: 16px;
          font-weight: 800;
          cursor: pointer;
          box-shadow: 0 4px 15px rgba(0, 75, 147, 0.35);
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .inv-reg-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 22px rgba(0, 75, 147, 0.45);
        }

        .inv-reg-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .inv-error {
          margin-top: 16px;
          padding: 12px 14px;
          border-radius: 10px;
          background: rgba(225, 29, 72, 0.06);
          border: 1px solid rgba(225, 29, 72, 0.2);
          color: #be123c;
          font-size: 13px;
          font-weight: 700;
          text-align: left;
        }

        .inv-success {
          margin-top: 16px;
          padding: 14px 16px;
          border-radius: 12px;
          background: #f0fdf4;
          border: 1.5px solid #b9f6c7;
          color: #166534;
          font-size: 14px;
          font-weight: 800;
          text-align: center;
          line-height: 1.5;
        }

        .inv-links {
          margin-top: 22px;
          font-size: 14px;
          color: #64748b;
          line-height: 1.6;
        }

        .inv-links a {
          font-weight: 800;
          color: #004b93;
          text-decoration: none;
        }

        .inv-links a:hover {
          color: #002b54;
          text-decoration: underline;
        }

        /* Mobile Specific Styles */
        @media (max-width: 600px) {
          .inv-reg-page {
            padding: 16px 12px 40px;
          }
          .inv-reg-card {
            padding: 24px 18px;
            border-radius: 18px;
          }
          .inv-reg-title {
            font-size: 22px;
          }
          .inv-reg-subtitle {
            font-size: 11px;
          }
          .inv-reg-welcome {
            font-size: 12px;
            margin-bottom: 18px;
          }
          .inv-input, .inv-pwdInput {
            height: 44px;
            font-size: 15px;
          }
          .inv-reg-btn {
            height: 46px;
            font-size: 15px;
          }
          .inv-links {
            font-size: 13px;
          }
        }
      `}</style>

      <main className="inv-reg-page">
        <div className="inv-reg-card">
          <div className="inv-badge">INVESTMENT PROGRAM</div>
          <div className="inv-reg-title">Create Investment Account</div>
          <div className="inv-reg-subtitle">START BUILDING YOUR WEALTH</div>

          <div className="inv-reg-welcome">
            Join the SUN Investment Program to earn high returns, track your portfolio,
            and enjoy seamless profit withdrawals.
          </div>

          {successInfo ? (
            <div style={{ textAlign: "left" }}>
              <div style={{
                width: 64,
                height: 64,
                borderRadius: "50%",
                background: "linear-gradient(135deg, #047857 0%, #064e3b 100%)",
                display: "grid",
                placeItems: "center",
                fontSize: 28,
                color: "#fff",
                margin: "0 auto 16px",
                boxShadow: "0 8px 22px rgba(4, 120, 87, 0.35)"
              }}>
                ✓
              </div>

              <h2 style={{ fontSize: 22, fontWeight: 900, color: "#0f172a", textAlign: "center", marginBottom: 6 }}>
                Registration Successful!
              </h2>
              <p style={{ fontSize: 13, color: "#64748b", textAlign: "center", marginBottom: 20 }}>
                {successInfo.msg}
              </p>

              {/* Registered User Details Table (Excluding Password) */}
              <div style={{
                background: "#f8fafc",
                borderRadius: 14,
                border: "1px solid #e2e8f0",
                overflow: "hidden",
                marginBottom: 24
              }}>
                {[
                  ["User / Investment ID", successInfo.userID || successInfo.user?.userID || successInfo.user?.id, "#047857"],
                  ["Full Name", successInfo.user?.name || name],
                  ["Mobile Number", successInfo.user?.phone || phone],
                  ["Email Address", successInfo.user?.email || email],
                  ["Sponsor / Referral Code", referralCode],
                  ["Sponsor Name", successInfo.sponsorName || sponsorDetails?.name || "-"],
                  ["Account Type", "INVESTMENT_USER"]
                ]
                  .filter(([, v]) => v)
                  .map(([k, v, color], idx, arr) => (
                    <div
                      key={k}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "12px 16px",
                        borderBottom: idx === arr.length - 1 ? "none" : "1px solid #f1f5f9",
                        fontSize: "13px"
                      }}
                    >
                      <span style={{ fontWeight: 600, color: "#64748b" }}>{k}</span>
                      <span style={{ fontWeight: 900, color: color || "#0f172a", textAlign: "right" }}>{v}</span>
                    </div>
                  ))}
              </div>

              <div>
                <button
                  type="button"
                  className="inv-reg-btn"
                  style={{ marginTop: 0 }}
                  onClick={() => navigate("/investment-login", { replace: true })}
                >
                  Go to Login
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="inv-field">
                <label className="inv-label">Full Name *</label>
                <input
                  className="inv-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. John Doe"
                  required
                />
              </div>

              <div className="inv-field">
                <label className="inv-label">Email Address *</label>
                <input
                  type="email"
                  className="inv-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. john@example.com"
                  required
                />
              </div>

              <div className="inv-field">
                <label className="inv-label">Phone Number *</label>
                <input
                  className="inv-input"
                  value={phone}
                  onChange={(e) => onPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  maxLength={10}
                  required
                />
              </div>

              <div className="inv-field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <label className="inv-label" style={{ marginBottom: 0 }}>Referral / Sponsor Code *</label>
                  {isLockedSponsor && (
                    <span style={{ fontSize: '11px', fontWeight: '800', color: '#047857', background: '#ecfdf5', padding: '2px 8px', borderRadius: '6px', border: '1px solid #a7f3d0' }}>
                      Locked via Referral Link
                    </span>
                  )}
                </div>
                <div style={{ position: 'relative' }}>
                  <input
                    className="inv-input"
                    value={referralCode}
                    onChange={(e) => {
                      if (!isLockedSponsor) {
                        setReferralCode(e.target.value.toUpperCase().trim());
                      }
                    }}
                    readOnly={isLockedSponsor}
                    placeholder="Enter Sponsor ID (e.g. SI564946)"
                    style={{
                      backgroundColor: isLockedSponsor ? "#f1f5f9" : "#ffffff",
                      cursor: isLockedSponsor ? "not-allowed" : "text",
                      borderColor: sponsorDetails ? "#10b981" : sponsorError ? "#f43f5e" : "#cbd5e1",
                      fontWeight: isLockedSponsor ? "800" : "600",
                      letterSpacing: "0.5px"
                    }}
                    required
                  />
                  {sponsorLoading && (
                    <span style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', fontSize: '12px', color: '#64748b', fontWeight: '600' }}>
                      Verifying...
                    </span>
                  )}
                </div>

                {/* Sponsor Name Display Box */}
                {sponsorDetails && (
                  <div style={{
                    marginTop: '8px',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)',
                    border: '1.5px solid #6ee7b7',
                    color: '#065f46',
                    fontSize: '13px',
                    fontWeight: '700',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    boxShadow: '0 2px 8px rgba(16, 185, 129, 0.12)'
                  }}>
                    
                    <div>
                      <div style={{ fontSize: '11px', color: '#047857', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        Sponsor Name:
                      </div>
                      <div style={{ fontSize: '15px', fontWeight: '900', color: '#064e3b' }}>
                        {sponsorDetails.name}
                      </div>
                    </div>
                  </div>
                )}

                {sponsorError && !sponsorLoading && (
                  <div style={{
                    marginTop: '8px',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    background: '#fff1f2',
                    border: '1px solid #fecdd3',
                    color: '#be123c',
                    fontSize: '12px',
                    fontWeight: '700',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}>
                    {sponsorError}
                  </div>
                )}
              </div>

              <div className="inv-field">
                <label className="inv-label">Password *</label>
                <div className="inv-pwdWrap">
                  <input
                    type={showPwd ? "text" : "password"}
                    className="inv-pwdInput"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    required
                  />
                  <button
                    type="button"
                    className="inv-eyeBtn"
                    onClick={() => setShowPwd(!showPwd)}
                    aria-label={showPwd ? "Hide password" : "Show password"}
                  >
                    {showPwd ? (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8 11 8-4 8-11 8-11-8-11-8z" />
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
              </div>

              <div className="inv-field">
                <label className="inv-label">Re-enter Password *</label>
                <div className="inv-pwdWrap">
                  <input
                    type={showConfirmPwd ? "text" : "password"}
                    className="inv-pwdInput"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
                    required
                  />
                  <button
                    type="button"
                    className="inv-eyeBtn"
                    onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                    aria-label={showConfirmPwd ? "Hide password" : "Show password"}
                  >
                    {showConfirmPwd ? (
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8 11 8-4 8-11 8-11-8-11-8z" />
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
              </div>

              <button className="inv-reg-btn" disabled={loading}>
                {loading ? "Creating Investment Account..." : "Register Investment Account"}
              </button>

              {error && <div className="inv-error">{error}</div>}

              <div className="inv-links">
                <div>
                  Already have an Investment Account? <Link to="/investment-login">Investment Login</Link>
                </div>
                <div style={{ marginTop: '8px', fontSize: '13px' }}>
                  Business Distributor? <Link to="/register">Business Register</Link>
                </div>
              </div>
            </form>
          )}
        </div>
      </main>
    </>
  );
}
