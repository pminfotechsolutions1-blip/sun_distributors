import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import LogoSpinner from "../components/LogoSpinner";
import { withAdminTheme } from "./adminTheme";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// jsPDF's built-in fonts have no ₹ glyph, so the PDF uses "Rs."
const pdfAmt = (v) => Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const money =(v) => `₹${Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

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

export default function AdminInvestments() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [investments, setInvestments] = useState([]);
  const [totalCount, setTotalCount] = useState(0);

  // Search and Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [apiTotalAllBalances, setApiTotalAllBalances] = useState(null); // response-level "totalAllBalances"

  useEffect(() => {
    const token = localStorage.getItem("token");
    const u = JSON.parse(localStorage.getItem("user") || "null");
    const role = String(u?.role || "").toUpperCase();
    if (!token || !(role.includes("ADMIN") || role.includes("STAFF"))) {
      navigate("/login", { replace: true });
      return;
    }

    fetchInvestments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  const fetchInvestments = async () => {
    try {
      setLoading(true);
      setErr("");
      const res = await axiosInstance.get("/api/investment/admin/all-investments");
      const data = res?.data || {};

      if (data?.success || res?.status === 200) {
        const list = Array.isArray(data?.investments) ? data.investments : Array.isArray(data) ? data : [];
        setInvestments(list);
        setTotalCount(data?.count ?? list.length);
        setApiTotalAllBalances(data?.totalAllBalances ?? null);
      } else {
        setErr(data?.msg || "Failed to fetch investments list.");
      }
    } catch (e) {
      console.error("GET /api/investment/admin/all-investments error:", e);
      setErr(
        e?.response?.data?.msg ||
        e?.response?.data?.message ||
        "Failed to load investment details from server."
      );
    } finally {
      setLoading(false);
    }
  };

  // Navigate to full user investment details page
  const handleViewUserInvestment = (userID) => {
    if (!userID) return;
    navigate(`/admin/user-investment/${userID}`);
  };

  // Filter investments based on search and status
  const filteredInvestments = investments.filter((inv) => {
    const q = searchQuery.toLowerCase().trim();
    const user = inv?.User || {};
    const userName = (user?.name || "").toLowerCase();
    const userID = (user?.userID || "").toLowerCase();
    const email = (user?.email || "").toLowerCase();
    const phone = (user?.phone || "").toLowerCase();
    const invId = String(inv?.id || "");

    const matchesSearch =
      !q ||
      userName.includes(q) ||
      userID.includes(q) ||
      email.includes(q) ||
      phone.includes(q) ||
      invId.includes(q);

    const matchesStatus =
      statusFilter === "ALL" ||
      String(inv?.status || "").toUpperCase() === statusFilter.toUpperCase();

    return matchesSearch && matchesStatus;
  });

  // Calculate Totals
  const totalInvestedSum = filteredInvestments.reduce((acc, item) => acc + Number(item.totalInvested || 0), 0);
  const activeInvestmentSum = filteredInvestments.reduce((acc, item) => acc + Number(item.activeInvestment || 0), 0);
  const roiBalanceSum = filteredInvestments.reduce((acc, item) => acc + Number(item.roiBalance || 0), 0);
  const commissionBalanceSum = filteredInvestments.reduce((acc, item) => acc + Number(item.commissionBalance || 0), 0);
  const availableBalanceSum = filteredInvestments.reduce((acc, item) => {
    const val = item?.availableBalance !== undefined && item?.availableBalance !== null
      ? Number(item.availableBalance)
      : (Number(item?.roiBalance || 0) + Number(item?.commissionBalance || 0));
    return acc + (isNaN(val) ? 0 : val);
  }, 0);
  const totalWithdrawnSum = filteredInvestments.reduce((acc, item) => acc + Number(item.totalWithdrawn || 0), 0);

  // "totalAllBalances" (sent as a string, e.g. "14299.94"): use the per-row values when the API sends them
  // (so the card follows the search/filter), otherwise the response-level total
  const rowsHaveAllBalances = filteredInvestments.some((item) => item?.totalAllBalances != null);
  const totalAllBalancesSum = rowsHaveAllBalances
    ? filteredInvestments.reduce((acc, item) => acc + (Number(item.totalAllBalances) || 0), 0)
    : Number(apiTotalAllBalances || 0);

  /* Download the investments currently shown (search + status filter applied) as a PDF; also opens it in a new tab */
  const handleDownloadPdf = () => {
    const list = filteredInvestments;
    if (!list.length) return;

    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Header band
    doc.setFillColor(49, 46, 129);
    doc.rect(0, 0, pageWidth, 52, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(255, 255, 255);
    doc.text("MY SUN - ALL INVESTMENTS REPORT", 24, 32);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(199, 210, 254);
    doc.text(`Generated: ${fmtDate(new Date().toISOString())}`, pageWidth - 24, 32, { align: "right" });

    // Filter line
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    const filterText = [
      `Status: ${statusFilter === "ALL" ? "All" : statusFilter}`,
      searchQuery ? `Search: "${searchQuery}"` : null,
      `Records: ${list.length}`,
    ].filter(Boolean).join("    |    ");
    doc.text(filterText, 24, 70);

    // Summary boxes (same totals as the cards on the page)
    const summary = [
      ["Total Invested", totalInvestedSum],
      ["Active Capital", activeInvestmentSum],
      ["ROI Balance", roiBalanceSum],
      ["Commission", commissionBalanceSum],
      ["Available Balance", availableBalanceSum],
      ["Total Withdrawn", totalWithdrawnSum],
      ["Total All Balances", totalAllBalancesSum],
    ];
    const gap = 6;
    const boxW = (pageWidth - 48 - gap * (summary.length - 1)) / summary.length;
    summary.forEach(([label, val], i) => {
      const x = 24 + i * (boxW + gap);
      doc.setFillColor(238, 242, 255);
      doc.setDrawColor(199, 210, 254);
      doc.roundedRect(x, 80, boxW, 40, 4, 4, "FD");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text(label.toUpperCase(), x + 7, 94);
      doc.setFontSize(9.5);
      doc.setTextColor(30, 27, 75);
      doc.text(`Rs. ${pdfAmt(val)}`, x + 7, 110);
    });

    const head = [[
      "#", "Inv ID", "Name", "User ID", "Phone / Email", "Total Invested", "Active Capital",
      "ROI Balance", "Commission", "Available", "Withdrawn", "Total All Bal.", "Created",
    ]];
    const body = list.map((inv, i) => {
      const u = inv?.User || {};
      const avail = inv?.availableBalance !== undefined && inv?.availableBalance !== null
        ? inv.availableBalance
        : Number(inv?.roiBalance || 0) + Number(inv?.commissionBalance || 0);
      return [
        String(i + 1),
        `#${inv.id}`,
        u.name || "N/A",
        u.userID || `User #${inv.userId}`,
        `${safe(u.phone)}\n${safe(u.email)}`,
        pdfAmt(inv.totalInvested),
        pdfAmt(inv.activeInvestment),
        pdfAmt(inv.roiBalance),
        pdfAmt(inv.commissionBalance),
        pdfAmt(avail),
        pdfAmt(inv.totalWithdrawn),
        inv?.totalAllBalances != null ? pdfAmt(inv.totalAllBalances) : "-",
        fmtDate(inv.createdAt),
      ];
    });
    const foot = [[
      "", "", "TOTAL", "", "",
      pdfAmt(totalInvestedSum), pdfAmt(activeInvestmentSum), pdfAmt(roiBalanceSum), pdfAmt(commissionBalanceSum),
      pdfAmt(availableBalanceSum), pdfAmt(totalWithdrawnSum), pdfAmt(totalAllBalancesSum), "",
    ]];

    autoTable(doc, {
      startY: 132,
      head,
      body,
      foot,
      showFoot: "lastPage",
      theme: "grid",
      margin: { left: 24, right: 24, top: 40, bottom: 36 },
      styles: { font: "helvetica", fontSize: 7.5, cellPadding: 4, overflow: "linebreak", valign: "middle", textColor: [30, 41, 59] },
      headStyles: { fillColor: [49, 46, 129], textColor: [255, 255, 255], fontStyle: "bold", fontSize: 7.5 },
      footStyles: { fillColor: [224, 231, 255], textColor: [30, 27, 75], fontStyle: "bold", halign: "right" },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { halign: "center", cellWidth: 22 },
        1: { halign: "center", cellWidth: 36, fontStyle: "bold" },
        2: { cellWidth: 80, fontStyle: "bold" },
        3: { cellWidth: 52 },
        4: { cellWidth: 110 },
        5: { halign: "right" },
        6: { halign: "right", textColor: [22, 101, 52] },
        7: { halign: "right", textColor: [126, 34, 206] },
        8: { halign: "right", textColor: [194, 65, 12] },
        9: { halign: "right", textColor: [4, 120, 87] },
        10: { halign: "right", textColor: [190, 18, 60] },
        11: { halign: "right", textColor: [55, 48, 163], fontStyle: "bold" },
        12: { cellWidth: 66 },
      },
      didDrawPage: () => {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text("Confidential - MY SUN Admin Portal", 24, pageHeight - 16);
        doc.text(`Page ${doc.internal.getNumberOfPages()}`, pageWidth - 24, pageHeight - 16, { align: "right" });
      },
    });

    const fileName = `all_investments_${new Date().toISOString().slice(0, 10)}.pdf`;
    window.open(doc.output("bloburl"), "_blank"); // open for viewing
    doc.save(fileName); // and download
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
          min-width: 800px;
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
          .summary-grid { grid-template-columns: repeat(2, 1fr) !important; gap: 10px !important; }
        }
        @media (max-width: 500px) {
          .summary-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }
        .user-clickable-cell {
          cursor: pointer;
          transition: background 0.15s ease;
        }
        .user-clickable-cell:hover {
          background-color: #f1f5f9 !important;
        }
      `}</style>

      {/* Header */}
      <div style={s.header}>
        <div>
          <div style={s.h1}>Admin All Investments</div>
          <div style={s.sub} className="mobile-hide-text">
            Manage and view all user investments, ROI balances, commissions, and withdrawal stats
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button style={s.btn} onClick={() => navigate("/admin/dashboard")}>
            ← Dashboard
          </button>
          <button style={s.btnPrimary} onClick={() => navigate("/admin/topup")}>
            + Add Investment Top Up
          </button>
          <button
            style={{ ...s.btn, background: "#be123c", borderColor: "#be123c", color: "#fff" }}
            onClick={handleDownloadPdf}
            disabled={loading || filteredInvestments.length === 0}
            title="Download the investments shown below as PDF"
          >
            Download PDF
          </button>
          <button style={s.btn} className="mobile-hide-refresh" onClick={fetchInvestments} disabled={loading}>
            {loading ? <LogoSpinner size="sm" inline={true} label="Loading..." /> : "↺ Refresh"}
          </button>
        </div>
      </div>

      {/* Alerts */}
      {err && <div style={{ ...s.alert, ...s.alertErr }}>{err}</div>}

      {/* Summary Cards Grid */}
      <div style={s.summaryGrid} className="summary-grid">
        <div style={{ ...s.sumCard, borderColor: "#cbd5e1", background: "#fff" }}>
          <div style={s.sumLabel}>Total Invested</div>
          <div style={{ ...s.sumVal, color: "#111" }}>{money(totalInvestedSum)}</div>
          <div style={s.sumSub} className="mobile-hide-text">{filteredInvestments.length} Investments record(s)</div>
        </div>

        <div style={{ ...s.sumCard, borderColor: "#b9f6c7", background: "#f0fdf4" }}>
          <div style={s.sumLabel}>Active Capital</div>
          <div style={{ ...s.sumVal, color: "#166534" }}>{money(activeInvestmentSum)}</div>
          <div style={s.sumSub} className="mobile-hide-text">Currently active active pool</div>
        </div>

        <div style={{ ...s.sumCard, borderColor: "#e9d5ff", background: "#faf5ff" }}>
          <div style={s.sumLabel}>ROI Balance</div>
          <div style={{ ...s.sumVal, color: "#7e22ce" }}>{money(roiBalanceSum)}</div>
          <div style={s.sumSub} className="mobile-hide-text">Earned return pool</div>
        </div>

        <div style={{ ...s.sumCard, borderColor: "#fed7aa", background: "#fff7ed" }}>
          <div style={s.sumLabel}>Commission Balance</div>
          <div style={{ ...s.sumVal, color: "#c2410c" }}>{money(commissionBalanceSum)}</div>
          <div style={s.sumSub} className="mobile-hide-text">Team / referral rewards</div>
        </div>

        <div style={{ ...s.sumCard, borderColor: "#a7f3d0", background: "#ecfdf5" }}>
          <div style={s.sumLabel}>Available Balance</div>
          <div style={{ ...s.sumVal, color: "#047857" }}>{money(availableBalanceSum)}</div>
          <div style={s.sumSub} className="mobile-hide-text">Ready for withdrawal</div>
        </div>

        <div style={{ ...s.sumCard, borderColor: "#fecdd3", background: "#fff1f2" }}>
          <div style={s.sumLabel}>Total Withdrawn</div>
          <div style={{ ...s.sumVal, color: "#be123c" }}>{money(totalWithdrawnSum)}</div>
          <div style={s.sumSub} className="mobile-hide-text">Total earnings paid out</div>
        </div>

        <div style={{ ...s.sumCard, borderColor: "#c7d2fe", background: "#eef2ff" }}>
          <div style={s.sumLabel}>Total All Balances</div>
          <div style={{ ...s.sumVal, color: "#3730a3" }}>{money(totalAllBalancesSum)}</div>
          <div style={s.sumSub} className="mobile-hide-text">All wallet balances combined</div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div style={s.filterCard}>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ flex: 1, minWidth: 240 }}>
            <input
              style={s.input}
              placeholder="Search by User Name, User ID (e.g. S312914), Email, Phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div style={{ width: 160 }}>
            <select
              style={s.select}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="PENDING">PENDING</option>
            </select>
          </div>

          {searchQuery && (
            <button
              style={s.smallBtn}
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("ALL");
              }}
            >
              Clear Search
            </button>
          )}

          <div style={{ marginLeft: "auto", fontSize: 13, fontWeight: 700, color: "#666" }} className="mobile-hide-text">
            Showing <b>{filteredInvestments.length}</b> of <b>{totalCount}</b> investments
          </div>
        </div>
      </div>

      {/* Main Content Table / List */}
      <div style={s.card}>
        {loading ? (
          <div style={s.loadingBox}>
            <LogoSpinner label="Loading all user investments..." /></div>
        ) : filteredInvestments.length === 0 ? (
          <div style={s.emptyBox}>
            
            <div style={{ fontSize: 16, fontWeight: 900 }}>No Investment Records Found</div>
            <div style={{ fontSize: 13, color: "#666", marginTop: 4 }}>
              {searchQuery || statusFilter !== "ALL"
                ? "Try adjusting your search query or filters."
                : "No user investments are recorded in the system."}
            </div>
          </div>
        ) : (
          <div className="table-responsive-container" style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            <table style={{ ...s.table, minWidth: 800 }}>
              <thead>
                <tr>
                  <th style={s.th}>Inv ID</th>
                  <th style={s.th}>User Details (Click to open full page)</th>
                  <th style={s.th}>Total Invested</th>
                  <th style={s.th}>Active Capital</th>
                  <th style={s.th}>ROI Balance</th>
                  <th style={s.th}>Commission</th>
                  <th style={s.th}>Available Balance</th>
                  <th style={s.th}>Withdrawn</th>
                  <th style={s.th}>Total All Balances</th>
                  <th style={s.th}>Created Date</th>
                  <th style={s.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvestments.map((inv) => {
                  const user = inv?.User || {};
                  const targetId = user.userID || user.id || inv.userId;

                  return (
                    <tr key={inv.id} style={s.tr}>
                      <td style={s.td}>
                        <span style={s.idBadge}>#{inv.id}</span>
                      </td>
                      <td
                        style={{ ...s.td, cursor: "pointer" }}
                        className="user-clickable-cell"
                        onClick={() => handleViewUserInvestment(targetId)}
                        title="Click to view full page details for this user"
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          
                          <div>
                            <div style={s.userNameLink}>{user.name || "N/A"}</div>
                            <div style={s.userIdTag}>
                              ID: <b>{user.userID || `User #${inv.userId}`}</b>
                            </div>
                            <div style={s.userMeta}>
                              {safe(user.phone)} • {safe(user.email)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={s.td}>
                        <span style={s.amountPrimary}>{money(inv.totalInvested)}</span>
                      </td>
                      <td style={s.td}>
                        <span style={s.amountSuccess}>{money(inv.activeInvestment)}</span>
                      </td>
                      <td style={s.td}>
                        <span style={s.amountPurple}>{money(inv.roiBalance)}</span>
                      </td>
                      <td style={s.td}>
                        <span style={s.amountOrange}>{money(inv.commissionBalance)}</span>
                      </td>
                      <td style={s.td}>
                        <span style={s.amountEmerald}>
                          {money(
                            inv?.availableBalance !== undefined && inv?.availableBalance !== null
                              ? inv.availableBalance
                              : (Number(inv?.roiBalance || 0) + Number(inv?.commissionBalance || 0))
                          )}
                        </span>
                      </td>
                      <td style={s.td}>
                        <span style={s.amountRed}>{money(inv.totalWithdrawn)}</span>
                      </td>
                      <td style={s.td}>
                        <span style={s.amountIndigo}>
                          {inv?.totalAllBalances != null ? money(inv.totalAllBalances) : "—"}
                        </span>
                      </td>
                      <td style={s.td}>{fmtDate(inv.createdAt)}</td>
                      <td style={s.td}>
                        <div style={{ display: "flex", gap: 6, flexWrap: "nowrap" }}>
                          <button
                            style={s.viewBtn}
                            onClick={() => handleViewUserInvestment(targetId)}
                            title="Open full page for user investment details"
                          >
                            View Details Page
                          </button>
                          <button
                            style={s.topupBtn}
                            onClick={() =>
                              navigate("/admin/topup", {
                                state: { userID: user.userID || user.id },
                              })
                            }
                            title="Add Top Up for this user"
                          >
                            + Top Up
                          </button>
                        </div>
                      </td>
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
  smallBtn: {
    padding: "8px 12px",
    borderRadius: 8,
    border: "1px solid #ccc",
    background: "#fff",
    cursor: "pointer",
    fontSize: 12,
    fontWeight: 700,
  },

  summaryGrid: {
    display: "grid",
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: 12,
    marginBottom: 16,
  },
  sumCard: {
    padding: 14,
    borderRadius: 12,
    border: "1px solid",
    boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
  },
  sumLabel: { fontSize: 12, fontWeight: 700, color: "#555" },
  sumVal: { fontSize: 20, fontWeight: 950, marginTop: 4 },
  sumSub: { fontSize: 11, color: "#777", marginTop: 4, fontWeight: 600 },

  filterCard: {
    background: "#fff",
    borderRadius: 12,
    padding: 12,
    boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
    border: "1px solid rgba(0,0,0,0.06)",
    marginBottom: 16,
  },
  input: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 8,
    border: "1px solid #ddd",
    outline: "none",
    fontWeight: 600,
    fontSize: 13,
    boxSizing: "border-box",
  },
  select: {
    width: "100%",
    padding: "10px 12px",
    borderRadius: 8,
    border: "1px solid #ddd",
    outline: "none",
    fontWeight: 700,
    fontSize: 13,
    background: "#fff",
    cursor: "pointer",
    boxSizing: "border-box",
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
  emptyBox: { padding: 40, textAlign: "center", color: "#555" },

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
  userNameLink: { fontWeight: 950, fontSize: 14, color: "#2563eb", textDecoration: "underline" },
  userIdTag: { fontSize: 12, color: "#444", marginTop: 2 },
  userMeta: { fontSize: 11, color: "#777", marginTop: 2 },
  viewIcon: { fontSize: 16 },

  amountPrimary: { fontWeight: 950, fontSize: 14, color: "#111" },
  amountSuccess: { fontWeight: 950, fontSize: 14, color: "#166534" },
  amountPurple: { fontWeight: 950, fontSize: 14, color: "#7e22ce" },
  amountOrange: { fontWeight: 950, fontSize: 14, color: "#c2410c" },
  amountEmerald: { fontWeight: 950, fontSize: 14, color: "#047857" },
  amountRed: { fontWeight: 950, fontSize: 14, color: "#be123c" },
  amountIndigo: { fontWeight: 950, fontSize: 14, color: "#3730a3" },

  statusPill: {
    fontSize: 11,
    fontWeight: 900,
    padding: "3px 9px",
    borderRadius: 999,
    border: "1px solid",
    display: "inline-block",
  },

  viewBtn: {
    padding: "6px 12px",
    borderRadius: 8,
    border: "1px solid #2563eb",
    background: "#eff6ff",
    color: "#1d4ed8",
    cursor: "pointer",
    fontSize: 12,
    fontWeight: 800,
  },
  topupBtn: {
    padding: "6px 12px",
    borderRadius: 8,
    border: "1px solid #111",
    background: "#111",
    color: "#fff",
    cursor: "pointer",
    fontSize: 12,
    fontWeight: 800,
  },
});
