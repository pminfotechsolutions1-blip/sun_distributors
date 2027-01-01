import React, { useEffect, useState, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import LogoSpinner from "../components/LogoSpinner";
import { withAdminTheme } from "./adminTheme";

const money = (v) => `₹${Number(v || 0).toLocaleString("en-IN")}`;
const safe = (v, fb = "-") => (v === null || v === undefined || v === "" ? fb : v);

export default function AdminTopUp() {
  const navigate = useNavigate();
  const location = useLocation();

  // ---------------- AUTH ----------------
  useEffect(() => {
    const token = localStorage.getItem("token");
    const u = JSON.parse(localStorage.getItem("user") || "null");
    const role = String(u?.role || "").toUpperCase();
    if (!token || !(role.includes("ADMIN") || role.includes("STAFF"))) {
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  // ---------------- FORM STATE ----------------
  const [userID, setUserID] = useState(location.state?.userID || "SI980196");
  const [amount, setAmount] = useState(50000);
  const [remark, setRemark] = useState("");

  // ---------------- USER SEARCH ----------------
  const [userQ, setUserQ] = useState("");
  const [usersLoading, setUsersLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const userTimer = useRef(null);

  // ---------------- RESPONSE & UI STATE ----------------
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [topupResult, setTopupResult] = useState(null);

  // Auto search users when userQ changes
  useEffect(() => {
    if (userTimer.current) clearTimeout(userTimer.current);
    userTimer.current = setTimeout(() => {
      const q = userQ.trim();
      if (q.length >= 1) fetchUsers(q);
      else setUsers([]);
    }, 350);
    return () => {
      if (userTimer.current) clearTimeout(userTimer.current);
    };
  }, [userQ]);

  const fetchUsers = async (q) => {
    setUsersLoading(true);
    try {
      const res = await axiosInstance.get("/api/users", {
        params: { search: q, role: "USER" },
      });
      const list = Array.isArray(res?.data)
        ? res.data
        : res?.data?.users || res?.data?.data || [];
      setUsers(list);
    } catch {
      setUsers([]);
    } finally {
      setUsersLoading(false);
    }
  };

  const selectUser = (u) => {
    setSelectedUser(u);
    const uId = u.userID || u.userId || u.id || "";
    setUserID(String(uId));
    setUsers([]);
    setUserQ("");
  };

  // Submit Top Up Request
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setMsg("");
    setErr("");
    setTopupResult(null);

    const cleanUserID = String(userID || "").trim();
    const cleanAmount = Number(amount);

    if (!cleanUserID) {
      setErr("Please enter or select a valid User ID.");
      return;
    }
    if (!cleanAmount || cleanAmount <= 0) {
      setErr("Please enter a valid investment amount greater than 0.");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        userID: cleanUserID,
        amount: cleanAmount,
      };

      if (remark.trim()) {
        payload.remark = remark.trim();
      }

      const res = await axiosInstance.post("/api/investment/admin/topup", payload);

      if (res?.data?.success || res?.status === 200 || res?.status === 201) {
        const successMsg =
          res?.data?.msg || `Investment of ₹${cleanAmount.toLocaleString()} successfully added!`;
        setMsg(successMsg);
        setTopupResult(res?.data?.data || res?.data);
      } else {
        setErr(res?.data?.msg || "Top Up failed. Please try again.");
      }
    } catch (error) {
      console.error("Top Up API error:", error);
      setErr(
        error?.response?.data?.msg ||
        error?.response?.data?.message ||
        "Failed to process top up investment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={s.page}>
      <style>{`
        @media (max-width: 900px){
          .topup-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>

      {/* Header */}
      <div style={s.header}>
        <div>
          <div style={s.h1}>Admin Investment Top Up</div>
          <div style={s.sub}>Add investment top up for users via office payment / cash</div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button style={s.btn} onClick={() => navigate("/admin/dashboard")}>
            ← Dashboard
          </button>
          <button style={s.btn} onClick={() => navigate("/admin/investments")}>
            All Investments
          </button>
          <button style={s.btn} onClick={() => navigate("/admin/billing")}>
            Billing
          </button>
          <button style={s.btn} onClick={() => navigate("/admin/users")}>
            Users List
          </button>
        </div>
      </div>

      {/* Alerts */}
      {err && <div style={{ ...s.alert, ...s.alertErr }}>{err}</div>}
      {msg && <div style={{ ...s.alert, ...s.alertOk }}>{msg}</div>}

      <div style={s.grid} className="topup-grid">
        {/* Left: Top Up Form */}
        <div style={s.card}>
          <div style={s.cardTitle}>Investment Top Up Form</div>

          {/* User Search & Selection */}
          <div style={{ marginBottom: 16 }}>
            <label style={s.label}>Search User (Optional)</label>
            <input
              style={s.input}
              placeholder="Search by name, phone, email or User ID..."
              value={userQ}
              onChange={(e) => setUserQ(e.target.value)}
            />
            {usersLoading && <div style={s.muted2}><LogoSpinner size="sm" label="Searching users..." /></div>}
            {users.length > 0 && (
              <div style={s.list}>
                {users.slice(0, 5).map((u) => (
                  <button key={u.id} style={s.listItemBtn} onClick={() => selectUser(u)}>
                    <div style={{ fontWeight: 950, color: "#111" }}>
                      {u.name} <span style={{ opacity: 0.65 }}>({u.userID || u.id})</span>
                    </div>
                    <div style={s.muted}>
                      {safe(u.phone)} • {safe(u.email)}
                    </div>
                  </button>
                ))}
              </div>
            )}
            {selectedUser && (
              <div style={s.selectedBox}>
                <span>
                  Selected User: <b>{selectedUser.name}</b> ({selectedUser.userID || selectedUser.id})
                </span>
                <button
                  style={{ ...s.smallBtn, marginLeft: 10 }}
                  onClick={() => {
                    setSelectedUser(null);
                    setUserID("");
                  }}
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            {/* User ID Field */}
            <div style={{ marginBottom: 16 }}>
              <label style={s.label}>
                User ID <span style={{ color: "red" }}>*</span>
              </label>
              <input
                style={s.input}
                placeholder="e.g. SI980196"
                value={userID}
                onChange={(e) => setUserID(e.target.value)}
                required
              />
              <div style={s.help}>Enter the user's investment system ID (e.g. SI980196)</div>
            </div>

            {/* Amount Field */}
            <div style={{ marginBottom: 16 }}>
              <label style={s.label}>
                Top Up Amount (₹) <span style={{ color: "red" }}>*</span>
              </label>
              <input
                type="number"
                min="1"
                step="1"
                style={s.input}
                placeholder="e.g. 50000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
              {/* Quick Amount Buttons */}
              <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                {[5000, 10000, 25000, 50000, 100000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    style={{
                      ...s.presetBtn,
                      background: Number(amount) === preset ? "#111" : "#f0f0f0",
                      color: Number(amount) === preset ? "#fff" : "#111",
                    }}
                    onClick={() => setAmount(preset)}
                  >
                    ₹{preset.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {/* Remark Field */}
            <div style={{ marginBottom: 20 }}>
              <label style={s.label}>Remark / Note (Optional)</label>
              <input
                style={s.input}
                placeholder="e.g. Office cash payment"
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitting}
              style={{
                ...s.primaryBig,
                width: "100%",
                opacity: submitting ? 0.7 : 1,
                cursor: submitting ? "not-allowed" : "pointer",
              }}
            >
              {submitting ? "Processing Top Up..." : `Add Investment Top Up (${money(amount)})`}
            </button>
          </form>
        </div>

        {/* Right: Response Details & Summary */}
        <div style={s.card}>
          <div style={s.cardTitle}>Top Up Status & Details</div>

          {topupResult ? (
            <div>
              <div style={s.successCard}>
                <div style={{ fontSize: 16, fontWeight: 950, color: "#0f7a2f", marginBottom: 8 }}>
                  Top Up Successfully Processed!
                </div>

                {topupResult.targetUser && (
                  <div style={s.infoRow}>
                    <span style={s.infoLabel}>Target User:</span>
                    <span style={s.infoValue}>
                      {topupResult.targetUser.name} ({topupResult.targetUser.userID})
                    </span>
                  </div>
                )}

                {topupResult.targetUser?.id && (
                  <div style={s.infoRow}>
                    <span style={s.infoLabel}>User Internal ID:</span>
                    <span style={s.infoValue}>#{topupResult.targetUser.id}</span>
                  </div>
                )}

                {topupResult.investment && (
                  <>
                    <div style={s.infoRow}>
                      <span style={s.infoLabel}>Total Invested:</span>
                      <span style={s.infoValue}>{money(topupResult.investment.totalInvested)}</span>
                    </div>
                    <div style={s.infoRow}>
                      <span style={s.infoLabel}>Active Investment:</span>
                      <span style={s.infoValue}>{money(topupResult.investment.activeInvestment)}</span>
                    </div>
                  </>
                )}

                {topupResult.depositTransactionId && (
                  <div style={s.infoRow}>
                    <span style={s.infoLabel}>Deposit Txn ID:</span>
                    <span style={s.infoValue}>#{topupResult.depositTransactionId}</span>
                  </div>
                )}
              </div>

              <div style={{ marginTop: 14 }}>
                <div style={s.label}>Raw API Response Data:</div>
                <pre style={s.pre}>{JSON.stringify(topupResult, null, 2)}</pre>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "40px 20px", color: "#666" }}>
              
              <div style={{ fontSize: 16, fontWeight: 800, color: "#333" }}>
                Ready to Process Investment
              </div>
              <div style={{ fontSize: 13, marginTop: 6 }}>
                Fill in the user ID, top-up amount, and remark on the left, then click "Add Investment Top Up".
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------- STYLES ----------------
const s = withAdminTheme({
  page: {
    padding: 20,
    minHeight: "100vh",
    background: "#f4f6f8",
    color: "#111",
    fontFamily: "Segoe UI, Inter, system-ui, -apple-system, Arial",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: 12,
    flexWrap: "wrap",
    marginBottom: 16,
  },
  h1: { fontSize: 22, fontWeight: 950, color: "#111" },
  sub: { fontSize: 13, color: "#666", marginTop: 4 },

  grid: { display: "grid", gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 },

  card: {
    background: "#fff",
    borderRadius: 14,
    padding: 20,
    boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
    border: "1px solid rgba(0,0,0,0.06)",
  },

  cardTitle: { fontSize: 16, fontWeight: 950, color: "#111", marginBottom: 16 },

  input: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #ddd",
    outline: "none",
    fontWeight: 700,
    background: "#fff",
    color: "#111",
    boxSizing: "border-box",
  },

  btn: {
    padding: "10px 14px",
    borderRadius: 10,
    border: "1px solid #ddd",
    background: "#fff",
    cursor: "pointer",
    fontWeight: 900,
    whiteSpace: "nowrap",
    color: "#111",
  },

  presetBtn: {
    padding: "6px 12px",
    borderRadius: 8,
    border: "1px solid #ddd",
    cursor: "pointer",
    fontSize: 12,
    fontWeight: 800,
  },

  primaryBig: {
    padding: "14px 16px",
    borderRadius: 12,
    border: "1px solid #111",
    background: "linear-gradient(135deg,#111,#2b2b2b)",
    color: "#fff",
    fontWeight: 950,
    fontSize: 15,
  },

  smallBtn: {
    padding: "4px 8px",
    borderRadius: 6,
    border: "1px solid #ccc",
    background: "#fff",
    cursor: "pointer",
    fontSize: 12,
  },

  label: { fontSize: 13, color: "#444", fontWeight: 900, marginBottom: 6, display: "block" },
  help: { fontSize: 12, color: "#777", marginTop: 4, fontWeight: 700 },

  list: { marginTop: 8, display: "grid", gap: 6 },
  listItemBtn: {
    textAlign: "left",
    padding: 10,
    borderRadius: 10,
    border: "1px solid #eee",
    background: "#fafafa",
    cursor: "pointer",
    width: "100%",
  },

  selectedBox: {
    marginTop: 8,
    padding: 10,
    borderRadius: 10,
    background: "#e6f4ea",
    border: "1px solid #c9e6d1",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },

  alert: { marginBottom: 16, padding: 14, borderRadius: 12, fontWeight: 900, border: "1px solid" },
  alertOk: { background: "#ecfff1", borderColor: "#b9f6c7", color: "#0f7a2f" },
  alertErr: { background: "#fff0f0", borderColor: "#ffd2d2", color: "#b00020" },

  muted: { fontSize: 12, color: "rgba(0,0,0,.65)", marginTop: 4, fontWeight: 700 },
  muted2: { fontSize: 12, color: "#666", marginTop: 6 },

  successCard: {
    padding: 16,
    borderRadius: 12,
    background: "#f0faf2",
    border: "1px solid #b9f6c7",
  },
  infoRow: {
    display: "flex",
    justifyContent: "space-between",
    padding: "6px 0",
    borderBottom: "1px dashed #c9e6d1",
    fontSize: 14,
  },
  infoLabel: { fontWeight: 700, color: "#444" },
  infoValue: { fontWeight: 950, color: "#111" },

  pre: {
    background: "#0b1020",
    color: "#e9eefc",
    padding: 14,
    borderRadius: 10,
    overflowX: "auto",
    fontSize: 12,
    marginTop: 6,
  },
});
