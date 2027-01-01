import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import LogoSpinner from "../components/LogoSpinner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { withAdminTheme } from "./adminTheme";

const money = (v) => `₹${Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const num = (v) => Number(v || 0);
const pdfMoney = (v) => num(v).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtDay = (iso) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const fmtDateTime = (iso) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  return d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true });
};

// The report APIs may name the list / totals / period slightly differently, so read them defensively
const pickList = (data) => {
  for (const k of ["users", "rows", "report", "data", "list", "items"]) {
    if (Array.isArray(data?.[k])) return data[k];
  }
  return Array.isArray(data) ? data : [];
};
const pickTotals = (data) => data?.totals || data?.grandTotals || data?.summary || {};
const pickPeriod = (data) => {
  const p = data?.cycle || data?.period || data?.range || data || {};
  return { from: p.from || p.fromDate || p.start || p.startDate, to: p.to || p.toDate || p.end || p.endDate };
};

const userOf = (r) => {
  const u = r.User || r.user || {};
  return {
    name: r.name || u.name || `User #${r.userId || r.id || "-"}`,
    userID: r.userID || u.userID || r.userId || "-",
    phone: r.phone || u.phone || "",
    email: r.email || u.email || "",
  };
};

const bankOf = (r) => {
  const b = r.bank || r.BankDetail || r.bankDetail || {};
  return {
    accountNumber: b.accountNumber || b.bankAccountNumber || r.bankAccountNumber,
    ifscCode: b.ifscCode || b.ifsc || r.ifscCode,
    accountHolderName: b.accountHolderName || b.name || r.accountHolderName,
    bankName: b.bankName || r.bankName,
  };
};

// Sum a field over rows when the API does not send a total for it
const totalOf = (totals, rows, key) => (totals?.[key] != null ? num(totals[key]) : rows.reduce((a, r) => a + num(r[key]), 0));

export default function AdminWithdrawReport() {
  const navigate = useNavigate();

  const [tab, setTab] = useState("CYCLE"); // CYCLE | OVERALL

  // Cycle filters
  const [mode, setMode] = useState("LATEST"); // LATEST | DATE | RANGE
  const [cycleDate, setCycleDate] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [onlyEarning, setOnlyEarning] = useState(false);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({});
  const [period, setPeriod] = useState({});

  useEffect(() => {
    const token = localStorage.getItem("token");
    const u = JSON.parse(localStorage.getItem("user") || "null");
    const role = String(u?.role || "").toUpperCase();
    if (!token || !(role.includes("ADMIN") || role.includes("STAFF"))) {
      navigate("/login", { replace: true });
      return;
    }
    fetchReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, onlyEarning]);

  const fetchReport = async () => {
    if (tab === "CYCLE") {
      if (mode === "DATE" && !cycleDate) return setErr("Please select a date inside the cycle.");
      if (mode === "RANGE" && (!fromDate || !toDate)) return setErr("Please select both From and To dates.");
      if (mode === "RANGE" && new Date(fromDate) > new Date(toDate)) return setErr("From date cannot be later than To date.");
    }

    try {
      setLoading(true);
      setErr("");
      let res;
      if (tab === "CYCLE") {
        const params = {};
        if (mode === "DATE") params.date = cycleDate;
        if (mode === "RANGE") {
          params.from = fromDate;
          params.to = toDate;
        }
        if (onlyEarning) params.onlyEarning = true;
        res = await axiosInstance.get("/api/investment/admin/payout-report/cycle", { params });
      } else {
        res = await axiosInstance.get("/api/investment/admin/payout-report/overall");
      }
      const data = res?.data || {};
      if (data?.success === false) {
        setErr(data?.msg || data?.message || "Failed to load withdraw report.");
        setRows([]);
        setTotals({});
        return;
      }
      setRows(pickList(data));
      setTotals(pickTotals(data));
      setPeriod(tab === "CYCLE" ? pickPeriod(data) : {});
    } catch (e) {
      console.error("Withdraw report error:", e);
      setErr(e?.response?.data?.msg || e?.response?.data?.message || "Failed to load withdraw report.");
      setRows([]);
      setTotals({});
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => {
      const u = userOf(r);
      return [u.name, u.userID, u.phone, u.email].some((v) => String(v || "").toLowerCase().includes(q));
    });
  }, [rows, search]);

  // Cycle check: what moved to Available Balance on payout day should equal what was earned
  const mismatchCount = useMemo(
    () => (tab === "CYCLE" ? rows.filter((r) => r.transferredOnPayoutDay != null && Math.abs(num(r.transferredOnPayoutDay) - num(r.totalEarned)) > 0.01).length : 0),
    [rows, tab]
  );

  const periodLabel = period.from || period.to ? `${fmtDay(period.from)} - ${fmtDay(period.to)}` : "Latest cycle";

  const summaryCards =
    tab === "CYCLE"
      ? [
          { label: "Users", value: rows.length, plain: true, color: "#4f46e5" },
          { label: "Total ROI", key: "roi", value: totalOf(totals, rows, "roi"), color: "#2563eb" },
          { label: "Total Commission", key: "commission", value: totalOf(totals, rows, "commission"), color: "#7c3aed" },
          { label: "Total Earned", key: "totalEarned", value: totalOf(totals, rows, "totalEarned"), color: "#059669" },
          { label: "Transferred on Payout Day", key: "transferredOnPayoutDay", value: totalOf(totals, rows, "transferredOnPayoutDay"), color: "#0f766e" },
          { label: "Pending Withdrawals", key: "pendingWithdrawal", value: totalOf(totals, rows, "pendingWithdrawal"), color: "#c2410c" },
        ]
      : [
          { label: "Users", value: rows.length, plain: true, color: "#4f46e5" },
          { label: "Total Earned", key: "totalEarned", value: totalOf(totals, rows, "totalEarned"), color: "#059669" },
          { label: "Total Withdrawn", key: "totalWithdrawn", value: totalOf(totals, rows, "totalWithdrawn"), color: "#be123c" },
          { label: "Paid to Bank", key: "totalPaidToBank", value: totalOf(totals, rows, "totalPaidToBank"), color: "#0f766e" },
          { label: "Pending Withdrawals", key: "pendingWithdrawal", value: totalOf(totals, rows, "pendingWithdrawal"), color: "#c2410c" },
          { label: "Current Balance", key: "currentBalance", value: totalOf(totals, rows, "currentBalance"), color: "#2563eb" },
        ];

  const downloadPdf = () => {
    if (!filtered.length) {
      alert("No records to download.");
      return;
    }
    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 52, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(255, 255, 255);
    doc.text(`MY SUN - WITHDRAW REPORT (${tab === "CYCLE" ? "15-DAY CYCLE" : "OVERALL"})`, 24, 32);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(203, 213, 225);
    doc.text(`Generated: ${fmtDateTime(new Date())}`, pageWidth - 24, 32, { align: "right" });

    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.text(tab === "CYCLE" ? `Period: ${periodLabel}` : "Period: All time", 24, 74);
    doc.text(`Records: ${filtered.length}`, 260, 74);
    if (tab === "CYCLE" && onlyEarning) doc.text("Only users who earned", 380, 74);
    if (search.trim()) doc.text(`Search: ${search.trim()}`, 540, 74);

    // Summary cards, same as on the page (search active -> totals of the matching rows)
    const cardTotal = (c) => {
      if (c.plain) return String(search.trim() ? filtered.length : c.value);
      return `Rs. ${pdfMoney(search.trim() ? totalOf({}, filtered, c.key) : c.value)}`;
    };
    const cardW = (pageWidth - 48 - (summaryCards.length - 1) * 8) / summaryCards.length;
    summaryCards.forEach((c, i) => {
      const x = 24 + i * (cardW + 8);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(x, 84, cardW, 40, 4, 4, "FD");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text(c.label.toUpperCase(), x + 8, 98);
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(cardTotal(c), x + 8, 115);
    });

    let startY = 134;
    if (tab === "CYCLE") {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      if (mismatchCount) {
        doc.setTextColor(176, 0, 32);
        doc.text(`Payout check: ${mismatchCount} user(s) have "Transferred on Payout Day" different from "Total Earned" (highlighted in red).`, 24, 144);
      } else {
        doc.setTextColor(22, 101, 52);
        doc.text("Payout check OK: every user's transferred amount matches their earnings for this cycle.", 24, 144);
      }
      startY = 154;
    }

    const bankCell = (r) => {
      const b = bankOf(r);
      return b.accountNumber ? `A/C: ${b.accountNumber}\nIFSC: ${b.ifscCode || "-"}\n${b.accountHolderName || ""} ${b.bankName ? `(${b.bankName})` : ""}` : "- No Bank Details -";
    };
    const userCell = (r) => {
      const u = userOf(r);
      return [u.name, `ID: ${u.userID}`, u.phone, u.email].filter(Boolean).join("\n");
    };
    const pendingCell = (r) => ((r.hasPendingRequest ?? num(r.pendingWithdrawal) > 0) ? pdfMoney(r.pendingWithdrawal) : "No request");
    const isMismatch = (r) => r.transferredOnPayoutDay != null && Math.abs(num(r.transferredOnPayoutDay) - num(r.totalEarned)) > 0.01;

    const head =
      tab === "CYCLE"
        ? [["#", "User Details", "ROI", "Commission", "Total Earned", "Transferred on Payout Day", "Available Bal.", "Referral Bal.", "Pending Withdrawal", "Bank Details"]]
        : [["#", "User Details", "Total ROI", "Commission", "Referral", "Total Earned", "Withdrawn", "Paid to Bank", "Last Paid", "Pending Withdrawal", "Current Balance", "Bank Details"]];

    const body = filtered.map((r, i) =>
      tab === "CYCLE"
        ? [i + 1, userCell(r), pdfMoney(r.roi), pdfMoney(r.commission), pdfMoney(r.totalEarned), pdfMoney(r.transferredOnPayoutDay), pdfMoney(r.availableBalance), pdfMoney(r.referralBalance), pendingCell(r), bankCell(r)]
        : [i + 1, userCell(r), pdfMoney(r.totalRoi), pdfMoney(r.totalCommission), pdfMoney(r.totalReferral), pdfMoney(r.totalEarned), pdfMoney(r.totalWithdrawn), pdfMoney(r.totalPaidToBank), fmtDateTime(r.lastPaidAt), pendingCell(r), pdfMoney(r.currentBalance), bankCell(r)]
    );
    const amountCols = tab === "CYCLE" ? [2, 3, 4, 5, 6, 7] : [2, 3, 4, 5, 6, 7, 10];

    // With a search active, total only the matching rows instead of the API's grand totals
    const sum = (k) => pdfMoney(search.trim() ? totalOf({}, filtered, k) : totalOf(totals, rows, k));
    const foot =
      tab === "CYCLE"
        ? [["", "Total", sum("roi"), sum("commission"), sum("totalEarned"), sum("transferredOnPayoutDay"), sum("availableBalance"), sum("referralBalance"), sum("pendingWithdrawal"), ""]]
        : [["", "Total", sum("totalRoi"), sum("totalCommission"), sum("totalReferral"), sum("totalEarned"), sum("totalWithdrawn"), sum("totalPaidToBank"), "", sum("pendingWithdrawal"), sum("currentBalance"), ""]];

    autoTable(doc, {
      startY,
      head,
      body,
      foot,
      theme: "grid",
      margin: { left: 24, right: 24, top: 40, bottom: 40 },
      styles: { font: "helvetica", fontSize: 7.5, cellPadding: 4, overflow: "linebreak", valign: "middle", textColor: [30, 41, 59] },
      headStyles: { fillColor: [30, 27, 75], textColor: [255, 255, 255], fontStyle: "bold" },
      footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { halign: "center", cellWidth: 22 },
        1: { cellWidth: 120 },
        ...Object.fromEntries(amountCols.map((c) => [c, { halign: "right" }])),
      },
      didParseCell: (d) => {
        if (d.section !== "body") return;
        const r = filtered[d.row.index];
        // Same colours as the page: earned in green, payout-day mismatch rows in red
        if (tab === "CYCLE" && isMismatch(r)) d.cell.styles.fillColor = [255, 240, 240];
        if (d.column.index === 4 && tab === "CYCLE") d.cell.styles.textColor = [5, 150, 105];
        if (d.column.index === 5 && tab === "CYCLE") d.cell.styles.textColor = isMismatch(r) ? [176, 0, 32] : [15, 118, 110];
        if (d.column.index === 5 && tab === "OVERALL") d.cell.styles.textColor = [5, 150, 105];
        if ([4, 5].includes(d.column.index) || (tab === "OVERALL" && [6, 7].includes(d.column.index))) d.cell.styles.fontStyle = "bold";
      },
      didDrawPage: () => {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(`Page ${doc.internal.getNumberOfPages()}`, pageWidth - 40, pageHeight - 18, { align: "right" });
        doc.text("Confidential - MY SUN Admin Portal", 24, pageHeight - 18);
      },
    });

    const stamp = new Date().toISOString().slice(0, 10);
    doc.save(`withdraw_report_${tab.toLowerCase()}_${stamp}.pdf`);
  };

  const renderUser = (r) => {
    const u = userOf(r);
    return (
      <>
        <div style={{ fontWeight: 900, color: "#111" }}>{u.name}</div>
        <div style={{ fontSize: 12, color: "#2563eb", marginTop: 2 }}>
          ID: <b>{u.userID}</b>
        </div>
        {(u.phone || u.email) && (
          <div style={{ fontSize: 11, color: "#666", marginTop: 2 }}>
            {u.phone || "-"}
            {u.email ? ` • ${u.email}` : ""}
          </div>
        )}
      </>
    );
  };

  const renderBank = (r) => {
    const b = bankOf(r);
    if (!b.accountNumber) return <span style={{ fontSize: 12, color: "#999" }}>- No Bank Details -</span>;
    return (
      <div style={{ fontSize: 12, lineHeight: 1.4 }}>
        <div>
          Acc: <b>{b.accountNumber}</b>
        </div>
        <div>
          IFSC: <b>{b.ifscCode || "-"}</b>
        </div>
        <div style={{ color: "#666" }}>
          {b.accountHolderName || "-"} ({b.bankName || "Bank"})
        </div>
      </div>
    );
  };

  const renderPending = (r) => {
    const has = r.hasPendingRequest ?? num(r.pendingWithdrawal) > 0;
    return has ? (
      <span style={{ ...s.pill, background: "#fff7ed", color: "#c2410c", borderColor: "#fed7aa" }}>{money(r.pendingWithdrawal)}</span>
    ) : (
      <span style={{ fontSize: 12, color: "#999" }}>No request</span>
    );
  };

  return (
    <div style={s.page} className="wr-page">
      <style>{MOBILE_CSS}</style>
      <div style={s.header} className="wr-header">
        <div>
          <div style={s.h1} className="wr-h1">Withdraw Report</div>
          <div style={s.sub} className="wr-sub">User earnings, payouts and pending withdrawals per 15-day cycle and overall</div>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }} className="wr-actions">
          <button style={s.btnPrimary} onClick={downloadPdf} disabled={loading || !filtered.length}>
            Download PDF
          </button>
          <button style={s.btn} onClick={() => navigate("/admin/investment-withdrawals")}>
            ← Withdrawals
          </button>
          <button style={s.btn} onClick={fetchReport} disabled={loading}>
            ↺ Refresh
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={s.filterCard} className="wr-filter">
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }} className="wr-tabs">
          {[
            { key: "CYCLE", label: "Last 15 Days (Payout Cycle)" },
            { key: "OVERALL", label: "Overall (All Time)" },
          ].map((t) => (
            <button key={t.key} className="wr-tab" style={{ ...s.filterBtn, ...(tab === t.key ? s.filterBtnActive : {}) }} onClick={() => setTab(t.key)}>
              {t.label}
            </button>
          ))}
          <input className="wr-search" style={{ ...s.input, marginLeft: "auto", minWidth: 240 }} placeholder="Search name, user ID, phone, email..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        {tab === "CYCLE" && (
          <div style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap", marginTop: 12, paddingTop: 12, borderTop: "1px solid #f1f5f9" }} className="wr-cycle">
            <div style={s.fieldGroup} className="wr-field-full">
              <label style={s.label}>Cycle</label>
              <select style={s.select} value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="LATEST">Latest cycle</option>
                <option value="DATE">Cycle containing a date</option>
                <option value="RANGE">Custom date range</option>
              </select>
            </div>
            {mode === "DATE" && (
              <div style={s.fieldGroup} className="wr-field-full">
                <label style={s.label}>Date</label>
                <input type="date" style={s.input} value={cycleDate} onChange={(e) => setCycleDate(e.target.value)} />
              </div>
            )}
            {mode === "RANGE" && (
              <>
                <div style={s.fieldGroup} className="wr-field-half">
                  <label style={s.label}>From</label>
                  <input type="date" style={s.input} value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
                </div>
                <div style={s.fieldGroup} className="wr-field-half">
                  <label style={s.label}>To</label>
                  <input type="date" style={s.input} value={toDate} onChange={(e) => setToDate(e.target.value)} />
                </div>
              </>
            )}
            <label className="wr-check" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 800, color: "#334155", padding: "10px 4px", cursor: "pointer" }}>
              <input type="checkbox" checked={onlyEarning} onChange={(e) => setOnlyEarning(e.target.checked)} />
              Only users who earned
            </label>
            <button className="wr-show" style={s.btnPrimary} onClick={fetchReport} disabled={loading}>
              Show Report
            </button>
            <div className="wr-period" style={{ marginLeft: "auto", fontSize: 13, fontWeight: 800, color: "#334155" }}>
              Period: <b style={{ color: "#4f46e5" }}>{periodLabel}</b>
            </div>
          </div>
        )}
      </div>

      {err && <div style={{ ...s.alert, ...s.alertErr }}>{err}</div>}

      {/* Summary */}
      <div style={s.summaryGrid} className="wr-summary">
        {summaryCards.map((c) => (
          <div key={c.label} className="wr-sum-card" style={{ ...s.summaryCard, borderTop: `4px solid ${c.color}` }}>
            <div style={s.summaryLabel} className="wr-sum-label">{c.label}</div>
            <div style={{ ...s.summaryValue, color: c.color }} className="wr-sum-value">{c.plain ? c.value : money(c.value)}</div>
          </div>
        ))}
      </div>

      {tab === "CYCLE" && !loading && rows.length > 0 && (
        <div className="wr-alert" style={{ ...s.alert, ...(mismatchCount ? s.alertErr : s.alertSuccess) }}>
          {mismatchCount
            ? `Payout check: ${mismatchCount} user(s) have "Transferred on Payout Day" different from "Total Earned". These rows are highlighted in red.`
            : `Payout check OK: every user's transferred amount matches their earnings for this cycle.`}
        </div>
      )}

      {filtered.length > 0 && !loading && <div className="wr-scroll-hint" style={{ fontSize: 11, fontWeight: 800, color: "#64748b", margin: "0 2px 6px", textAlign: "right" }}>Swipe left to see all columns →</div>}
      <div style={s.card} className="wr-card">
        {loading ? (
          <div style={s.loadingBox}>
            <LogoSpinner size="sm" inline={true} label="Loading report..." />
          </div>
        ) : filtered.length === 0 ? (
          <div style={s.emptyBox}>No records found.</div>
        ) : (
          <div style={{ overflowX: "auto" }} className="wr-table">
            <table style={s.table}>
              <thead>
                {tab === "CYCLE" ? (
                  <tr>
                    <th style={s.th}>#</th>
                    <th style={s.th} className="wr-sticky">User Details</th>
                    <th style={s.thR}>ROI</th>
                    <th style={s.thR}>Commission</th>
                    <th style={s.thR}>Total Earned</th>
                    <th style={s.thR}>Transferred on Payout Day</th>
                    <th style={s.thR}>Available Bal.</th>
                    <th style={s.thR}>Referral Bal.</th>
                    <th style={s.th}>Pending Withdrawal</th>
                    <th style={s.th}>Bank Details</th>
                  </tr>
                ) : (
                  <tr>
                    <th style={s.th}>#</th>
                    <th style={s.th} className="wr-sticky">User Details</th>
                    <th style={s.thR}>Total ROI</th>
                    <th style={s.thR}>Commission</th>
                    <th style={s.thR}>Referral</th>
                    <th style={s.thR}>Total Earned</th>
                    <th style={s.thR}>Withdrawn</th>
                    <th style={s.thR}>Paid to Bank</th>
                    <th style={s.th}>Last Paid</th>
                    <th style={s.th}>Pending Withdrawal</th>
                    <th style={s.thR}>Current Balance</th>
                    <th style={s.th}>Bank Details</th>
                  </tr>
                )}
              </thead>
              <tbody>
                {filtered.map((r, i) => {
                  const key = r.userId || r.id || userOf(r).userID || i;
                  if (tab === "CYCLE") {
                    const mismatch = r.transferredOnPayoutDay != null && Math.abs(num(r.transferredOnPayoutDay) - num(r.totalEarned)) > 0.01;
                    return (
                      <tr key={key} className={mismatch ? "wr-row-bad" : undefined} style={{ ...s.tr, ...(mismatch ? { background: "#fff5f5" } : {}) }}>
                        <td style={s.td}>{i + 1}</td>
                        <td style={s.td} className="wr-sticky">{renderUser(r)}</td>
                        <td style={s.tdR}>{money(r.roi)}</td>
                        <td style={s.tdR}>{money(r.commission)}</td>
                        <td style={{ ...s.tdR, fontWeight: 950, color: "#059669" }}>{money(r.totalEarned)}</td>
                        <td style={{ ...s.tdR, fontWeight: 900, color: mismatch ? "#b00020" : "#0f766e" }}>{money(r.transferredOnPayoutDay)}</td>
                        <td style={s.tdR}>{money(r.availableBalance)}</td>
                        <td style={s.tdR}>{money(r.referralBalance)}</td>
                        <td style={s.td}>{renderPending(r)}</td>
                        <td style={s.td}>{renderBank(r)}</td>
                      </tr>
                    );
                  }
                  return (
                    <tr key={key} style={s.tr}>
                      <td style={s.td}>{i + 1}</td>
                      <td style={s.td} className="wr-sticky">{renderUser(r)}</td>
                      <td style={s.tdR}>{money(r.totalRoi)}</td>
                      <td style={s.tdR}>{money(r.totalCommission)}</td>
                      <td style={s.tdR}>{money(r.totalReferral)}</td>
                      <td style={{ ...s.tdR, fontWeight: 950, color: "#059669" }}>{money(r.totalEarned)}</td>
                      <td style={{ ...s.tdR, color: "#be123c", fontWeight: 900 }}>{money(r.totalWithdrawn)}</td>
                      <td style={{ ...s.tdR, color: "#0f766e", fontWeight: 900 }}>{money(r.totalPaidToBank)}</td>
                      <td style={s.td}>{fmtDateTime(r.lastPaidAt)}</td>
                      <td style={s.td}>{renderPending(r)}</td>
                      <td style={{ ...s.tdR, fontWeight: 900 }}>{money(r.currentBalance)}</td>
                      <td style={s.td}>{renderBank(r)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

const s = withAdminTheme({
  page: { padding: 20, minHeight: "100vh", background: "#f4f6f8", color: "#111", fontFamily: "Segoe UI, Inter, system-ui, -apple-system, Arial" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12, flexWrap: "wrap", marginBottom: 16 },
  h1: { fontSize: 22, fontWeight: 950, color: "#111" },
  sub: { fontSize: 13, color: "#666", marginTop: 4 },

  btn: { padding: "10px 14px", borderRadius: 10, border: "1px solid #ddd", background: "#fff", cursor: "pointer", fontWeight: 900, color: "#111" },
  btnPrimary: { padding: "10px 18px", borderRadius: 10, border: "1px solid #166534", background: "#166534", color: "#fff", cursor: "pointer", fontWeight: 950 },

  filterCard: { background: "#fff", borderRadius: 12, padding: 12, boxShadow: "0 2px 8px rgba(0,0,0,0.04)", border: "1px solid rgba(0,0,0,0.06)", marginBottom: 16 },
  filterBtn: { padding: "8px 14px", borderRadius: 8, border: "1px solid #ddd", background: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 800 },
  filterBtnActive: { background: "#0f172a", color: "#fff", borderColor: "#0f172a" },

  summaryGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12, marginBottom: 16 },
  summaryCard: { background: "#fff", borderRadius: 14, padding: "14px 16px", border: "1px solid #e2e8f0", boxShadow: "0 2px 10px rgba(0,0,0,0.04)" },
  summaryLabel: { fontSize: 11, fontWeight: 900, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.3 },
  summaryValue: { fontSize: 20, fontWeight: 950, marginTop: 6 },

  card: { background: "#fff", borderRadius: 14, padding: 16, boxShadow: "0 2px 12px rgba(0,0,0,0.06)", border: "1px solid rgba(0,0,0,0.06)" },

  alert: { marginBottom: 14, padding: 12, borderRadius: 10, fontWeight: 800, border: "1px solid" },
  alertErr: { background: "#fff0f0", borderColor: "#ffd2d2", color: "#b00020" },
  alertSuccess: { background: "#f0fdf4", borderColor: "#b9f6c7", color: "#166534" },

  loadingBox: { padding: 40, textAlign: "center", fontWeight: 700, color: "#555" },
  emptyBox: { padding: 40, textAlign: "center", color: "#666", fontWeight: 700 },

  table: { width: "100%", borderCollapse: "collapse" },
  th: { textAlign: "left", padding: "12px 14px", borderBottom: "2px solid #f1f5f9", fontSize: 12, color: "#64748b", fontWeight: 900, background: "#f8fafc", whiteSpace: "nowrap" },
  tr: { borderBottom: "1px solid #f1f5f9" },
  td: { padding: "12px 14px", fontSize: 13, color: "#111", verticalAlign: "middle" },
  tdR: { padding: "12px 14px", fontSize: 13, color: "#111", verticalAlign: "middle", textAlign: "right", whiteSpace: "nowrap" },
  pill: { fontSize: 12, fontWeight: 900, padding: "3px 9px", borderRadius: 999, border: "1px solid", display: "inline-block" },

  fieldGroup: { display: "flex", flexDirection: "column", gap: 6 },
  label: { fontSize: 12, fontWeight: 800, color: "#334155" },
  input: { padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13, outline: "none", fontWeight: 700 },
  select: { padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13, outline: "none", fontWeight: 700, background: "#fff", cursor: "pointer" },
});

const MOBILE_CSS = `
.wr-scroll-hint { display: none; }
@media (max-width: 768px) {
  .wr-page { padding: 10px !important; }
  .wr-header { padding: 14px !important; margin-bottom: 12px !important; align-items: stretch !important; }
  .wr-h1 { font-size: 20px !important; }
  .wr-sub { font-size: 12px !important; }
  .wr-actions { display: grid !important; grid-template-columns: 1fr 1fr 1fr; gap: 6px !important; width: 100%; }
  .wr-actions button { padding: 9px 4px !important; font-size: 12px !important; white-space: nowrap; }
  .wr-filter { padding: 10px !important; margin-bottom: 12px !important; }
  .wr-tabs { display: grid !important; grid-template-columns: 1fr 1fr; gap: 6px !important; }
  .wr-tab { padding: 9px 4px !important; font-size: 11px !important; line-height: 1.2; }
  .wr-search { grid-column: 1 / -1; margin-left: 0 !important; min-width: 0 !important; width: 100%; box-sizing: border-box; }
  .wr-cycle { display: grid !important; grid-template-columns: 1fr 1fr; gap: 8px !important; align-items: center !important; }
  .wr-field-full { grid-column: 1 / -1; }
  .wr-field-full select, .wr-field-full input, .wr-field-half input { width: 100%; box-sizing: border-box; min-width: 0; }
  .wr-check { padding: 0 !important; font-size: 12px !important; }
  .wr-show { padding: 10px 8px !important; font-size: 13px !important; }
  .wr-period { grid-column: 1 / -1; margin-left: 0 !important; font-size: 12px !important; text-align: center; background: #eef2ff; border-radius: 8px; padding: 8px; }
  .wr-summary { grid-template-columns: 1fr 1fr !important; gap: 8px !important; margin-bottom: 12px !important; }
  .wr-sum-card { padding: 10px 12px !important; border-radius: 12px !important; }
  .wr-sum-label { font-size: 9.5px !important; line-height: 1.3; }
  .wr-sum-value { font-size: 16px !important; margin-top: 4px !important; word-break: break-word; }
  .wr-alert { font-size: 12px !important; padding: 10px !important; }
  .wr-card { padding: 0 !important; overflow: hidden; border-radius: 12px !important; }
  .wr-table { -webkit-overflow-scrolling: touch; }
  .wr-table table { min-width: 980px; }
  .wr-table th { padding: 10px 10px !important; font-size: 11px !important; }
  .wr-table td { padding: 10px 10px !important; font-size: 12px !important; white-space: nowrap; }
  .wr-table td:last-child { white-space: normal; min-width: 190px; }
  .wr-table th:first-child, .wr-table td:first-child { padding-left: 8px !important; padding-right: 4px !important; }
  .wr-sticky { position: sticky; left: 0; z-index: 2; min-width: 150px; max-width: 170px; white-space: normal !important; box-shadow: 4px 0 8px -4px rgba(15, 23, 42, 0.18); }
  td.wr-sticky { background: #fff; }
  tr.wr-row-bad td.wr-sticky { background: #fff5f5; }
  td.wr-sticky div { word-break: break-word; }
  .wr-scroll-hint { display: block !important; }
}
`;

// Right-aligned header that keeps the theme header colours
s.thR = { ...s.th, textAlign: "right" };
