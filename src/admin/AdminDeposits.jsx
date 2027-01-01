import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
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

export default function AdminDeposits() {
  const navigate = useNavigate();

  // State
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [deposits, setDeposits] = useState([]);

  // Filters State
  const [statusFilter, setStatusFilter] = useState("");
  const [paymodeFilter, setPaymodeFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Modal State for Action (Approve / Reject)
  const [selectedDeposit, setSelectedDeposit] = useState(null);
  const [actionType, setActionType] = useState("APPROVE"); // "APPROVE" or "REJECT"
  const [adminNote, setAdminNote] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);

  // Proof Image Preview Modal
  const [previewImage, setPreviewImage] = useState(null);

  // Auth Check
  useEffect(() => {
    const token = localStorage.getItem("token");
    const u = JSON.parse(localStorage.getItem("user") || "null");
    const role = String(u?.role || "").toUpperCase();
    if (!token || !(role.includes("ADMIN") || role.includes("STAFF"))) {
      navigate("/login", { replace: true });
      return;
    }

    fetchDeposits();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, statusFilter, paymodeFilter, startDate, endDate]);

  // Fetch deposits with query params
  const fetchDeposits = async () => {
    try {
      setLoading(true);
      setErr("");

      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (paymodeFilter) params.paymode = paymodeFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await axiosInstance.get("/api/deposits", { params });
      const data = res?.data;

      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.deposits)
          ? data.deposits
          : Array.isArray(data?.data)
            ? data.data
            : [];

      setDeposits(list);
    } catch (e) {
      console.error("GET /api/deposits error:", e);
      setErr(
        e?.response?.data?.msg ||
        e?.response?.data?.message ||
        "Failed to load deposit requests."
      );
      setDeposits([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    fetchDeposits();
  };

  const handleResetFilters = () => {
    setStatusFilter("");
    setPaymodeFilter("");
    setSearchQuery("");
    setStartDate("");
    setEndDate("");
  };

  // Open Action Modal
  const openActionModal = (dep, action) => {
    setSelectedDeposit(dep);
    setActionType(action);
    setAdminNote(action === "APPROVE" ? "Payment verified" : "");
    setMsg("");
    setErr("");
  };

  // Submit Action (PUT /api/deposits/:id/action)
  const handleActionSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!selectedDeposit) return;

    try {
      setSubmittingAction(true);
      setMsg("");
      setErr("");

      const payload = {
        action: actionType,
        adminNote: adminNote.trim() || (actionType === "APPROVE" ? "Payment verified" : "Rejected by admin"),
      };

      const res = await axiosInstance.put(
        `/api/deposits/${selectedDeposit.id}/action`,
        payload
      );

      const resData = res?.data;
      if (resData?.success || res?.status === 200) {
        setMsg(
          resData?.msg ||
          resData?.message ||
          `Deposit #${selectedDeposit.id} successfully ${actionType.toLowerCase()}d!`
        );
        setSelectedDeposit(null);
        fetchDeposits();
      } else {
        setErr(resData?.msg || resData?.message || "Failed to update deposit action.");
      }
    } catch (e) {
      console.error("PUT /api/deposits/:id/action error:", e);
      setErr(
        e?.response?.data?.msg ||
        e?.response?.data?.message ||
        "Failed to update deposit status."
      );
    } finally {
      setSubmittingAction(false);
    }
  };

  // Image Helper
  const getImageUrl = (path) => {
    if (!path) return null;
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    const base = axiosInstance?.defaults?.baseURL || window.location.origin;
    const origin = base.startsWith("http") ? new URL(base).origin : window.location.origin;
    return path.startsWith("/") ? `${origin}${path}` : `${origin}/${path}`;
  };

  // Calculate Summary Counts
  const totalCount = deposits.length;
  const pendingCount = deposits.filter((d) => String(d.status || "").toUpperCase() === "PENDING").length;
  const approvedCount = deposits.filter((d) => String(d.status || "").toUpperCase() === "APPROVED").length;
  const rejectedCount = deposits.filter((d) => String(d.status || "").toUpperCase() === "REJECTED").length;
  const approvedSum = deposits
    .filter((d) => String(d.status || "").toUpperCase() === "APPROVED")
    .reduce((acc, d) => acc + Number(d.amount || 0), 0);

  return (
    <div style={s.page}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .table-responsive {
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          border-radius: 12px;
          border: 1px solid #e2e8f0;
        }
        .table-responsive table {
          min-width: 800px;
          width: 100%;
        }
        @media (max-width: 768px) {
          .summary-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }
        .proof-img-thumb {
          width: 48px;
          height: 48px;
          object-fit: cover;
          border-radius: 8px;
          border: 1px solid #cbd5e1;
          cursor: pointer;
          transition: transform 0.2s;
        }
        .proof-img-thumb:hover {
          transform: scale(1.1);
        }
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.6);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 10000;
          padding: 16px;
        }
      `}</style>

      {/* Header */}
      <div style={s.header}>
        <div>
          <div style={s.h1}>User Deposit Approval Management</div>
          <div style={s.sub}>Review and approve or reject user deposit payment requests</div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button style={s.btn} onClick={() => navigate("/admin/dashboard")}>
            ← Dashboard
          </button>
          <button style={s.btn} onClick={() => navigate("/admin/topup")}>
            Admin Top Up
          </button>
          <button style={s.btn} onClick={() => navigate("/admin/investments")}>
            All Investments
          </button>
          <button style={s.btnPrimary} onClick={fetchDeposits} disabled={loading}>
            {loading ? <LogoSpinner size="sm" inline={true} label="Loading..." /> : "↺ Refresh"}
          </button>
        </div>
      </div>

      {/* Global Notifications */}
      {err && <div style={{ ...s.alert, ...s.alertErr }}>{err}</div>}
      {msg && <div style={{ ...s.alert, ...s.alertOk }}>{msg}</div>}

      {/* Summary Cards */}
      <div style={s.summaryGrid} className="summary-grid">
        <div style={{ ...s.sumCard, borderColor: "#cbd5e1", background: "#fff" }}>
          <div style={s.sumLabel}>Total Requests</div>
          <div style={{ ...s.sumVal, color: "#0f172a" }}>{totalCount}</div>
          <div style={s.sumSub}>Loaded deposit records</div>
        </div>

        <div style={{ ...s.sumCard, borderColor: "#fde047", background: "#fefce8" }}>
          <div style={s.sumLabel}>Pending Approval</div>
          <div style={{ ...s.sumVal, color: "#854d0e" }}>{pendingCount}</div>
          <div style={s.sumSub}>Requires admin review</div>
        </div>

        <div style={{ ...s.sumCard, borderColor: "#b9f6c7", background: "#f0fdf4" }}>
          <div style={s.sumLabel}>Approved Deposits</div>
          <div style={{ ...s.sumVal, color: "#166534" }}>{money(approvedSum)}</div>
          <div style={s.sumSub}>{approvedCount} deposit(s) approved</div>
        </div>

        <div style={{ ...s.sumCard, borderColor: "#fecdd3", background: "#fff1f2" }}>
          <div style={s.sumLabel}>Rejected Requests</div>
          <div style={{ ...s.sumVal, color: "#9f1239" }}>{rejectedCount}</div>
          <div style={s.sumSub}>Invalid or cancelled requests</div>
        </div>
      </div>

      {/* Filter & Search Form */}
      <form onSubmit={handleSearchSubmit} style={s.filterCard}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          {/* Search Query */}
          <div style={{ flex: 2, minWidth: 200 }}>
            <input
              style={s.input}
              placeholder="Search by User Name, Phone, User ID, Txn ID / UTR..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Status Dropdown */}
          <div style={{ width: 140 }}>
            <select
              style={s.select}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="APPROVED">APPROVED</option>
              <option value="REJECTED">REJECTED</option>
            </select>
          </div>

          {/* Paymode Dropdown */}
          <div style={{ width: 130 }}>
            <select
              style={s.select}
              value={paymodeFilter}
              onChange={(e) => setPaymodeFilter(e.target.value)}
            >
              <option value="">All Paymodes</option>
              <option value="UPI">UPI</option>
              <option value="BANK">BANK</option>
              <option value="CASH">CASH</option>
            </select>
          </div>

          {/* Date Pickers */}
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <input
              type="date"
              style={{ ...s.input, width: 135 }}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              title="Start Date"
            />
            <span style={{ fontSize: 12, color: "#666" }}>to</span>
            <input
              type="date"
              style={{ ...s.input, width: 135 }}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              title="End Date"
            />
          </div>

          {/* Search & Reset Buttons */}
          <button type="submit" style={s.btnPrimary}>
            Search
          </button>
          <button type="button" style={s.smallBtn} onClick={handleResetFilters}>
            Reset
          </button>
        </div>
      </form>

      {/* Main Table */}
      <div style={s.card}>
        {loading ? (
          <div style={s.loadingBox}>
            <LogoSpinner label="Loading deposit requests..." /></div>
        ) : deposits.length === 0 ? (
          <div style={s.emptyBox}>
            
            <div style={{ fontSize: 16, fontWeight: 900 }}>No Deposit Requests Found</div>
            <div style={{ fontSize: 13, color: "#666", marginTop: 4 }}>
              No deposit submissions matched your selected filters or search terms.
            </div>
          </div>
        ) : (
          <div className="table-responsive">
            <table style={s.table}>
              <thead>
                <tr>
                  <th style={s.th}>ID & Date</th>
                  <th style={s.th}>User Information</th>
                  <th style={s.th}>Amount</th>
                  <th style={s.th}>Paymode & Details</th>
                  <th style={s.th}>Proof</th>
                  <th style={s.th}>Status</th>
                  <th style={s.th}>Admin Note</th>
                  <th style={s.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {deposits.map((d) => {
                  const user = d.User || d.user || {};
                  const status = String(d.status || "PENDING").toUpperCase();
                  const proofUrl = getImageUrl(d.proofPic || d.proofImage || d.proof);

                  return (
                    <tr key={d.id} style={s.tr}>
                      {/* ID & Date */}
                      <td style={s.td}>
                        <div style={s.idBadge}>#{d.id}</div>
                        <div style={s.dateText}>{fmtDate(d.createdAt || d.created_at)}</div>
                      </td>

                      {/* User Info */}
                      <td style={s.td}>
                        <div style={{ fontWeight: 950, fontSize: 14, color: "#0f172a" }}>
                          {user.name || d.userName || "N/A"}
                        </div>
                        <div style={s.userIdTag}>
                          ID: <b>{user.userID || d.userID || user.id || "N/A"}</b>
                        </div>
                        <div style={s.userMeta}>
                          {safe(user.phone || d.phone)} • {safe(user.email || d.email)}
                        </div>
                      </td>

                      {/* Amount */}
                      <td style={s.td}>
                        <div style={{ fontWeight: 950, fontSize: 16, color: "#166534" }}>
                          {money(d.amount)}
                        </div>
                      </td>

                      {/* Paymode & Details */}
                      <td style={s.td}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span
                            style={{
                              ...s.paymodePill,
                              background:
                                d.paymode === "UPI"
                                  ? "#e0f2fe"
                                  : d.paymode === "BANK"
                                    ? "#f3e8ff"
                                    : "#fef3c7",
                              color:
                                d.paymode === "UPI"
                                  ? "#0369a1"
                                  : d.paymode === "BANK"
                                    ? "#6b21a8"
                                    : "#92400e",
                            }}
                          >
                            {d.paymode || "N/A"}
                          </span>
                        </div>

                        {d.transactionId && (
                          <div style={{ fontSize: 12, marginTop: 4, color: "#334155" }}>
                            Txn ID / UTR: <b style={{ color: "#0f172a" }}>{d.transactionId}</b>
                          </div>
                        )}

                        {d.upiId && (
                          <div style={{ fontSize: 11, color: "#475569" }}>UPI ID: {d.upiId}</div>
                        )}

                        {d.bankName && (
                          <div style={{ fontSize: 11, color: "#475569" }}>
                            Bank: {d.bankName} {d.accountNumber && `| A/C: ${d.accountNumber}`} {d.ifscCode && `| IFSC: ${d.ifscCode}`}
                          </div>
                        )}
                      </td>

                      {/* Proof Image */}
                      <td style={s.td}>
                        {proofUrl ? (
                          <img
                            src={proofUrl}
                            alt="Payment Proof"
                            className="proof-img-thumb"
                            onClick={() => setPreviewImage(proofUrl)}
                            title="Click to view full size proof"
                          />
                        ) : (
                          <span style={{ fontSize: 12, color: "#94a3b8" }}>No Proof</span>
                        )}
                      </td>

                      {/* Status */}
                      <td style={s.td}>
                        <span
                          style={{
                            ...s.statusPill,
                            background:
                              status === "APPROVED"
                                ? "#dcfce7"
                                : status === "REJECTED"
                                  ? "#fee2e2"
                                  : "#fef9c3",
                            color:
                              status === "APPROVED"
                                ? "#166534"
                                : status === "REJECTED"
                                  ? "#991b1b"
                                  : "#854d0e",
                            borderColor:
                              status === "APPROVED"
                                ? "#b9f6c7"
                                : status === "REJECTED"
                                  ? "#fca5a5"
                                  : "#fde047",
                          }}
                        >
                          ● {status}
                        </span>
                      </td>

                      {/* Admin Note */}
                      <td style={s.td}>
                        <div style={{ fontSize: 12, color: d.adminNote ? "#334155" : "#94a3b8", maxWidth: 180, wordBreak: "break-word" }}>
                          {d.adminNote || "-"}
                        </div>
                      </td>

                      {/* Actions */}
                      <td style={s.td}>
                        <div style={{ display: "flex", gap: 6 }}>
                          {status === "PENDING" ? (
                            <>
                              <button
                                style={s.approveBtn}
                                onClick={() => openActionModal(d, "APPROVE")}
                              >
                                Approve
                              </button>
                              <button
                                style={s.rejectBtn}
                                onClick={() => openActionModal(d, "REJECT")}
                              >
                                Reject
                              </button>
                            </>
                          ) : (
                            <button
                              style={s.smallBtn}
                              onClick={() => openActionModal(d, status === "APPROVED" ? "REJECT" : "APPROVE")}
                              title="Update status or note"
                            >
                              Change Action
                            </button>
                          )}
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

      {/* Action Confirmation Modal */}
      {selectedDeposit && (
        <div className="modal-overlay">
          <div style={s.modalCard}>
            <div style={s.modalHeader}>
              <div style={{ fontSize: 18, fontWeight: 950, color: actionType === "APPROVE" ? "#166534" : "#991b1b" }}>
                {actionType === "APPROVE" ? "Approve Deposit Request" : "Reject Deposit Request"}
              </div>
              <button style={s.closeBtn} onClick={() => setSelectedDeposit(null)}>
                ✕
              </button>
            </div>

            <div style={s.modalBody}>
              <div style={s.modalInfoBox}>
                <div>Deposit ID: <b>#{selectedDeposit.id}</b></div>
                <div>User: <b>{selectedDeposit.User?.name || selectedDeposit.userName}</b> ({selectedDeposit.User?.userID || selectedDeposit.userID})</div>
                <div>Amount: <b style={{ color: "#166534", fontSize: 16 }}>{money(selectedDeposit.amount)}</b></div>
                <div>Paymode: <b>{selectedDeposit.paymode}</b></div>
                {selectedDeposit.transactionId && <div>Txn ID / UTR: <b>{selectedDeposit.transactionId}</b></div>}
              </div>

              <div style={{ marginTop: 14 }}>
                <label style={s.label}>Action Type</label>
                <select
                  style={s.select}
                  value={actionType}
                  onChange={(e) => setActionType(e.target.value)}
                >
                  <option value="APPROVE">APPROVE</option>
                  <option value="REJECT">REJECT</option>
                </select>
              </div>

              <div style={{ marginTop: 14 }}>
                <label style={s.label}>Admin Note / Remark (Optional)</label>
                <input
                  style={s.input}
                  placeholder={
                    actionType === "APPROVE"
                      ? "e.g. Payment verified & credited"
                      : "e.g. Invalid UTR reference number"
                  }
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                />
              </div>

              <div style={s.modalFooter}>
                <button style={s.btn} onClick={() => setSelectedDeposit(null)}>
                  Cancel
                </button>
                <button
                  style={{
                    ...s.btnPrimary,
                    background: actionType === "APPROVE" ? "#166534" : "#991b1b",
                    borderColor: actionType === "APPROVE" ? "#166534" : "#991b1b",
                    opacity: submittingAction ? 0.7 : 1,
                  }}
                  disabled={submittingAction}
                  onClick={handleActionSubmit}
                >
                  {submittingAction
                    ? "Processing..."
                    : actionType === "APPROVE"
                      ? "Confirm & Approve"
                      : "Confirm & Reject"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Proof Image Fullsize Zoom Modal */}
      {previewImage && (
        <div className="modal-overlay" onClick={() => setPreviewImage(null)}>
          <div style={{ position: "relative", maxWidth: "90vw", maxHeight: "90vh" }}>
            <button
              style={{
                position: "absolute",
                top: -12,
                right: -12,
                background: "#000",
                color: "#fff",
                border: "none",
                borderRadius: "50%",
                width: 32,
                height: 32,
                cursor: "pointer",
                fontWeight: 900,
              }}
              onClick={() => setPreviewImage(null)}
            >
              ✕
            </button>
            <img
              src={previewImage}
              alt="Payment Proof Full"
              style={{
                maxWidth: "100%",
                maxHeight: "85vh",
                borderRadius: 12,
                objectFit: "contain",
                boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
              }}
            />
          </div>
        </div>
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
    padding: "6px 12px",
    borderRadius: 8,
    border: "1px solid #ccc",
    background: "#fff",
    cursor: "pointer",
    fontSize: 12,
    fontWeight: 800,
  },

  summaryGrid: {
    display: "grid",
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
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
  sumVal: { fontSize: 22, fontWeight: 950, marginTop: 4 },
  sumSub: { fontSize: 11, color: "#777", marginTop: 4, fontWeight: 600 },

  filterCard: {
    background: "#fff",
    borderRadius: 12,
    padding: 14,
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
  alertOk: { background: "#ecfff1", borderColor: "#b9f6c7", color: "#0f7a2f" },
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
  td: { padding: "12px 14px", fontSize: 13, color: "#111", verticalAlign: "middle" },

  idBadge: {
    fontWeight: 900,
    background: "#f1f5f9",
    color: "#334155",
    padding: "3px 8px",
    borderRadius: 6,
    fontSize: 12,
    display: "inline-block",
  },
  dateText: { fontSize: 11, color: "#64748b", marginTop: 4 },
  userIdTag: { fontSize: 12, color: "#475569", marginTop: 2 },
  userMeta: { fontSize: 11, color: "#94a3b8", marginTop: 2 },

  paymodePill: {
    fontSize: 11,
    fontWeight: 900,
    padding: "2px 8px",
    borderRadius: 6,
    display: "inline-block",
  },

  statusPill: {
    fontSize: 11,
    fontWeight: 900,
    padding: "3px 9px",
    borderRadius: 999,
    border: "1px solid",
    display: "inline-block",
  },

  approveBtn: {
    padding: "6px 12px",
    borderRadius: 8,
    border: "1px solid #166534",
    background: "#f0fdf4",
    color: "#166534",
    cursor: "pointer",
    fontSize: 12,
    fontWeight: 900,
    whiteSpace: "nowrap",
  },
  rejectBtn: {
    padding: "6px 12px",
    borderRadius: 8,
    border: "1px solid #991b1b",
    background: "#fff1f2",
    color: "#991b1b",
    cursor: "pointer",
    fontSize: 12,
    fontWeight: 900,
    whiteSpace: "nowrap",
  },

  label: { fontSize: 13, color: "#475569", fontWeight: 800, marginBottom: 6, display: "block" },

  modalCard: {
    background: "#fff",
    borderRadius: 16,
    width: "100%",
    maxWidth: 480,
    boxShadow: "0 20px 50px rgba(0,0,0,0.3)",
    overflow: "hidden",
  },
  modalHeader: {
    padding: "16px 20px",
    borderBottom: "1px solid #e2e8f0",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    background: "#f8fafc",
  },
  closeBtn: {
    background: "none",
    border: "none",
    fontSize: 18,
    cursor: "pointer",
    color: "#64748b",
  },
  modalBody: { padding: 20 },
  modalInfoBox: {
    background: "#f1f5f9",
    padding: 12,
    borderRadius: 10,
    fontSize: 13,
    display: "grid",
    gap: 6,
    color: "#1e293b",
  },
  modalFooter: {
    marginTop: 20,
    display: "flex",
    justifyContent: "flex-end",
    gap: 10,
  },
});
