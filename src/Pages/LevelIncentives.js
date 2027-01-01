import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import LogoSpinner from "../components/LogoSpinner";

const money = (v) => `₹${Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtDay = (d) => {
  if (!d) return "-";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return String(d);
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const LEVEL_GRADIENTS = [
  ["#4f46e5", "#3b82f6"],
  ["#059669", "#10b981"],
  ["#d97706", "#f59e0b"],
  ["#7c3aed", "#a855f7"],
  ["#dc2626", "#f43f5e"],
  ["#0f766e", "#14b8a6"],
  ["#db2777", "#ec4899"],
  ["#c2410c", "#f97316"],
];
const gradientFor = (level) => {
  const [a, b] = LEVEL_GRADIENTS[(Number(level) - 1 + LEVEL_GRADIENTS.length) % LEVEL_GRADIENTS.length] || LEVEL_GRADIENTS[0];
  return `linear-gradient(135deg, ${a} 0%, ${b} 100%)`;
};

/* Pick the first array in the response under any of the given keys */
const pickList = (data, keys) => {
  for (const k of keys) if (Array.isArray(data?.[k])) return data[k];
  return [];
};

/**
 * Level-wise incentive drill-down:
 *   levels → members of a level → a member's incentive transactions.
 * admin: true reads the :userID route param and uses the admin endpoints.
 */
export default function LevelIncentives({ admin = false }) {
  const navigate = useNavigate();
  const { userID, level, memberId } = useParams();

  const view = memberId ? "transactions" : level ? "members" : "levels";

  const [page, setPage] = useState(1);
  const [order, setOrder] = useState("asc");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [data, setData] = useState(null);

  const base = admin ? `/admin/level-incentives/${userID}` : "/level-incentives";
  const apiBase = admin ? `/api/investment/admin/level-incentives/${userID}` : "/api/investment/level-incentives";

  useEffect(() => {
    setPage(1);
  }, [view, level, memberId, userID]);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setErr("");
        let url = apiBase;
        if (view === "members") url += `/${level}/members?page=${page}&limit=10`;
        if (view === "transactions") url += `/${level}/members/${memberId}/transactions?page=${page}&limit=10&order=${order}`;
        const res = await axiosInstance.get(url);
        if (res?.data?.success === false) throw new Error(res.data.message || "Failed to load incentives");
        setData(res?.data || {});
      } catch (e) {
        setData(null);
        setErr(e?.response?.data?.message || e?.message || "Failed to load incentives");
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, level, memberId, userID, page, order, admin]);

  const goBack = () => {
    if (view === "transactions") navigate(`${base}/${level}`);
    else if (view === "members") navigate(base);
    else if (admin) navigate(`/admin/user-investment/${userID}`);
    else navigate("/InvestmentPlan?tab=wallet");
  };

  const userName = data?.user?.name || data?.user?.fullName;
  const totalPages = data?.totalPages || 1;

  const title =
    view === "levels"
      ? "Level Incentives"
      : view === "members"
      ? `Level ${level} Members`
      : `${data?.member?.name || "Member"} — Level ${level}`;

  return (
    <div style={s.outer} className="li-page">
      <style>{`
        .li-level-card, .li-row-click { transition: transform .18s ease, box-shadow .18s ease !important; }
        .li-level-card:hover { transform: translateY(-4px); }
        .li-row-click:hover { background: #f5f7ff; }
        @media (max-width: 640px) {
          .li-page .li-levels { grid-template-columns: 1fr 1fr !important; gap: 10px !important; }
          .li-page .li-level-card { padding: 14px !important; }
          .li-page .li-level-big { font-size: 18px !important; }
          .li-page .li-title { font-size: 18px !important; }
          .li-page .li-hide-sm { display: none !important; }
        }
        @media (max-width: 360px) {
          .li-page .li-levels { grid-template-columns: 1fr !important; }
        }
      `}</style>

      <div style={s.page}>
        <div style={s.header}>
          <button style={s.backBtn} onClick={goBack}>← Back</button>
          <div style={{ minWidth: 0 }}>
            <div style={s.title} className="li-title">{title}</div>
            <div style={s.sub}>
              {admin && <>User: {userName ? `${userName} (${userID})` : userID}</>}
              {view === "transactions" && data?.member?.userID && <> {admin ? "· " : ""}Member ID: {data.member.userID}</>}
            </div>
          </div>
        </div>

        {err && <div style={s.alert}>{err}</div>}

        {loading ? (
          <div style={s.center}><LogoSpinner /></div>
        ) : view === "levels" ? (
          <LevelsView data={data} onOpen={(lv) => navigate(`${base}/${lv}`)} />
        ) : view === "members" ? (
          <MembersView data={data} level={level} onOpen={(m) => navigate(`${base}/${level}/members/${m.id ?? m.userID}`)} />
        ) : (
          <TransactionsView data={data} level={level} order={order} onToggleOrder={() => { setOrder((o) => (o === "asc" ? "desc" : "asc")); setPage(1); }} />
        )}

        {view !== "levels" && !loading && totalPages > 1 && (
          <div style={s.pager}>
            <button style={s.pageBtn} disabled={!data?.hasPrevPage} onClick={() => setPage((p) => p - 1)}>← Prev</button>
            <span style={s.meta}>Page {data?.currentPage || page} of {totalPages}</span>
            <button style={s.pageBtn} disabled={!data?.hasNextPage} onClick={() => setPage((p) => p + 1)}>Next →</button>
          </div>
        )}
      </div>
    </div>
  );
}

function LevelsView({ data, onOpen }) {
  const levels = pickList(data, ["levels", "data", "incentives"]);
  if (!levels.length) return <div style={{ ...s.card, ...s.center }}>No level incentives yet.</div>;

  const totalPerDay = levels.reduce((sum, l) => sum + Number(l.incentivePerDay || 0), 0);
  const totalEarned = levels.reduce((sum, l) => sum + Number(l.totalEarned || 0), 0);

  return (
    <>
      <div style={{ ...s.hero, background: "linear-gradient(135deg, #3730a3 0%, #6366f1 100%)" }}>
        <div>
          <div style={s.heroLabel}>Incentive per day</div>
          <div style={s.heroVal}>{money(data?.totalIncentivePerDay ?? totalPerDay)}</div>
        </div>
        <div>
          <div style={s.heroLabel}>Total earned</div>
          <div style={s.heroVal}>{money(data?.totalEarned ?? totalEarned)}</div>
        </div>
      </div>

      <div style={s.levels} className="li-levels">
        {levels.map((l) => (
          <div
            key={l.level}
            className="li-level-card"
            style={{ ...s.levelCard, background: gradientFor(l.level) }}
            onClick={() => onOpen(l.level)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && onOpen(l.level)}
          >
            <div style={s.levelTop}>
              <span style={s.levelName}>Level {l.level}</span>
              {l.ratePercent != null && <span style={s.levelBadge}>{l.ratePercent}%</span>}
            </div>
            <div style={s.levelBig} className="li-level-big">{money(l.incentivePerDay)}<span style={s.perDay}> / day</span></div>
            <div style={s.levelStats}>
              <div>{l.activeMembers ?? 0}/{l.members ?? 0} active</div>
              <div className="li-hide-sm">{money(l.totalAmount)}</div>
              <div>{money(l.totalEarned)} earned</div>
            </div>
            <div style={s.levelOpen}>View members →</div>
          </div>
        ))}
      </div>
    </>
  );
}

function MembersView({ data, level, onOpen }) {
  const members = pickList(data, ["members", "data"]);
  return (
    <div style={s.card}>
      <div style={s.cardHead}>
        <span style={s.cardTitle}>Level {level} members</span>
        {data?.totalItems != null && <span style={s.pageBadge}>{data.totalItems} members</span>}
      </div>
      {!members.length ? (
        <div style={s.center}>No members in this level.</div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>Member</th>
                <th style={s.th}>Active Investment</th>
                <th style={s.th}>Per Day</th>
                <th style={s.th}>Total Earned</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id ?? m.userID} className="li-row-click" style={{ ...s.tr, cursor: "pointer" }} onClick={() => onOpen(m)}>
                  <td style={s.td}>
                    <div style={s.desc}>{m.name || "-"}</div>
                    <span style={s.idTag}>{m.userID}</span>
                  </td>
                  <td style={s.td}>{money(m.activeInvestment)}</td>
                  <td style={s.td}><span style={{ ...s.amt, ...s.amtCredit }}>{money(m.incentivePerDay)}</span></td>
                  <td style={{ ...s.td, fontWeight: 800 }}>{money(m.totalEarned)} <span style={s.meta}>›</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function TransactionsView({ data, level, order, onToggleOrder }) {
  const txns = pickList(data, ["transactions", "data"]);
  const m = data?.member || {};
  return (
    <>
      <div style={{ ...s.hero, background: gradientFor(level) }}>
        <div>
          <div style={s.heroLabel}>Active investment</div>
          <div style={s.heroVal}>{money(m.activeInvestment)}</div>
        </div>
        <div>
          <div style={s.heroLabel}>Per day</div>
          <div style={s.heroVal}>{money(m.incentivePerDay)}</div>
        </div>
        <div>
          <div style={s.heroLabel}>Total earned</div>
          <div style={s.heroVal}>{money(m.totalEarned ?? data?.totalEarned)}</div>
        </div>
      </div>

      <div style={s.card}>
        <div style={s.cardHead}>
          <span style={s.cardTitle}>Incentive transactions</span>
          <button style={s.pageBtn} onClick={onToggleOrder}>
            {order === "asc" ? "Oldest first ↑" : "Newest first ↓"}
          </button>
        </div>
        {!txns.length ? (
          <div style={s.center}>No transactions yet.</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={s.table}>
              <thead>
                <tr>
                  <th style={s.th}>Date</th>
                  <th style={s.th}>Time</th>
                  <th style={s.th}>Amount</th>
                  <th style={s.th}>Total</th>
                </tr>
              </thead>
              <tbody>
                {txns.map((t, i) => (
                  <tr key={t.id ?? i} style={s.tr}>
                    <td style={{ ...s.td, fontWeight: 800 }}>{fmtDay(t.date)}</td>
                    <td style={s.td}>{t.time || "-"}</td>
                    <td style={s.td}><span style={{ ...s.amt, ...s.amtCredit }}>+ {money(t.amount)}</span></td>
                    <td style={{ ...s.td, fontWeight: 900, color: "#3730a3" }}>{money(t.runningTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

const s = {
  outer: { background: "#f4f6f8", minHeight: "100vh", fontFamily: "Segoe UI, Inter, system-ui, -apple-system, Arial", color: "#0f172a" },
  page: { maxWidth: 1200, margin: "0 auto", padding: "24px 16px 90px" },
  header: { display: "flex", alignItems: "center", gap: 14, marginBottom: 18 },
  backBtn: { padding: "8px 14px", borderRadius: 10, border: "1px solid #cbd5e1", background: "#fff", fontWeight: 700, cursor: "pointer", flexShrink: 0 },
  title: { fontSize: 22, fontWeight: 900, color: "#0f172a" },
  sub: { fontSize: 13, color: "#64748b", marginTop: 2 },
  hero: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 16, padding: 20, borderRadius: 16, color: "#fff", marginBottom: 20, boxShadow: "0 10px 25px rgba(0,0,0,0.12)" },
  heroLabel: { fontSize: 11, fontWeight: 800, textTransform: "uppercase", opacity: 0.9 },
  heroVal: { fontSize: 22, fontWeight: 900, marginTop: 4 },
  levels: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 16 },
  levelCard: { position: "relative", padding: 18, borderRadius: 18, color: "#fff", cursor: "pointer", boxShadow: "0 10px 24px rgba(15,23,42,0.15)", userSelect: "none" },
  levelTop: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 },
  levelName: { fontSize: 15, fontWeight: 900 },
  levelBadge: { fontSize: 11, fontWeight: 900, padding: "3px 9px", borderRadius: 999, background: "rgba(255,255,255,0.22)", border: "1px solid rgba(255,255,255,0.35)" },
  levelBig: { fontSize: 24, fontWeight: 900, marginTop: 12 },
  perDay: { fontSize: 12, fontWeight: 700, opacity: 0.85 },
  levelStats: { marginTop: 10, display: "grid", gap: 4, fontSize: 12, fontWeight: 700, opacity: 0.95 },
  levelOpen: { marginTop: 12, fontSize: 12, fontWeight: 800, opacity: 0.9 },
  card: { background: "#fff", borderRadius: 16, border: "1px solid #e2e8f0", overflow: "hidden" },
  cardHead: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "14px 18px", borderBottom: "1px solid #e2e8f0" },
  cardTitle: { fontSize: 16, fontWeight: 900, color: "#0f172a" },
  pageBadge: { fontSize: 12, fontWeight: 800, color: "#1e3a8a", background: "#e0f2fe", borderRadius: 999, padding: "4px 12px" },
  alert: { marginBottom: 16, padding: 12, borderRadius: 10, background: "#fff0f0", border: "1px solid #ffd2d2", color: "#b00020", fontWeight: 700 },
  center: { padding: 40, textAlign: "center", color: "#475569", fontWeight: 700 },
  table: { width: "100%", borderCollapse: "collapse" },
  th: { textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 800, textTransform: "uppercase", color: "#fff", background: "#312e81", whiteSpace: "nowrap" },
  tr: { borderBottom: "1px solid #f1f5f9" },
  td: { padding: "12px 16px", fontSize: 13, color: "#0f172a", verticalAlign: "middle", whiteSpace: "nowrap" },
  amt: { display: "inline-block", padding: "4px 10px", borderRadius: 999, fontWeight: 800, border: "1px solid" },
  amtCredit: { background: "#ecfdf5", color: "#047857", borderColor: "#a7f3d0" },
  desc: { fontWeight: 800 },
  meta: { fontSize: 12, color: "#64748b" },
  idTag: { display: "inline-block", marginTop: 3, fontSize: 11, fontWeight: 800, padding: "2px 8px", borderRadius: 6, background: "#e0f2fe", color: "#0369a1" },
  pager: { display: "flex", justifyContent: "center", alignItems: "center", gap: 14, padding: 14 },
  pageBtn: { padding: "8px 14px", borderRadius: 10, border: "1px solid #cbd5e1", background: "#fff", fontWeight: 700, cursor: "pointer" },
};
