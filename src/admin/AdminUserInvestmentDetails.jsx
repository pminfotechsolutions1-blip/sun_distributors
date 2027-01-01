import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import LogoSpinner from "../components/LogoSpinner";
import { withAdminTheme } from "./adminTheme";

const money = (v) => `₹${Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtDate = (iso) => {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return String(iso);
  }
};

const safe = (v, fb = "-") => (v === null || v === undefined || v === "" ? fb : v);

export default function AdminUserInvestmentDetails() {
  const navigate = useNavigate();
  const { userID } = useParams();

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [data, setData] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const u = JSON.parse(localStorage.getItem("user") || "null");
    const role = String(u?.role || "").toUpperCase();
    if (!token || !(role.includes("ADMIN") || role.includes("STAFF"))) {
      navigate("/login", { replace: true });
      return;
    }

    if (userID) {
      fetchUserInvestment();
    } else {
      setErr("No User ID provided in URL.");
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userID, navigate]);

  const fetchUserInvestment = async () => {
    try {
      setLoading(true);
      setErr("");
      const res = await axiosInstance.get(`/api/investment/admin/user-investment/${userID}`);
      const resData = res?.data || {};

      if (resData?.success || res?.status === 200) {
        setData(resData);
      } else {
        setErr(resData?.msg || `Failed to fetch investment details for user ID ${userID}`);
      }
    } catch (e) {
      console.error(`GET /api/investment/admin/user-investment/${userID} error:`, e);
      setErr(
        e?.response?.data?.msg ||
        e?.response?.data?.message ||
        `Failed to load investment details for user ID: ${userID}`
      );
    } finally {
      setLoading(false);
    }
  };

  const targetUser = data?.targetUser;
  const investment = data?.investment;
  const transactions = Array.isArray(data?.transactions) ? data.transactions : [];

  return (
    <div style={s.page}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .table-responsive-container {
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          border-radius: 12px;
          border: 1px solid #e2e8f0;
        }
        .table-responsive-container table {
          min-width: 600px;
          width: 100%;
        }
        .table-responsive-container th,
        .table-responsive-container td {
          white-space: nowrap !important;
        }
        @media (max-width: 768px) {
          .mobile-hide-icon { display: none !important; }
          .mobile-hide-text { display: none !important; }
          .mobile-hide-refresh { display: none !important; }
          .stats-grid { grid-template-columns: repeat(2, 1fr) !important; gap: 10px !important; }
        }
        @media (max-width: 500px) {
          .stats-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }
      `}</style>

      {/* Page Header */}
      <div style={s.header}>
        <div>
          <div style={s.h1}>User Investment Details</div>
          <div style={s.sub} className="mobile-hide-text">
            Showing complete investment wallet & transaction history for User ID: <b>{userID}</b>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button style={s.btn} onClick={() => navigate("/admin/investments")}>
            ← All Investments
          </button>
          <button style={s.btn} onClick={() => navigate("/admin/dashboard")}>
            ← Dashboard
          </button>
          {targetUser && (
            <button
              style={s.btnPrimary}
              onClick={() =>
                navigate("/admin/topup", {
                  state: { userID: targetUser.userID || targetUser.id },
                })
              }
            >
              + Add Investment Top Up
            </button>
          )}
          <button style={s.btn} className="mobile-hide-refresh" onClick={fetchUserInvestment} disabled={loading}>
            {loading ? <LogoSpinner size="sm" inline={true} label="Loading..." /> : "↺ Refresh"}
          </button>
        </div>
      </div>

      {/* Alerts */}
      {err && <div style={{ ...s.alert, ...s.alertErr }}>{err}</div>}

      {loading ? (
        <div style={s.card}>
          <div style={s.loadingBox}>
            <LogoSpinner label="Loading user investment details..." /></div>
        </div>
      ) : !data ? (
        <div style={s.card}>
          <div style={s.emptyBox}>No data found for user ID {userID}</div>
        </div>
      ) : (
        <>
          {/* User Profile Header Card */}
          {targetUser && (
            <div style={s.userBanner}>
              <div style={s.userAvatar} className="mobile-hide-icon">
                {(targetUser.name || "U")[0].toUpperCase()}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 20, fontWeight: 950 }}>{targetUser.name}</span>
                  <span style={s.userIdBadge}>User ID: {targetUser.userID || targetUser.id}</span>
                  <span style={s.userInternalId} className="mobile-hide-text">Internal ID: #{targetUser.id}</span>
                  {investment?.status && (
                    <span
                      style={{
                        ...s.statusPill,
                        background: investment.status === "ACTIVE" ? "#e6f4ea" : "#fef3c7",
                        color: investment.status === "ACTIVE" ? "#166534" : "#92400e",
                        borderColor: investment.status === "ACTIVE" ? "#b9f6c7" : "#fcd34d",
                      }}
                    >
                      ● {investment.status}
                    </span>
                  )}
                </div>
                <div style={s.userMetaRow} className="mobile-hide-text">
                  <span>Phone: {safe(targetUser.phone)}</span>
                  <span>Email: {safe(targetUser.email)}</span>
                  <span>Sponsor ID: {safe(targetUser.sponsorId, "None")}</span>
                </div>
              </div>
            </div>
          )}

          {/* Investment Summary Cards */}
          {investment && (
            <div style={{ marginTop: 20 }}>
              <h3 style={s.sectionTitle}>Investment Portfolio Summary</h3>
              <div style={s.statsGrid} className="stats-grid">
                <div style={{ ...s.sumCard, borderColor: "#cbd5e1", background: "#fff" }}>
                  <div style={s.sumLabel}>Total Invested</div>
                  <div style={{ ...s.sumVal, color: "#111" }}>{money(investment.totalInvested)}</div>
                  <div style={s.sumSub} className="mobile-hide-text">Lifetime capital invested</div>
                </div>

                <div style={{ ...s.sumCard, borderColor: "#b9f6c7", background: "#f0fdf4" }}>
                  <div style={s.sumLabel}>Active Investment</div>
                  <div style={{ ...s.sumVal, color: "#166534" }}>{money(investment.activeInvestment)}</div>
                  <div style={s.sumSub} className="mobile-hide-text">Currently active pool</div>
                </div>

                <div style={{ ...s.sumCard, borderColor: "#e9d5ff", background: "#faf5ff", cursor: "pointer" }} onClick={() => navigate(`/admin/roi-history/${userID}`)} title="View ROI transactions">
                  <div style={s.sumLabel}>ROI Balance </div>
                  <div style={{ ...s.sumVal, color: "#7e22ce" }}>{money(investment.roiBalance)}</div>
                  <div style={s.sumSub} className="mobile-hide-text">Earned return on investment</div>
                </div>

                <div style={{ ...s.sumCard, borderColor: "#fecdd3", background: "#fff1f2", cursor: "pointer" }} onClick={() => navigate(`/admin/referral-history/${userID}`)} title="View referral transactions">
                  <div style={s.sumLabel}>Referral Balance </div>
                  <div style={{ ...s.sumVal, color: "#be123c" }}>{money(investment.spotBalance ?? investment.referralBalance)}</div>
                  <div style={s.sumSub} className="mobile-hide-text">Direct referral bonus</div>
                </div>

                <div style={{ ...s.sumCard, borderColor: "#fed7aa", background: "#fff7ed", cursor: "pointer" }} onClick={() => navigate(`/admin/level-incentives/${userID}`)} title="View level-wise incentives">
                  <div style={s.sumLabel}>Commission Balance </div>
                  <div style={{ ...s.sumVal, color: "#c2410c" }}>{money(investment.commissionBalance)}</div>
                  <div style={s.sumSub} className="mobile-hide-text">Direct & team commissions</div>
                </div>

                <div style={{ ...s.sumCard, borderColor: "#a7f3d0", background: "#ecfdf5", cursor: "pointer" }} onClick={() => navigate(`/admin/available-balance-history/${userID}`)} title="View available balance history">
                  <div style={s.sumLabel}>Available Balance </div>
                  <div style={{ ...s.sumVal, color: "#047857" }}>
                    {money(
                      investment.availableBalance !== undefined && investment.availableBalance !== null
                        ? investment.availableBalance
                        : (Number(investment.roiBalance || 0) + Number(investment.commissionBalance || 0))
                    )}
                  </div>
                  <div style={s.sumSub} className="mobile-hide-text">Ready for withdrawal</div>
                </div>

                <div style={{ ...s.sumCard, borderColor: "#fecdd3", background: "#fff1f2", cursor: "pointer" }} onClick={() => navigate(`/admin/withdrawal-history/${userID}`)} title="View withdrawal history">
                  <div style={s.sumLabel}>Total Withdrawn </div>
                  <div style={{ ...s.sumVal, color: "#be123c" }}>{money(investment.totalWithdrawn)}</div>
                  <div style={s.sumSub} className="mobile-hide-text">Total earnings paid out</div>
                </div>
              </div>

              {/* Extra Dates Info */}
              <div style={s.dateMetaCard} className="mobile-hide-text">
                <div>
                  Investment Record Created: <b>{fmtDate(investment.createdAt)}</b>
                </div>
                <div>
                  Last Updated: <b>{fmtDate(investment.updatedAt)}</b>
                </div>
              </div>
            </div>
          )}

          {/* Transactions List */}
          <div style={{ marginTop: 24 }}>
            <h3 style={s.sectionTitle}>
              Investment Transactions ({transactions.length})
            </h3>

            <div style={s.card}>
              {transactions.length === 0 ? (
                <div style={s.emptyBox}>No investment transactions recorded for this user.</div>
              ) : (
                <div className="table-responsive-container" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                  <table style={s.table}>
                    <thead>
                      <tr>
                        <th style={s.th}>Txn ID</th>
                        <th style={s.th}>Type</th>
                        <th style={s.th}>Amount</th>
                        <th style={s.th}>Description & Remarks</th>
                        <th style={s.th}>Date & Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((tx) => {
                        const isDeposit = String(tx.type).toUpperCase() === "DEPOSIT";
                        const isWithdrawal = String(tx.type).toUpperCase() === "WITHDRAWAL";
                        const remark = tx?.meta?.remark || tx?.description || "-";
                        const adminName = tx?.meta?.adminName;

                        return (
                          <tr key={tx.id || Math.random()} style={s.tr}>
                            <td style={s.td}>
                              <span style={s.idBadge}>#{tx.id}</span>
                            </td>
                            <td style={s.td}>
                              <span
                                style={{
                                  ...s.statusPill,
                                  background: isDeposit
                                    ? "#e6f4ea"
                                    : isWithdrawal
                                      ? "#fde7ea"
                                      : "#f1f5f9",
                                  color: isDeposit
                                    ? "#166534"
                                    : isWithdrawal
                                      ? "#b91c1c"
                                      : "#334155",
                                  borderColor: isDeposit
                                    ? "#b9f6c7"
                                    : isWithdrawal
                                      ? "#f4b9c2"
                                      : "#cbd5e1",
                                }}
                              >
                                {tx.type || "TRANSACTION"}
                              </span>
                            </td>
                            <td style={s.td}>
                              <span
                                style={{
                                  fontWeight: 950,
                                  fontSize: 14,
                                  color: isDeposit
                                    ? "#166534"
                                    : isWithdrawal
                                      ? "#b91c1c"
                                      : "#111",
                                }}
                              >
                                {isDeposit ? "+ " : isWithdrawal ? "- " : ""}
                                {money(tx.amount)}
                              </span>
                            </td>
                            <td style={s.td}>
                              <div style={{ fontWeight: 800, color: "#333" }}>{remark}</div>
                              {adminName && (
                                <div style={{ fontSize: 11, color: "#666", marginTop: 2 }}>
                                  Processed by Admin: <b>{adminName}</b>
                                </div>
                              )}
                            </td>
                            <td style={s.td}>{fmtDate(tx.createdAt)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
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
    marginBottom: 18,
  },
  h1: { fontSize: 22, fontWeight: 950, color: "#111" },
  sub: { fontSize: 13, color: "#666", marginTop: 4 },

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
  btnPrimary: {
    padding: "10px 16px",
    borderRadius: 10,
    border: "1px solid #111",
    background: "#111",
    color: "#fff",
    cursor: "pointer",
    fontWeight: 950,
    whiteSpace: "nowrap",
  },

  card: {
    background: "#fff",
    borderRadius: 14,
    padding: 16,
    boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
    border: "1px solid rgba(0,0,0,0.06)",
  },

  alert: { marginBottom: 16, padding: 14, borderRadius: 12, fontWeight: 900, border: "1px solid" },
  alertErr: { background: "#fff0f0", borderColor: "#ffd2d2", color: "#b00020" },

  loadingBox: { padding: 40, textAlign: "center", fontWeight: 700, color: "#555" },
  emptyBox: { padding: 40, textAlign: "center", color: "#555", fontWeight: 700 },

  spinner: {
    width: 16,
    height: 16,
    borderRadius: "50%",
    border: "2px solid #cbd5e1",
    borderTopColor: "#111",
    animation: "spin .7s linear infinite",
    display: "inline-block",
    marginRight: 8,
  },

  userBanner: {
    background: "#0f172a",
    color: "#fff",
    borderRadius: 16,
    padding: 20,
    display: "flex",
    alignItems: "center",
    gap: 18,
    flexWrap: "wrap",
    boxShadow: "0 4px 16px rgba(15,23,42,0.15)",
  },
  userAvatar: {
    width: 56,
    height: 56,
    borderRadius: "50%",
    background: "linear-gradient(135deg, #c9a84c, #eab308)",
    color: "#0f172a",
    fontSize: 24,
    fontWeight: 950,
    display: "grid",
    placeItems: "center",
    flexShrink: 0,
  },
  userIdBadge: {
    background: "rgba(255,255,255,0.18)",
    padding: "4px 10px",
    borderRadius: 6,
    fontSize: 12,
    fontWeight: 800,
    color: "#fff",
  },
  userInternalId: {
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: 700,
  },
  userMetaRow: {
    marginTop: 8,
    fontSize: 13,
    color: "#94a3b8",
    display: "flex",
    gap: 18,
    flexWrap: "wrap",
    fontWeight: 700,
  },

  sectionTitle: { fontSize: 16, fontWeight: 950, color: "#111", marginBottom: 12 },

  statsGrid: {
    display: "grid",
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: 12,
  },
  sumCard: {
    padding: 16,
    borderRadius: 12,
    border: "1px solid",
    boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
  },
  sumLabel: { fontSize: 12, fontWeight: 700, color: "#555" },
  sumVal: { fontSize: 22, fontWeight: 950, marginTop: 4 },
  sumSub: { fontSize: 11, color: "#777", marginTop: 4, fontWeight: 600 },

  dateMetaCard: {
    marginTop: 12,
    background: "#fff",
    padding: "10px 14px",
    borderRadius: 10,
    border: "1px solid #e2e8f0",
    display: "flex",
    justifyContent: "space-between",
    fontSize: 12,
    color: "#555",
    flexWrap: "wrap",
    gap: 8,
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
    background: "#fff",
    borderRadius: 10,
    overflow: "hidden",
  },
  th: {
    textAlign: "left",
    padding: "12px 14px",
    borderBottom: "2px solid #f1f5f9",
    fontSize: 12,
    color: "#64748b",
    fontWeight: 900,
    background: "#f8fafc",
    whiteSpace: "nowrap",
  },
  tr: { borderBottom: "1px solid #f1f5f9" },
  td: { padding: "12px 14px", fontSize: 13, color: "#111", verticalAlign: "middle", whiteSpace: "nowrap" },

  idBadge: {
    fontWeight: 900,
    background: "#f1f5f9",
    color: "#334155",
    padding: "3px 8px",
    borderRadius: 6,
    fontSize: 12,
  },
  statusPill: {
    fontSize: 11,
    fontWeight: 900,
    padding: "3px 9px",
    borderRadius: 999,
    border: "1px solid",
    display: "inline-block",
  },
});
