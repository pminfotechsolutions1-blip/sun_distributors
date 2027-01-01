import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import LogoSpinner from "../components/LogoSpinner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { withAdminTheme } from "./adminTheme";

const money = (v) => `₹${Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Bank details may come flat on the withdrawal (bankAccountNumber, ifscCode, ...) or nested (BankDetail)
const getBank = (w) => {
  const n = w.BankDetail || w.bankDetail || w.bankDetails || {};
  return {
    accountNumber: w.bankAccountNumber || n.accountNumber,
    ifscCode: w.ifscCode || n.ifscCode || n.ifsc,
    accountHolderName: w.accountHolderName || n.accountHolderName,
    bankName: w.bankName || n.bankName,
  };
};

const getFirstDayOfMonth = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
};

const getTodayDate = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const getDateNDaysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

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

// walletType on a withdrawal: SPOT = referral withdrawal, MAIN (or missing) = normal withdrawal
const isReferral = (w) => String(w?.walletType || "").toUpperCase() === "SPOT";
const typeLabel = (w) => (isReferral(w) ? "Referral" : "Normal");
const TYPE_FILTERS = [
  { key: "ALL", label: "ALL TYPES" },
  { key: "MAIN", label: "NORMAL" },
  { key: "SPOT", label: "REFERRAL" },
];

/**
 * referralOnly = true → "Referral Withdraw Report" page: shows only referral (SPOT) withdrawals.
 */
export default function AdminInvestmentWithdrawals({ referralOnly = false }) {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [withdrawals, setWithdrawals] = useState([]);
  const [statusFilter, setStatusFilter] = useState(referralOnly ? "ALL" : "PENDING");
  const [typeFilterState, setTypeFilter] = useState("ALL");
  // Date filter (requested date). Empty = no date limit.
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const typeFilter = referralOnly ? "SPOT" : typeFilterState;
  const reportTitle = referralOnly ? "REFERRAL WITHDRAWAL REPORT" : typeFilter === "SPOT" ? "REFERRAL WITHDRAWAL REPORT" : typeFilter === "MAIN" ? "NORMAL WITHDRAWAL REPORT" : "INVESTMENT WITHDRAWAL REPORT";

  // Process Modal State
  const [selectedTx, setSelectedTx] = useState(null);
  const [actionType, setActionType] = useState("APPROVE"); // APPROVE / REJECT
  const [transactionId, setTransactionId] = useState("");
  const [remark, setRemark] = useState("");
  const [processing, setProcessing] = useState(false);
  const [modalErr, setModalErr] = useState("");
  const [modalMsg, setModalMsg] = useState("");

  // PDF Export Modal State
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [pdfStatus, setPdfStatus] = useState("APPROVED");
  const [pdfFromDate, setPdfFromDate] = useState(() => getFirstDayOfMonth());
  const [pdfToDate, setPdfToDate] = useState(() => getTodayDate());
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [pdfErr, setPdfErr] = useState("");
  const [pdfMsg, setPdfMsg] = useState("");

  // Builds and downloads the withdrawals PDF for the given list
  const savePdf = (rows, statusLabel, rangeLabel, fileName) => {
    const list = [...rows];
    // Sort by createdAt descending
    list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    const totalSum = list.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
    const totalSumFmt = totalSum.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    // Create PDF
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "pt",
      format: "a4",
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Top Banner Header
    doc.setFillColor(15, 23, 42); // #0f172a
    doc.rect(0, 0, pageWidth, 52, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(255, 255, 255);
    doc.text(`MY SUN - ${reportTitle}`, 24, 32);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(203, 213, 225);
    const genDateStr = `Generated: ${new Date().toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })}`;
    doc.text(genDateStr, pageWidth - 24, 32, { align: "right" });

    // Summary Info Card
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(24, 62, pageWidth - 48, 38, 4, 4, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);

    doc.text("Status: ", 36, 85);
    doc.setFont("helvetica", "bold");
    if (statusLabel === "APPROVED") doc.setTextColor(22, 101, 52);
    else if (statusLabel === "PENDING") doc.setTextColor(194, 65, 12);
    else if (statusLabel === "REJECTED") doc.setTextColor(176, 0, 32);
    else doc.setTextColor(15, 23, 42);
    doc.text(statusLabel, 76, 85);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(51, 65, 85);
    doc.text("Date Range: ", 170, 85);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 23, 42);
    doc.text(rangeLabel, 236, 85);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(51, 65, 85);
    doc.text("Total Records: ", 410, 85);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 23, 42);
    doc.text(String(list.length), 485, 85);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(51, 65, 85);
    doc.text("Total Payout: ", 580, 85);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(190, 18, 60);
    doc.text(`Rs. ${totalSumFmt}`, 650, 85);

    // AutoTable
    const tableHead = [[
      "#",
      "Req ID",
      "Investor Name / Email",
      "User ID / Phone",
      "Amount (Rs.)",
      "Bank Account & IFSC",
      "A/C Holder & Bank",
      "Status",
      "Requested Date",
      "Txn ID / UTR",
    ]];

    const tableBody = list.map((w, index) => {
      const u = w.User || w.user || {};
      const b = getBank(w);
      const amt = Number(w.amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const bankAcc = b.accountNumber ? `A/C: ${b.accountNumber}\nIFSC: ${b.ifscCode || b.ifsc || "-"}` : "- No Bank -";
      const bankHolder = b.accountHolderName ? `${b.accountHolderName}\n(${b.bankName || "Bank"})` : "-";

      return [
        String(index + 1),
        `#${w.id}`,
        `${u.name || `User #${w.userId}`}
${u.email || "-"}`,
        `${u.userID || w.userId || "-"}\n${u.phone || "-"}`,
        amt,
        bankAcc,
        bankHolder,
        `${String(w.status || "PENDING").toUpperCase()}\n(${typeLabel(w)})`,
        fmtDate(w.createdAt),
        w.utrNumber || w.transactionId || w.adminRemark || w.adminNote || "-",
      ];
    });

    const options = {
      startY: 110,
      head: tableHead,
      body: tableBody,
      foot: [[
        "",
        "",
        "Total Summary",
        "",
        `Rs. ${totalSumFmt}`,
        "",
        "",
        `${list.length} Record(s)`,
        "",
        "",
      ]],
      theme: "grid",
      margin: { left: 24, right: 24, top: 40, bottom: 40 },
      styles: {
        font: "helvetica",
        fontSize: 8,
        cellPadding: 5,
        overflow: "linebreak",
        valign: "middle",
        textColor: [30, 41, 59],
      },
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 8.5,
        halign: "left",
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      footStyles: {
        fillColor: [241, 245, 249],
        textColor: [15, 23, 42],
        fontStyle: "bold",
        fontSize: 9,
      },
      columnStyles: {
        0: { halign: "center", cellWidth: 26 },
        1: { halign: "center", fontStyle: "bold", cellWidth: 46 },
        2: { cellWidth: 90, fontStyle: "bold" },
        3: { cellWidth: 80 },
        4: { halign: "right", fontStyle: "bold", textColor: [190, 18, 60], cellWidth: 75 },
        5: { cellWidth: 125 },
        6: { cellWidth: 110 },
        7: { halign: "center", fontStyle: "bold", cellWidth: 65 },
        8: { cellWidth: 90 },
        9: { cellWidth: 85 },
      },
      didParseCell: (dataCell) => {
        if (dataCell.section === "body" && dataCell.column.index === 7) {
          const val = String(dataCell.cell.raw).toUpperCase();
          if (val.startsWith("APPROVED")) {
            dataCell.cell.styles.textColor = [22, 101, 52];
          } else if (val.startsWith("PENDING")) {
            dataCell.cell.styles.textColor = [194, 65, 12];
          } else if (val.startsWith("REJECTED")) {
            dataCell.cell.styles.textColor = [176, 0, 32];
          }
        }
      },
      didDrawPage: (dataPage) => {
        const str = `Page ${doc.internal.getNumberOfPages()}`;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(str, pageWidth - 40, pageHeight - 18, { align: "right" });
        doc.text("Confidential - MY SUN Admin Portal", 24, pageHeight - 18);
      },
    };

    if (typeof autoTable === "function") {
      autoTable(doc, options);
    } else if (typeof doc.autoTable === "function") {
      doc.autoTable(options);
    }

    doc.save(fileName);
  };

  // Downloads exactly the rows currently shown in the table
  const handleDownloadCurrent = () => {
    if (!withdrawals.length) {
      alert(`No ${statusFilter} withdrawal records to download.`);
      return;
    }
    try {
      const fileName = `${typeFilter === "SPOT" ? "referral_" : typeFilter === "MAIN" ? "normal_" : ""}withdrawals_${statusFilter.toLowerCase()}_${getTodayDate()}.pdf`;
      const rangeLabel = fromDate || toDate ? `${fromDate || "Start"} to ${toDate || "Today"}` : "All dates";
      savePdf(withdrawals, statusFilter, rangeLabel, fileName);
    } catch (e) {
      console.error("Download PDF error:", e);
      alert(e?.message || "Failed to generate PDF.");
    }
  };

  const handleGeneratePdf = async (e) => {
    if (e && e.preventDefault) e.preventDefault();

    if (!pdfFromDate || !pdfToDate) {
      setPdfErr("Please select both From Date and To Date.");
      return;
    }

    if (new Date(pdfFromDate) > new Date(pdfToDate)) {
      setPdfErr("From Date cannot be later than To Date.");
      return;
    }

    try {
      setGeneratingPdf(true);
      setPdfErr("");
      setPdfMsg("");

      const params = {
        fromDate: pdfFromDate,
        toDate: pdfToDate,
      };
      if (pdfStatus && pdfStatus !== "ALL") {
        params.status = pdfStatus;
      }
      if (typeFilter !== "ALL") params.walletType = typeFilter;

      const res = await axiosInstance.get("/api/investment/admin/withdrawals", { params });
      const data = res?.data || {};

      let list = Array.isArray(data?.withdrawals)
        ? data.withdrawals
        : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data)
            ? data
            : [];

      // Client-side date filter fallback
      const fromTs = new Date(pdfFromDate + "T00:00:00").getTime();
      const toTs = new Date(pdfToDate + "T23:59:59.999").getTime();
      list = list.filter((item) => {
        if (pdfStatus && pdfStatus !== "ALL") {
          if (String(item.status || "").toUpperCase() !== pdfStatus) {
            return false;
          }
        }
        const rawDate = item.createdAt || item.date || item.requestedAt;
        if (!rawDate) return true;
        const itemTs = new Date(rawDate).getTime();
        if (isNaN(itemTs)) return true;
        return itemTs >= fromTs && itemTs <= toTs;
      });

      if (list.length === 0) {
        setPdfErr(`No withdrawal records found for status "${pdfStatus}" between ${pdfFromDate} and ${pdfToDate}.`);
        setGeneratingPdf(false);
        return;
      }

      const fileName = `${typeFilter === "SPOT" ? "referral_" : typeFilter === "MAIN" ? "normal_" : ""}withdrawals_${pdfStatus.toLowerCase()}_${pdfFromDate}_to_${pdfToDate}.pdf`;
      savePdf(list, pdfStatus, `${pdfFromDate} to ${pdfToDate}`, fileName);

      setPdfMsg(`PDF "${fileName}" generated and downloaded successfully! (${list.length} records)`);
    } catch (errPdf) {
      console.error("Generate PDF error:", errPdf);
      setPdfErr(
        errPdf?.response?.data?.msg ||
        errPdf?.response?.data?.message ||
        errPdf?.message ||
        "Failed to generate PDF. Please try again."
      );
    } finally {
      setGeneratingPdf(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    const u = JSON.parse(localStorage.getItem("user") || "null");
    const role = String(u?.role || "").toUpperCase();
    if (!token || !(role.includes("ADMIN") || role.includes("STAFF"))) {
      navigate("/login", { replace: true });
      return;
    }

    fetchWithdrawals();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, typeFilter, fromDate, toDate, navigate]);

  const fetchWithdrawals = async () => {
    if (fromDate && toDate && fromDate > toDate) {
      setErr("From date cannot be later than To date.");
      setWithdrawals([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setErr("");
      const params = { status: statusFilter };
      if (typeFilter !== "ALL") params.walletType = typeFilter;
      if (fromDate) params.fromDate = fromDate;
      if (toDate) params.toDate = toDate;
      const res = await axiosInstance.get("/api/investment/admin/withdrawals", { params });
      const data = res?.data || {};

      if (data?.success || res?.status === 200) {
        const list = Array.isArray(data?.withdrawals)
          ? data.withdrawals
          : Array.isArray(data?.data)
            ? data.data
            : Array.isArray(data)
              ? data
              : [];
        setWithdrawals(list);
      } else {
        setErr(data?.msg || "Failed to fetch investment withdrawals.");
      }
    } catch (e) {
      console.error(`GET /api/investment/admin/withdrawals?status=${statusFilter} error:`, e);
      setErr(
        e?.response?.data?.msg ||
        e?.response?.data?.message ||
        "Failed to load investment withdrawals."
      );
    } finally {
      setLoading(false);
    }
  };

  const openProcessModal = (item, type) => {
    setSelectedTx(item);
    setActionType(type);
    setTransactionId(item.transactionId || "");
    setRemark(item.remark || "");
    setModalErr("");
    setModalMsg("");
  };

  const closeModal = () => {
    setSelectedTx(null);
    setModalErr("");
    setModalMsg("");
    setProcessing(false);
  };

  const handleProcessAction = async (e) => {
    e.preventDefault();
    if (!selectedTx?.id) return;

    if (actionType === "APPROVE" && !transactionId.trim()) {
      setModalErr("Transaction ID / UTR is required to approve a withdrawal.");
      return;
    }

    try {
      setProcessing(true);
      setModalErr("");
      setModalMsg("");

      const payload = {
        action: actionType,
        status: actionType === "APPROVE" ? "APPROVED" : "REJECTED",
        transactionId: transactionId.trim(),
        utrNumber: transactionId.trim(),
        remark: remark.trim(),
        adminNote: remark.trim(),
        adminRemark: remark.trim(),
      };

      let res;
      try {
        res = await axiosInstance.post(`/api/investment/admin/withdrawals/${selectedTx.id}/process`, payload);
      } catch (errPost) {
        res = await axiosInstance.put(`/api/investment/admin/withdrawals/${selectedTx.id}/process`, payload);
      }

      const data = res?.data || {};
      if (data?.success || res?.status === 200) {
        setModalMsg(`Withdrawal #${selectedTx.id} ${actionType.toLowerCase()}d successfully!`);
        setTimeout(() => {
          closeModal();
          fetchWithdrawals();
        }, 1200);
      } else {
        setModalErr(data?.msg || "Failed to process withdrawal request.");
      }
    } catch (e) {
      console.error(`Process withdrawal #${selectedTx.id} error:`, e);
      setModalErr(
        e?.response?.data?.msg ||
        e?.response?.data?.message ||
        "Failed to process withdrawal request."
      );
    } finally {
      setProcessing(false);
    }
  };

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
          min-width: 650px;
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
        }
      `}</style>

      {/* Header */}
      <div style={s.header}>
        <div>
          <div style={s.h1}>{referralOnly ? "Referral Withdraw Report" : "Admin Investment Withdrawals"}</div>
          <div style={s.sub} className="mobile-hide-text">
            {referralOnly
              ? "Withdrawals made from users' referral balance only"
              : "Review and process pending user investment payouts"}
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button
            style={{
              ...s.btn,
              background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
              color: "#fff",
              border: "1px solid #0284c7",
              boxShadow: "0 2px 8px rgba(2,132,199,0.3)",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
            onClick={handleDownloadCurrent}
            disabled={loading}
          >
            <span>Download PDF</span>
          </button>
          <button style={s.btn} onClick={() => navigate("/admin/investments")}>
            ← All Investments
          </button>
          <button style={s.btn} onClick={() => navigate("/admin/dashboard")}>
            ← Dashboard
          </button>
          <button style={s.btn} className="mobile-hide-refresh" onClick={fetchWithdrawals} disabled={loading}>
            {loading ? <LogoSpinner size="sm" inline={true} label="Loading..." /> : "↺ Refresh"}
          </button>
        </div>
      </div>

      {err && <div style={{ ...s.alert, ...s.alertErr }}>{err}</div>}

      {/* Filter Tabs */}
      <div style={s.filterCard}>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ fontSize: 13, fontWeight: 900, color: "#555" }}>Filter Status:</span>
          {["PENDING", "APPROVED", "REJECTED", "ALL"].map((st) => (
            <button
              key={st}
              style={{
                ...s.filterBtn,
                ...(statusFilter === st ? s.filterBtnActive : {}),
              }}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
          {!referralOnly && (
            <>
              <span style={{ fontSize: 13, fontWeight: 900, color: "#555", marginLeft: 8 }}>Type:</span>
              {TYPE_FILTERS.map((tf) => (
                <button
                  key={tf.key}
                  style={{
                    ...s.filterBtn,
                    ...(typeFilter === tf.key ? s.filterBtnActive : {}),
                  }}
                  onClick={() => setTypeFilter(tf.key)}
                >
                  {tf.label}
                </button>
              ))}
            </>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 13, fontWeight: 900, color: "#555", marginLeft: 8 }}>Date:</span>
            <input
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(e) => setFromDate(e.target.value)}
              style={s.dateInput}
              aria-label="From date"
            />
            <span style={{ fontSize: 12, fontWeight: 800, color: "#666" }}>to</span>
            <input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => setToDate(e.target.value)}
              style={s.dateInput}
              aria-label="To date"
            />
            {(fromDate || toDate) && (
              <button
                type="button"
                style={{ ...s.filterBtn, padding: "6px 10px" }}
                onClick={() => {
                  setFromDate("");
                  setToDate("");
                }}
              >
                Clear
              </button>
            )}
          </div>
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10 }}>
            <button
              type="button"
              style={{
                padding: "6px 12px",
                borderRadius: 8,
                border: "1px solid #0284c7",
                background: "#f0f9ff",
                color: "#0284c7",
                fontWeight: 900,
                fontSize: 12,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 4
              }}
              onClick={() => {
                setPdfStatus(statusFilter);
                setPdfErr("");
                setPdfMsg("");
                setShowPdfModal(true);
              }}
            >
              Export PDF
            </button>
            <div style={{ fontSize: 13, fontWeight: 800, color: "#666" }} className="mobile-hide-text">
              Total <b>{withdrawals.length}</b> record(s)
            </div>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div style={s.card}>
        {loading ? (
          <div style={s.loadingBox}>
            <LogoSpinner label="Loading investment withdrawal requests..." /></div>
        ) : withdrawals.length === 0 ? (
          <div style={s.emptyBox}>
            No {typeFilter === "SPOT" ? "referral " : typeFilter === "MAIN" ? "normal " : ""}withdrawal requests found for status <b>{statusFilter}</b>
            {fromDate || toDate ? <> between <b>{fromDate || "start"}</b> and <b>{toDate || "today"}</b></> : null}.
          </div>
        ) : (
          <div className="table-responsive-container" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            <table style={{ ...s.table, minWidth: 650 }}>
              <thead>
                <tr>
                  <th style={s.th}>ID</th>
                  <th style={s.th}>User Details</th>
                  <th style={s.th}>Amount</th>
                  <th style={s.th}>Type</th>
                  <th style={s.th}>Bank Details</th>
                  <th style={s.th}>Status</th>
                  <th style={s.th}>Requested Date</th>
                  <th style={s.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {withdrawals.map((w) => {
                  const user = w.User || w.user || {};
                  const bank = getBank(w);
                  const isPending = String(w.status).toUpperCase() === "PENDING";
                  const isApproved = String(w.status).toUpperCase() === "APPROVED";

                  return (
                    <tr key={w.id} style={s.tr}>
                      <td style={s.td}>
                        <span style={s.idBadge}>#{w.id}</span>
                      </td>
                      <td style={s.td}>
                        <div style={{ fontWeight: 950, color: "#111" }}>{user.name || `User #${w.userId}`}</div>
                        <div style={{ fontSize: 12, color: "#2563eb", marginTop: 2 }}>ID: <b>{user.userID || w.userId}</b></div>
                        <div style={{ fontSize: 11, color: "#666", marginTop: 2 }}>{user.phone || "-"} • {user.email || "-"}</div>
                      </td>
                      <td style={s.td}>
                        <div style={{ fontSize: 15, fontWeight: 950, color: "#be123c" }}>{money(w.amount)}</div>
                      </td>
                      <td style={s.td}>
                        <span
                          style={{
                            ...s.statusPill,
                            background: isReferral(w) ? "#f5f3ff" : "#eff6ff",
                            color: isReferral(w) ? "#6d28d9" : "#1d4ed8",
                            borderColor: isReferral(w) ? "#ddd6fe" : "#bfdbfe",
                          }}
                        >
                          {isReferral(w) ? "Referral Withdraw" : "Normal Withdraw"}
                        </span>
                      </td>
                      <td style={s.td}>
                        {bank.accountNumber ? (
                          <div style={{ fontSize: 12, lineHeight: 1.4 }}>
                            <div>Acc: <b>{bank.accountNumber}</b></div>
                            <div>IFSC: <b>{bank.ifscCode || bank.ifsc}</b></div>
                            <div style={{ color: "#666" }}>{bank.accountHolderName} ({bank.bankName || "Bank"})</div>
                          </div>
                        ) : (
                          <span style={{ fontSize: 12, color: "#999" }}>- No Bank Details -</span>
                        )}
                      </td>
                      <td style={s.td}>
                        <span
                          style={{
                            ...s.statusPill,
                            background: isPending ? "#fff7ed" : isApproved ? "#e6f4ea" : "#fff0f0",
                            color: isPending ? "#c2410c" : isApproved ? "#166534" : "#b00020",
                            borderColor: isPending ? "#fed7aa" : isApproved ? "#b9f6c7" : "#ffd2d2",
                          }}
                        >
                          ● {w.status || "PENDING"}
                        </span>
                      </td>
                      <td style={s.td}>{fmtDate(w.createdAt)}</td>
                      <td style={s.td}>
                        {isPending ? (
                          <div style={{ display: "flex", gap: 6 }}>
                            <button
                              style={s.approveBtn}
                              onClick={() => openProcessModal(w, "APPROVE")}
                            >
                              Approve
                            </button>
                            <button
                              style={s.rejectBtn}
                              onClick={() => openProcessModal(w, "REJECT")}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <div style={{ fontSize: 12, color: "#666" }}>
                            {w.transactionId && <div>Txn: <b>{w.transactionId}</b></div>}
                            {w.adminNote && <div>Note: {w.adminNote}</div>}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* PROCESS MODAL */}
      {selectedTx && (
        <div style={s.modalOverlay} onClick={closeModal}>
          <div style={s.modalContent} onClick={(e) => e.stopPropagation()}>
            <div style={s.modalHeader}>
              <div style={{ fontSize: 16, fontWeight: 950 }}>
                {actionType === "APPROVE" ? "Approve Withdrawal Request" : "Reject Withdrawal Request"}
              </div>
              <button style={s.closeBtn} onClick={closeModal}>✕</button>
            </div>

            <form onSubmit={handleProcessAction} style={s.modalBody}>
              <div style={{ marginBottom: 14, fontSize: 13, color: "#333" }}>
                Processing withdrawal <b>#{selectedTx.id}</b> for Amount <b>{money(selectedTx.amount)}</b>
              </div>

              {modalMsg && <div style={{ ...s.alert, ...s.alertSuccess }}>{modalMsg}</div>}
              {modalErr && <div style={{ ...s.alert, ...s.alertErr }}>{modalErr}</div>}

              {actionType === "APPROVE" && (
                <div style={s.fieldGroup}>
                  <label style={s.label}>Bank Transaction ID / UTR Reference *</label>
                  <input
                    style={s.input}
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="e.g. UTR1298374928"
                    required
                  />
                </div>
              )}

              <div style={{ ...s.fieldGroup, marginTop: 12 }}>
                <label style={s.label}>Admin Note / Remark (Optional)</label>
                <textarea
                  style={{ ...s.input, minHeight: 70, resize: "vertical" }}
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  placeholder="e.g. Processed via IMPS bank transfer"
                />
              </div>

              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
                <button type="button" style={s.btn} onClick={closeModal} disabled={processing}>
                  Cancel
                </button>
                <button
                  type="submit"
                  style={actionType === "APPROVE" ? s.btnPrimary : s.rejectBtnLarge}
                  disabled={processing}
                >
                  {processing ? "Processing..." : actionType === "APPROVE" ? "Confirm Approve" : "Confirm Reject"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PDF DOWNLOAD MODAL */}
      {showPdfModal && (
        <div style={s.modalOverlay} onClick={() => !generatingPdf && setShowPdfModal(false)}>
          <div style={{ ...s.modalContent, maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
            <div style={s.modalHeader}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                
                <div>
                  <div style={{ fontSize: 16, fontWeight: 950, color: "#0f172a" }}>Download Withdrawals Report (PDF)</div>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                    Export formatted PDF statement for selected status and dates
                  </div>
                </div>
              </div>
              <button
                style={s.closeBtn}
                onClick={() => {
                  setShowPdfModal(false);
                  setPdfErr("");
                  setPdfMsg("");
                }}
                disabled={generatingPdf}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGeneratePdf} style={s.modalBody}>
              {pdfMsg && <div style={{ ...s.alert, ...s.alertSuccess, fontSize: 13 }}>{pdfMsg}</div>}
              {pdfErr && <div style={{ ...s.alert, ...s.alertErr, fontSize: 13 }}>{pdfErr}</div>}

              {/* Status Selection */}
              <div style={s.fieldGroup}>
                <label style={s.label}>Withdrawal Status *</label>
                <select
                  style={s.select}
                  value={pdfStatus}
                  onChange={(e) => setPdfStatus(e.target.value)}
                  disabled={generatingPdf}
                >
                  <option value="APPROVED">APPROVED (Processed & Settled)</option>
                  <option value="PENDING">PENDING (Awaiting Process)</option>
                  <option value="REJECTED">REJECTED (Declined)</option>
                  <option value="ALL">ALL (All Records)</option>
                </select>
              </div>

              {/* Date Range Inputs */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 14 }}>
                <div style={s.fieldGroup}>
                  <label style={s.label}>From Date *</label>
                  <input
                    type="date"
                    style={s.input}
                    value={pdfFromDate}
                    onChange={(e) => setPdfFromDate(e.target.value)}
                    required
                    disabled={generatingPdf}
                  />
                </div>
                <div style={s.fieldGroup}>
                  <label style={s.label}>To Date *</label>
                  <input
                    type="date"
                    style={s.input}
                    value={pdfToDate}
                    onChange={(e) => setPdfToDate(e.target.value)}
                    required
                    disabled={generatingPdf}
                  />
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div style={{ marginTop: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: "#64748b", marginBottom: 6 }}>
                  Quick Date Range:
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    style={s.presetBtn}
                    onClick={() => {
                      setPdfFromDate(getFirstDayOfMonth());
                      setPdfToDate(getTodayDate());
                    }}
                    disabled={generatingPdf}
                  >
                    This Month
                  </button>
                  <button
                    type="button"
                    style={s.presetBtn}
                    onClick={() => {
                      setPdfFromDate(getDateNDaysAgo(7));
                      setPdfToDate(getTodayDate());
                    }}
                    disabled={generatingPdf}
                  >
                    Last 7 Days
                  </button>
                  <button
                    type="button"
                    style={s.presetBtn}
                    onClick={() => {
                      setPdfFromDate(getDateNDaysAgo(30));
                      setPdfToDate(getTodayDate());
                    }}
                    disabled={generatingPdf}
                  >
                    Last 30 Days
                  </button>
                  <button
                    type="button"
                    style={s.presetBtn}
                    onClick={() => {
                      setPdfFromDate(getTodayDate());
                      setPdfToDate(getTodayDate());
                    }}
                    disabled={generatingPdf}
                  >
                    Today
                  </button>
                </div>
              </div>

              {/* Info Pill */}
              <div
                style={{
                  marginTop: 16,
                  padding: "10px 14px",
                  borderRadius: 10,
                  background: "#f0f9ff",
                  border: "1px solid #bae6fd",
                  fontSize: 12,
                  color: "#0369a1",
                  fontWeight: 600,
                  lineHeight: 1.45,
                }}
              >
                The generated PDF will include <strong>Investor Name, User ID, Amount, Bank Details (A/C, IFSC, Bank Name), Status, Date,</strong> and <strong>Transaction ID / UTR</strong> in landscape format.
              </div>

              {/* Action Buttons */}
              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
                <button
                  type="button"
                  style={s.btn}
                  onClick={() => {
                    setShowPdfModal(false);
                    setPdfErr("");
                    setPdfMsg("");
                  }}
                  disabled={generatingPdf}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    ...s.btnPrimary,
                    background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
                    borderColor: "#0284c7",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    cursor: generatingPdf ? "not-allowed" : "pointer",
                    boxShadow: "0 2px 8px rgba(2,132,199,0.3)"
                  }}
                  disabled={generatingPdf}
                >
                  {generatingPdf ? (
                    <LogoSpinner size="sm" inline label="Generating PDF..." />
                  ) : (
                    <>
                      <span>Generate PDF</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------- STYLES ----------------
const s = withAdminTheme({
  dateInput: {
    padding: "6px 8px",
    borderRadius: 8,
    border: "1px solid #cbd5e1",
    fontSize: 13,
    fontWeight: 700,
    color: "#0f172a",
    background: "#fff",
    outline: "none",
  },
  page: { padding: 20, minHeight: "100vh", background: "#f4f6f8", color: "#111", fontFamily: "Segoe UI, Inter, system-ui, -apple-system, Arial" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12, flexWrap: "wrap", marginBottom: 16 },
  h1: { fontSize: 22, fontWeight: 950, color: "#111" },
  sub: { fontSize: 13, color: "#666", marginTop: 4 },

  btn: { padding: "10px 14px", borderRadius: 10, border: "1px solid #ddd", background: "#fff", cursor: "pointer", fontWeight: 900, color: "#111" },
  btnPrimary: { padding: "10px 18px", borderRadius: 10, border: "1px solid #166534", background: "#166534", color: "#fff", cursor: "pointer", fontWeight: 950 },
  rejectBtnLarge: { padding: "10px 18px", borderRadius: 10, border: "1px solid #b00020", background: "#b00020", color: "#fff", cursor: "pointer", fontWeight: 950 },

  filterCard: { background: "#fff", borderRadius: 12, padding: 12, boxShadow: "0 2px 8px rgba(0,0,0,0.04)", border: "1px solid rgba(0,0,0,0.06)", marginBottom: 16 },
  filterBtn: { padding: "8px 14px", borderRadius: 8, border: "1px solid #ddd", background: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 800 },
  filterBtnActive: { background: "#0f172a", color: "#fff", borderColor: "#0f172a" },

  card: { background: "#fff", borderRadius: 14, padding: 16, boxShadow: "0 2px 12px rgba(0,0,0,0.06)", border: "1px solid rgba(0,0,0,0.06)" },

  alert: { marginBottom: 14, padding: 12, borderRadius: 10, fontWeight: 800, border: "1px solid" },
  alertErr: { background: "#fff0f0", borderColor: "#ffd2d2", color: "#b00020" },
  alertSuccess: { background: "#f0fdf4", borderColor: "#b9f6c7", color: "#166534" },

  loadingBox: { padding: 40, textAlign: "center", fontWeight: 700, color: "#555" },
  emptyBox: { padding: 40, textAlign: "center", color: "#666", fontWeight: 700 },
  spinner: { width: 16, height: 16, borderRadius: "50%", border: "2px solid #cbd5e1", borderTopColor: "#111", animation: "spin .7s linear infinite", display: "inline-block", marginRight: 8 },

  table: { width: "100%", borderCollapse: "collapse" },
  th: { textAlign: "left", padding: "12px 14px", borderBottom: "2px solid #f1f5f9", fontSize: 12, color: "#64748b", fontWeight: 900, background: "#f8fafc" },
  tr: { borderBottom: "1px solid #f1f5f9" },
  td: { padding: "12px 14px", fontSize: 13, color: "#111", verticalAlign: "middle" },

  idBadge: { fontWeight: 900, background: "#f1f5f9", color: "#334155", padding: "3px 8px", borderRadius: 6, fontSize: 12 },
  statusPill: { fontSize: 11, fontWeight: 900, padding: "3px 9px", borderRadius: 999, border: "1px solid", display: "inline-block" },

  approveBtn: { padding: "6px 12px", borderRadius: 8, border: "1px solid #b9f6c7", background: "#e6f4ea", color: "#166534", cursor: "pointer", fontWeight: 900, fontSize: 12 },
  rejectBtn: { padding: "6px 12px", borderRadius: 8, border: "1px solid #ffd2d2", background: "#fff0f0", color: "#b00020", cursor: "pointer", fontWeight: 900, fontSize: 12 },

  modalOverlay: { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.5)", display: "grid", placeItems: "center", zIndex: 9999, padding: 16 },
  modalContent: { background: "#fff", borderRadius: 16, maxWidth: 500, width: "100%", boxShadow: "0 10px 40px rgba(0,0,0,0.25)" },
  modalHeader: { padding: "14px 18px", borderBottom: "1px solid #eee", display: "flex", justifyContent: "space-between", alignItems: "center" },
  closeBtn: { background: "#eee", border: "none", borderRadius: "50%", width: 28, height: 28, cursor: "pointer", fontWeight: 900 },
  modalBody: { padding: 18 },
  fieldGroup: { display: "flex", flexDirection: "column", gap: 6 },
  label: { fontSize: 12, fontWeight: 800, color: "#334155" },
  input: { padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13, outline: "none", fontWeight: 700 },
  select: { padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13, outline: "none", fontWeight: 700, background: "#fff", cursor: "pointer" },
  presetBtn: { padding: "5px 10px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#f8fafc", color: "#334155", fontSize: 11, fontWeight: 800, cursor: "pointer" },
});
