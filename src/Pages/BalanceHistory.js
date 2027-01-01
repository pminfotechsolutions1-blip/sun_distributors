import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import LogoSpinner from "../components/LogoSpinner";
import SpotWithdrawModal from "../components/SpotWithdrawModal";

const money = (v) => `₹${Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtDay = (d) => {
  if (!d) return "-";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return String(d);
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const CONFIG = {
  roi: {
    title: "ROI Transactions",
    icon: "",
    gradient: "linear-gradient(135deg, #b45309 0%, #f59e0b 100%)",
    balanceKey: "roiBalance",
    userUrl: "/api/investment/roi-history",
    adminUrl: (id) => `/api/investment/admin/roi-history/${id}`,
  },
  referral: {
    title: "Referral Transactions",
    icon: "",
    gradient: "linear-gradient(135deg, #9f1239 0%, #e11d48 100%)",
    balanceKey: "referralBalance",
    userUrl: "/api/investment/referral-history",
    adminUrl: (id) => `/api/investment/admin/referral-history/${id}`,
  },
  withdrawal: {
    title: "Withdrawal History",
    icon: "",
    gradient: "linear-gradient(135deg, #a67c00 0%, #d4a900 50%, #ffd700 100%)",
    userUrl: "/api/investment/withdrawal-history",
    adminUrl: (id) => `/api/investment/admin/withdrawal-history/${id}`,
  },
  available: {
    title: "Available Balance History",
    icon: "",
    gradient: "linear-gradient(135deg, #9d0099 0%, #d100cc 50%, #ff00ff 100%)",
    userUrl: "/api/investment/available-balance-history",
    adminUrl: (id) => `/api/investment/admin/available-balance-history/${id}`,
  },
};

const humanize = (v) =>
  String(v || "")
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

/**
 * Transaction history for ROI / Referral / Withdrawal / Available balance.
 * type: "roi" | "referral" | "withdrawal" | "available"; admin: true when viewing a user's history from admin panel (uses :userID param).
 */
export default function BalanceHistory({ type = "roi", admin = false }) {
  const navigate = useNavigate();
  const { userID } = useParams();
  const cfg = CONFIG[type] || CONFIG.roi;

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [data, setData] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [spotOpen, setSpotOpen] = useState(false);

  // Users can withdraw their referral (SPOT) balance straight from the referral history page
  const canWithdrawSpot = type === "referral" && !admin && Number(data?.referralBalance || 0) > 0;

  useEffect(() => {
    setPage(1);
  }, [type, userID]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setErr("");
        const url = admin ? cfg.adminUrl(userID) : cfg.userUrl;
        const res = await axiosInstance.get(`${url}?page=${page}&limit=10`);
        if (res?.data?.success === false) throw new Error(res.data.message || "Failed to load transactions");
        setData(res?.data || {});
      } catch (e) {
        setErr(e?.response?.data?.message || e?.message || "Failed to load transactions");
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, admin, userID, page, reloadKey]);

  const goBack = () => {
    if (admin) navigate(`/admin/user-investment/${userID}`);
    else navigate("/InvestmentPlan?tab=wallet");
  };

  const txns = data?.transactions || [];
  const totalPages = data?.totalPages || 1;

  const SUMMARY = {
    roi: [
      { label: "ROI Balance", value: money(data?.roiBalance) },
      { label: "Total Credited", value: money(data?.totalCredited) },
      { label: "Cycle Starts After", value: fmtDay(data?.cycleStartAfter) },
    ],
    referral: [
      { label: "Referral Balance", value: money(data?.referralBalance) },
      { label: "Total Earned", value: money(data?.totalEarned) },
      { label: "Total Withdrawn", value: money(data?.totalWithdrawn) },
    ],
    withdrawal: [
      { label: "Total Withdrawn", value: money(data?.totalWithdrawn) },
      { label: "Net Paid", value: money(data?.totalNetPaid) },
      { label: "Pending", value: money(data?.pendingAmount) },
      { label: "Rejected", value: money(data?.rejectedAmount) },
    ],
    available: [
      { label: "Available Balance", value: money(data?.availableBalance) },
      { label: "Total Credited", value: money(data?.totalCredited) },
      { label: "Total Debited", value: money(data?.totalDebited) },
    ],
  };
  const summary = SUMMARY[type] || SUMMARY.roi;

  return (
    <div style={s.outer} className="bh-page">
      <style>{`
        @media (max-width: 640px) {
          .bh-page .bh-hero { grid-template-columns: repeat(3, 1fr) !important; gap: 8px !important; padding: 14px !important; }
          .bh-page .bh-hero-label { font-size: 9.5px !important; }
          .bh-page .bh-hero-val { font-size: 15px !important; }
          .bh-page .bh-title { font-size: 18px !important; }
          .bh-page .bh-hero.bh-hero-4 { grid-template-columns: 1fr 1fr !important; }
          .bh-page .bh-hero > button { justify-self: stretch !important; font-size: 13px !important; }
        }
      `}</style>
      <div style={s.page}>
      <div style={s.header}>
        <button style={s.backBtn} onClick={goBack}>← Back</button>
        <div>
          <div style={s.title} className="bh-title">{cfg.title}</div>
          {admin && <div style={s.sub}>User ID: {userID}</div>}
        </div>
      </div>

      <div
        style={{ ...s.hero, background: cfg.gradient, gridTemplateColumns: `repeat(${summary.length}, 1fr)` }}
        className={`bh-hero ${summary.length === 4 ? "bh-hero-4" : ""}`}
      >
        {summary.map((item) => (
          <div key={item.label} style={s.heroItem}>
            <div style={s.heroLabel} className="bh-hero-label">{item.label}</div>
            <div style={s.heroVal} className="bh-hero-val">{loading && !data ? "…" : item.value}</div>
          </div>
        ))}
        {canWithdrawSpot && (
          <button type="button" style={s.withdrawBtn} onClick={() => setSpotOpen(true)}>
            Withdraw Referral Balance
          </button>
        )}
      </div>

      <SpotWithdrawModal
        open={spotOpen}
        balance={data?.referralBalance}
        onClose={() => setSpotOpen(false)}
        onSuccess={() => setReloadKey((k) => k + 1)}
        onGoToBank={() => navigate("/InvestmentPlan?tab=bank")}
      />

      <div style={s.card}>
        <div style={s.cardHead}>
          <span style={s.cardTitle}>Transactions</span>
          <span style={s.pageBadge}>Page {data?.currentPage || page} of {totalPages}</span>
        </div>

        {err && <div style={s.alert}>{err}</div>}

        {loading ? (
          <div style={s.center}><LogoSpinner /></div>
        ) : txns.length === 0 ? (
          <div style={s.center}>No transactions found.</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={s.table}>
              <thead>
                <tr>
                  <th style={s.th}>Amount</th>
                  <th style={s.th}>Description</th>
                  <th style={s.th}>Date &amp; Time</th>
                </tr>
              </thead>
              <tbody>
                {txns.map((t) => {
                  // Withdrawal history rows have no type — every row is a debit
                  const isDebit = type === "withdrawal" || String(t.type).toUpperCase() === "DEBIT";
                  return (
                    <tr key={t.id} style={s.tr}>
                      <td style={s.td}>
                        <span style={{ ...s.amt, ...(isDebit ? s.amtDebit : s.amtCredit) }}>
                          {isDebit ? "−" : "+"} {money(t.amount)}
                        </span>
                      </td>
                      <td style={{ ...s.td, whiteSpace: "normal" }}>
                        {type === "withdrawal" || type === "available" ? (
                          <>
                            <div style={s.desc}>
                              {t.description || humanize(t.category) || "Transaction"}
                              {t.status && <span style={{ ...s.tag, ...statusStyle(t.status) }}>{t.status}</span>}
                              {t.category && type === "available" && <span style={s.idTag}>{humanize(t.category)}</span>}
                              {t.source && <span style={s.idTag}>{humanize(t.source)}</span>}
                            </div>
                            {t.netAmount != null && (
                              <div style={s.meta}>
                                Net paid <b>{money(t.netAmount)}</b>
                                {t.totalDeduction != null && <> · Deduction {money(t.totalDeduction)}</>}
                                {(t.gstAmount != null || t.adminFeeAmount != null) && (
                                  <> (GST {money(t.gstAmount)} + Admin fee {money(t.adminFeeAmount)})</>
                                )}
                              </div>
                            )}
                            {t.transactionId && <div style={s.meta}>Txn ID: <b>{t.transactionId}</b></div>}
                            {t.adminNote && <div style={s.meta}>Admin note: {t.adminNote}</div>}
                          </>
                        ) : type === "roi" ? (
                          <>
                            <div style={s.desc}>{t.description || "Daily ROI payout"}</div>
                            <div style={s.meta}>
                              For {fmtDay(t.forDate)}
                              {t.activeInvestment != null && <> · Active investment {money(t.activeInvestment)}</>}
                            </div>
                          </>
                        ) : isDebit ? (
                          <>
                            <div style={s.desc}>
                              Withdrawal <span style={{ ...s.tag, ...statusStyle(t.status) }}>{t.status}</span>
                            </div>
                            {t.netAmount != null && <div style={s.meta}>Net amount {money(t.netAmount)}</div>}
                          </>
                        ) : (
                          <>
                            <div style={s.desc}>
                              Referral commission{t.fromName ? ` from ${t.fromName}` : ""}
                              {t.fromUserID && <span style={s.idTag}>{t.fromUserID}</span>}
                            </div>
                            {t.investmentAmount != null && <div style={s.meta}>Investment of {money(t.investmentAmount)}</div>}
                          </>
                        )}
                      </td>
                      <td style={s.td}>
                        <div style={s.date}>{fmtDay(t.date)}</div>
                        <div style={s.meta}>{t.time || "-"}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div style={s.pager}>
            <button style={s.pageBtn} disabled={!data?.hasPrevPage || loading} onClick={() => setPage((p) => p - 1)}>← Prev</button>
            <span style={s.meta}>Page {page} of {totalPages}</span>
            <button style={s.pageBtn} disabled={!data?.hasNextPage || loading} onClick={() => setPage((p) => p + 1)}>Next →</button>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}

const statusStyle = (status) => {
  const st = String(status || "").toUpperCase();
  if (st === "APPROVED") return { background: "#dcfce7", color: "#166534" };
  if (st === "REJECTED") return { background: "#fee2e2", color: "#b91c1c" };
  return { background: "#fef3c7", color: "#92400e" };
};

const s = {
  outer: { background: "#f4f6f8", minHeight: "100vh", fontFamily: "Segoe UI, Inter, system-ui, -apple-system, Arial", color: "#0f172a" },
  page: { maxWidth: 1200, margin: "0 auto", padding: "24px 16px 90px" },
  header: { display: "flex", alignItems: "center", gap: 14, marginBottom: 18 },
  backBtn: { padding: "8px 14px", borderRadius: 10, border: "1px solid #cbd5e1", background: "#fff", fontWeight: 700, cursor: "pointer" },
  title: { fontSize: 22, fontWeight: 900, color: "#0f172a" },
  sub: { fontSize: 13, color: "#64748b", marginTop: 2 },
  hero: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, padding: 22, borderRadius: 16, color: "#fff", marginBottom: 20, boxShadow: "0 10px 25px rgba(0,0,0,0.12)" },
  heroItem: { minWidth: 0 },
  // spans the full hero grid row, under the summary values
  withdrawBtn: {
    gridColumn: "1 / -1",
    justifySelf: "start",
    padding: "10px 18px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.55)",
    background: "rgba(255,255,255,0.95)",
    color: "#be123c",
    fontWeight: 900,
    fontSize: 14,
    cursor: "pointer",
    boxShadow: "0 6px 16px rgba(0,0,0,0.18)",
  },
  heroLabel: { fontSize: 12, fontWeight: 800, textTransform: "uppercase", opacity: 0.9 },
  heroVal: { fontSize: 24, fontWeight: 900, marginTop: 4 },
  card: { background: "#fff", borderRadius: 16, border: "1px solid #e2e8f0", overflow: "hidden" },
  cardHead: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px", borderBottom: "1px solid #e2e8f0" },
  cardTitle: { fontSize: 17, fontWeight: 900, color: "#0f172a" },
  pageBadge: { fontSize: 12, fontWeight: 800, color: "#1e3a8a", background: "#e0f2fe", borderRadius: 999, padding: "4px 12px" },
  alert: { margin: 16, padding: 12, borderRadius: 10, background: "#fff0f0", border: "1px solid #ffd2d2", color: "#b00020", fontWeight: 700 },
  center: { padding: 40, textAlign: "center", color: "#475569", fontWeight: 700 },
  table: { width: "100%", borderCollapse: "collapse" },
  th: { textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 800, textTransform: "uppercase", color: "#fff", background: "linear-gradient(90deg, #1e3a8a, #2563eb)", whiteSpace: "nowrap" },
  tr: { borderBottom: "1px solid #f1f5f9" },
  td: { padding: "12px 16px", fontSize: 13, color: "#0f172a", verticalAlign: "middle", whiteSpace: "nowrap" },
  amt: { display: "inline-block", padding: "5px 12px", borderRadius: 999, fontWeight: 800, border: "1px solid" },
  amtCredit: { background: "#ecfdf5", color: "#047857", borderColor: "#a7f3d0" },
  amtDebit: { background: "#fff1f2", color: "#be123c", borderColor: "#fecdd3" },
  desc: { fontWeight: 700 },
  meta: { fontSize: 12, color: "#64748b", marginTop: 2 },
  date: { fontWeight: 800 },
  tag: { marginLeft: 6, fontSize: 11, fontWeight: 800, padding: "2px 8px", borderRadius: 999 },
  idTag: { marginLeft: 6, fontSize: 11, fontWeight: 800, padding: "2px 8px", borderRadius: 6, background: "#e0f2fe", color: "#0369a1" },
  pager: { display: "flex", justifyContent: "center", alignItems: "center", gap: 14, padding: 14, borderTop: "1px solid #e2e8f0" },
  pageBtn: { padding: "8px 14px", borderRadius: 10, border: "1px solid #cbd5e1", background: "#fff", fontWeight: 700, cursor: "pointer" },
};
