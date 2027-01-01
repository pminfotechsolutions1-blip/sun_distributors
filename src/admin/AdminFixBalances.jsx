import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import axiosInstance from "../utils/axiosInstance";
import LogoSpinner from "../components/LogoSpinner";
import { withAdminTheme } from "./adminTheme";

const money = (v) =>
  `₹${Number(v || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const safe = (v, fb = "-") => (v === null || v === undefined || v === "" ? fb : v);

export default function AdminFixBalances() {
  const navigate = useNavigate();

  // ---------------- AUTH ----------------
  useEffect(() => {
    const token = localStorage.getItem("token");
    const u = JSON.parse(localStorage.getItem("user") || "null");
    const role = String(u?.role || "").toUpperCase();
    if (!token || !(role.includes("ADMIN") || role.includes("STAFF"))) {
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  // ---------------- STATE ----------------
  const [mode, setMode] = useState("ALL"); // "ALL" or "SINGLE"
  const [targetUserID, setTargetUserID] = useState("");
  const [reason, setReason] = useState("");
  const [dryRun, setDryRun] = useState(false);

  // User search for single mode
  const [userQ, setUserQ] = useState("");
  const [usersLoading, setUsersLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const userTimer = useRef(null);

  // Execution state
  const [loading, setLoading] = useState(false);
  const [confirmModal, setConfirmModal] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [lastError, setLastError] = useState("");
  const [executionLogs, setExecutionLogs] = useState([]);
  const [showRawJson, setShowRawJson] = useState(false);
  const [copied, setCopied] = useState(false);

  // User search debounce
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
    setTargetUserID(String(uId));
    setUsers([]);
    setUserQ("");
  };

  // Trigger Fix Balances API
  const handleExecuteFix = async () => {
    setConfirmModal(false);
    setLoading(true);
    setLastError("");
    setLastResult(null);

    const startTime = new Date();

    try {
      const payload = {
        mode,
        dryRun,
      };

      if (mode === "SINGLE") {
        const cleanId = targetUserID.trim();
        if (!cleanId) {
          setLastError("Please enter a valid User ID to fix balances for.");
          setLoading(false);
          return;
        }
        payload.userID = cleanId;
        payload.userId = cleanId;
      }

      if (reason.trim()) {
        payload.reason = reason.trim();
        payload.remark = reason.trim();
      }

      // API Endpoint: /api/investment/admin/fix-balances
      // Base URL automatically connects to https://api.mysun.in/ / https://investment.mysun.in/
      const res = await axiosInstance.post(
        "/api/investment/admin/fix-balances",
        payload
      );

      const endTime = new Date();
      const durationMs = endTime - startTime;

      const resData = res?.data || {};
      setLastResult({
        status: res.status,
        timestamp: endTime.toISOString(),
        durationMs,
        data: resData,
      });

      const successMsg =
        resData?.msg ||
        resData?.message ||
        `Balances successfully synchronized and fixed!`;

      toast.success(successMsg);

      // Add to session execution logs
      setExecutionLogs((prev) => [
        {
          id: Date.now(),
          timestamp: endTime.toLocaleTimeString(),
          mode: mode === "ALL" ? "All Users" : `User: ${targetUserID}`,
          status: "SUCCESS",
          message: successMsg,
          duration: `${(durationMs / 1000).toFixed(2)}s`,
          details: resData,
        },
        ...prev,
      ]);
    } catch (err) {
      console.error("Fix Balances API error:", err);
      const endTime = new Date();
      const durationMs = endTime - startTime;

      const errMsg =
        err?.response?.data?.msg ||
        err?.response?.data?.message ||
        err?.message ||
        "Failed to fix balances. Please check server logs.";

      setLastError(errMsg);
      toast.error(errMsg);

      // Add failed attempt to logs
      setExecutionLogs((prev) => [
        {
          id: Date.now(),
          timestamp: endTime.toLocaleTimeString(),
          mode: mode === "ALL" ? "All Users" : `User: ${targetUserID || "N/A"}`,
          status: "ERROR",
          message: errMsg,
          duration: `${(durationMs / 1000).toFixed(2)}s`,
          details: err?.response?.data || null,
        },
        ...prev,
      ]);
    } finally {
      setLoading(false);
    }
  };

  const copyJson = () => {
    if (!lastResult) return;
    navigator.clipboard.writeText(JSON.stringify(lastResult.data, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Helper to extract adjustments table from various possible response formats
  const getAdjustmentsList = () => {
    if (!lastResult?.data) return [];
    const d = lastResult.data;
    if (Array.isArray(d?.results)) return d.results;
    if (Array.isArray(d?.fixedUsers)) return d.fixedUsers;
    if (Array.isArray(d?.discrepancies)) return d.discrepancies;
    if (Array.isArray(d?.users)) return d.users;
    if (Array.isArray(d?.logs)) return d.logs;
    if (Array.isArray(d?.details)) return d.details;
    if (Array.isArray(d?.data)) return d.data;
    return [];
  };

  const adjustments = getAdjustmentsList();

  return (
    <div style={s.page}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .fix-balances-grid {
          display: grid;
          grid-template-columns: 1.15fr 0.85fr;
          gap: 20px;
        }
        @media (max-width: 992px) {
          .fix-balances-grid {
            grid-template-columns: 1fr;
          }
        }
        .table-responsive {
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          border-radius: 10px;
          border: 1px solid #e2e8f0;
        }
        .table-responsive table {
          min-width: 600px;
          width: 100%;
          border-collapse: collapse;
        }
        .table-responsive th, .table-responsive td {
          padding: 10px 14px;
          text-align: left;
          font-size: 13px;
          border-bottom: 1px solid #f1f5f9;
        }
        .table-responsive th {
          background-color: #f8fafc;
          font-weight: 800;
          color: #475569;
        }
        .table-responsive tr:hover {
          background-color: #f8fafc;
        }
        .btn-tab {
          transition: all 0.2s ease;
        }
        .btn-tab:hover {
          filter: brightness(0.96);
        }
      `}</style>

      {/* Header */}
      <div style={s.header}>
        <div>
          <div style={s.h1}>
            Fix & Synchronize User Balances
          </div>
          <div style={s.sub}>
            Recalculate investment wallet balances, resolve ROI & referral discrepancies via{" "}
            <code style={s.codeTag}>/api/investment/admin/fix-balances</code>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button style={s.btn} onClick={() => navigate("/admin/dashboard")}>
            ← Dashboard
          </button>
          <button style={s.btn} onClick={() => navigate("/admin/investments")}>
            All Investments
          </button>
          <button style={s.btn} onClick={() => navigate("/admin/users")}>
            Users List
          </button>
          <button style={s.btn} onClick={() => navigate("/admin/topup")}>
            Top Up
          </button>
        </div>
      </div>

      {/* API Endpoint Information Box */}
      <div style={s.endpointBox}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span style={s.methodBadge}>POST</span>
          <code style={s.endpointText}>
            https://investment.mysun.in/api/investment/admin/fix-balances
          </code>
          <span style={s.statusBadge}>Admin Protected (JWT Auth)</span>
        </div>
        <div style={{ fontSize: 12, color: "#64748b", marginTop: 6 }}>
          Automates ledger audits: recalculates active investments, ROI accruals, direct & level referral commissions, and approved withdrawal deductions.
        </div>
      </div>

      {/* Alerts */}
      {lastError && (
        <div style={{ ...s.alert, ...s.alertErr }}>
          <div style={{ fontWeight: 800, fontSize: 14 }}>Balance Fix Failed</div>
          <div style={{ marginTop: 4 }}>{lastError}</div>
        </div>
      )}

      {lastResult && (
        <div style={{ ...s.alert, ...s.alertOk }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <div>
              <div style={{ fontWeight: 900, fontSize: 15 }}>
                Balances Synchronized Successfully!
              </div>
              <div style={{ marginTop: 4, fontSize: 13 }}>
                {lastResult.data?.msg ||
                  lastResult.data?.message ||
                  "The fix balances procedure executed completely."}
              </div>
            </div>
            <div style={{ fontSize: 12, opacity: 0.85, fontWeight: 700 }}>
              Execution time: {(lastResult.durationMs / 1000).toFixed(2)}s
            </div>
          </div>
        </div>
      )}

      {/* Main Grid */}
      <div className="fix-balances-grid">
        {/* Left Column: Configuration & Run Form */}
        <div style={s.card}>
          <div style={s.cardTitle}>Run Balance Recalculation</div>

          {/* Mode Selector */}
          <div style={{ marginBottom: 20 }}>
            <label style={s.label}>Select Fix Scope</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 8 }}>
              <button
                type="button"
                className="btn-tab"
                onClick={() => {
                  setMode("ALL");
                  setSelectedUser(null);
                  setTargetUserID("");
                }}
                style={{
                  ...s.scopeBtn,
                  ...(mode === "ALL" ? s.scopeBtnActive : s.scopeBtnInactive),
                }}
              >
                
                <div style={{ fontWeight: 900, fontSize: 14 }}>All Users</div>
                <div style={{ fontSize: 11, opacity: 0.75, marginTop: 2 }}>
                  System-wide balance scan & fix
                </div>
              </button>

              <button
                type="button"
                className="btn-tab"
                onClick={() => setMode("SINGLE")}
                style={{
                  ...s.scopeBtn,
                  ...(mode === "SINGLE" ? s.scopeBtnActive : s.scopeBtnInactive),
                }}
              >
                
                <div style={{ fontWeight: 900, fontSize: 14 }}>Single User</div>
                <div style={{ fontSize: 11, opacity: 0.75, marginTop: 2 }}>
                  Targeted single account fix
                </div>
              </button>
            </div>
          </div>

          {/* Single User Selector (if mode === 'SINGLE') */}
          {mode === "SINGLE" && (
            <div style={{ marginBottom: 20, background: "#f8fafc", padding: 14, borderRadius: 10, border: "1px solid #e2e8f0" }}>
              <label style={s.label}>
                Search Investor Account <span style={{ color: "red" }}>*</span>
              </label>
              <input
                style={s.input}
                placeholder="Search by name, phone, email or User ID..."
                value={userQ}
                onChange={(e) => setUserQ(e.target.value)}
              />
              {usersLoading && (
                <div style={{ marginTop: 8 }}>
                  <LogoSpinner size="sm" label="Searching users..." />
                </div>
              )}
              {users.length > 0 && (
                <div style={s.userDropdown}>
                  {users.slice(0, 5).map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      style={s.userDropdownItem}
                      onClick={() => selectUser(u)}
                    >
                      <div style={{ fontWeight: 800, color: "#0f172a" }}>
                        {u.name} <span style={{ color: "#004b93" }}>({u.userID || u.id})</span>
                      </div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>
                        {safe(u.phone)} • {safe(u.email)}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {selectedUser && (
                <div style={s.selectedUserBox}>
                  <div>
                    <div style={{ fontWeight: 800, color: "#1e293b" }}>
                      Selected: {selectedUser.name}
                    </div>
                    <div style={{ fontSize: 12, color: "#475569" }}>
                      ID: <b>{selectedUser.userID || selectedUser.id}</b> | Phone: {safe(selectedUser.phone)}
                    </div>
                  </div>
                  <button
                    type="button"
                    style={s.clearBtn}
                    onClick={() => {
                      setSelectedUser(null);
                      setTargetUserID("");
                    }}
                  >
                    Clear
                  </button>
                </div>
              )}

              <div style={{ marginTop: 12 }}>
                <label style={s.label}>
                  Target User ID <span style={{ color: "red" }}>*</span>
                </label>
                <input
                  style={s.input}
                  placeholder="e.g. SI980196"
                  value={targetUserID}
                  onChange={(e) => setTargetUserID(e.target.value)}
                />
                <div style={s.helpText}>
                  Enter the exact User ID (e.g. SI980196) whose balances need recalculation.
                </div>
              </div>
            </div>
          )}

          {/* Optional Remark / Reason */}
          <div style={{ marginBottom: 20 }}>
            <label style={s.label}>Remark / Reason (Optional)</label>
            <input
              style={s.input}
              placeholder="e.g. Routine ledger audit, user reported discrepancy"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <div style={s.helpText}>Recorded in admin activity logs for audit tracking.</div>
          </div>

          {/* Safety Notice Box */}
          <div style={s.warningBox}>
            <div style={{ fontWeight: 800, color: "#b45309", marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
              Administrator Notice
            </div>
            <div style={{ fontSize: 12, color: "#78350f", lineHeight: 1.5 }}>
              Running this balance fix will verify wallet totals against registered deposits, ROI schedule, referral commissions, and processed withdrawals. If differences are detected, user balances will be recalculated and updated in the database.
            </div>
          </div>

          {/* Action Button */}
          <div style={{ marginTop: 24 }}>
            <button
              type="button"
              disabled={loading}
              onClick={() => setConfirmModal(true)}
              style={{
                ...s.submitBtn,
                opacity: loading ? 0.7 : 1,
                cursor: loading ? "not-allowed" : "pointer",
              }}
            >
              {loading ? (
                <LogoSpinner size="sm" inline={true} label="Processing Balance Fix..." />
              ) : (
                `Start Fix Balances (${mode === "ALL" ? "All Users" : targetUserID || "Single User"})`
              )}
            </button>
          </div>
        </div>

        {/* Right Column: Execution Results & Summary */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Quick Stats or Status Card */}
          <div style={s.card}>
            <div style={s.cardTitle}>Latest Run Status</div>
            {!lastResult && !loading && (
              <div style={s.emptyState}>
                
                <div style={{ fontWeight: 800, color: "#475569" }}>No Balance Fix Run Yet</div>
                <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4, maxWidth: 300 }}>
                  Click the "Start Fix Balances" button on the left to initiate the recalculation API call.
                </div>
              </div>
            )}

            {loading && (
              <div style={{ padding: 40, textAlign: "center" }}>
                <LogoSpinner size="md" label="Recalculating and fixing user balances on server..." />
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 10 }}>
                  Please do not close or refresh this tab while the ledger synchronization is underway.
                </div>
              </div>
            )}

            {lastResult && !loading && (
              <div>
                <div style={s.summaryStatsGrid}>
                  <div style={s.statBox}>
                    <div style={s.statLabel}>Response Status</div>
                    <div style={{ ...s.statValue, color: "#166534" }}>
                      {lastResult.status} OK
                    </div>
                  </div>
                  <div style={s.statBox}>
                    <div style={s.statLabel}>Execution Time</div>
                    <div style={{ ...s.statValue, color: "#004b93" }}>
                      {(lastResult.durationMs / 1000).toFixed(2)}s
                    </div>
                  </div>
                  {lastResult.data?.count !== undefined && (
                    <div style={s.statBox}>
                      <div style={s.statLabel}>Accounts Checked</div>
                      <div style={{ ...s.statValue, color: "#0f172a" }}>
                        {lastResult.data.count}
                      </div>
                    </div>
                  )}
                  {lastResult.data?.updatedCount !== undefined && (
                    <div style={s.statBox}>
                      <div style={s.statLabel}>Accounts Fixed</div>
                      <div style={{ ...s.statValue, color: "#b45309" }}>
                        {lastResult.data.updatedCount}
                      </div>
                    </div>
                  )}
                </div>

                {/* Message from server */}
                <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, marginTop: 14, fontSize: 13, color: "#334155" }}>
                  <b>Server Output:</b>{" "}
                  {lastResult.data?.msg || lastResult.data?.message || JSON.stringify(lastResult.data)}
                </div>

                {/* Raw JSON toggle */}
                <div style={{ marginTop: 14, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <button
                    type="button"
                    style={s.smallBtn}
                    onClick={() => setShowRawJson(!showRawJson)}
                  >
                    {showRawJson ? "Hide Raw Response" : "View Raw Response"}
                  </button>
                  <button type="button" style={s.smallBtn} onClick={copyJson}>
                    {copied ? "✓ Copied!" : "Copy JSON"}
                  </button>
                </div>

                {showRawJson && (
                  <pre style={s.rawJsonBox}>
                    {JSON.stringify(lastResult.data, null, 2)}
                  </pre>
                )}
              </div>
            )}
          </div>

          {/* Session Execution History */}
          <div style={s.card}>
            <div style={s.cardTitle}>Recent Runs (This Session)</div>
            {executionLogs.length === 0 ? (
              <div style={{ fontSize: 12, color: "#94a3b8", textAlign: "center", padding: "16px 0" }}>
                No execution history yet in this browser session.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {executionLogs.map((log) => (
                  <div key={log.id} style={s.historyRow}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{
                          ...s.badge,
                          background: log.status === "SUCCESS" ? "#dcfce7" : "#fee2e2",
                          color: log.status === "SUCCESS" ? "#166534" : "#991b1b",
                        }}
                      >
                        {log.status}
                      </span>
                      <span style={{ fontWeight: 800, fontSize: 13, color: "#1e293b" }}>
                        {log.mode}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                      {log.message}
                    </div>
                    <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2, display: "flex", justifyContent: "space-between" }}>
                      <span>Time: {log.timestamp}</span>
                      <span>Duration: {log.duration}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Adjustments Table (if server returned list of adjustments) */}
      {adjustments.length > 0 && (
        <div style={{ ...s.card, marginTop: 24 }}>
          <div style={s.cardTitle}>Account Adjustments Breakdown ({adjustments.length})</div>
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>User / ID</th>
                  <th>Previous Balance</th>
                  <th>Fixed Balance</th>
                  <th>Difference</th>
                  <th>Status / Details</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {adjustments.map((item, idx) => {
                  const uId = item.userID || item.userId || item.id || item.user?.userID || "-";
                  const uName = item.name || item.userName || item.user?.name || "-";
                  const prevBal = item.oldBalance ?? item.previousBalance ?? item.before;
                  const newBal = item.newBalance ?? item.fixedBalance ?? item.after;
                  const diff = item.difference ?? item.diff ?? (newBal !== undefined && prevBal !== undefined ? newBal - prevBal : null);

                  return (
                    <tr key={idx}>
                      <td style={{ color: "#94a3b8" }}>{idx + 1}</td>
                      <td>
                        <div style={{ fontWeight: 800, color: "#0f172a" }}>{uName}</div>
                        <div style={{ fontSize: 11, color: "#004b93", fontWeight: 700 }}>{uId}</div>
                      </td>
                      <td>{prevBal !== undefined ? money(prevBal) : "-"}</td>
                      <td style={{ fontWeight: 800, color: "#166534" }}>
                        {newBal !== undefined ? money(newBal) : "-"}
                      </td>
                      <td>
                        {diff !== null && diff !== undefined ? (
                          <span
                            style={{
                              fontWeight: 800,
                              color: diff > 0 ? "#166534" : diff < 0 ? "#b91c1c" : "#64748b",
                            }}
                          >
                            {diff > 0 ? `+${money(diff)}` : money(diff)}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td style={{ fontSize: 12, color: "#475569" }}>
                        {item.status || item.message || item.reason || "Fixed"}
                      </td>
                      <td>
                        {uId !== "-" && (
                          <button
                            type="button"
                            style={s.smallLinkBtn}
                            onClick={() => navigate(`/admin/user-investment/${uId}`)}
                          >
                            View Account →
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal && (
        <div style={s.modalOverlay}>
          <div style={s.modalContent}>
            
            <div style={s.modalTitle}>Confirm Balance Synchronization</div>
            <div style={s.modalBody}>
              Are you sure you want to run the Fix Balances procedure for:
              <div style={{ margin: "14px 0", padding: "10px 14px", background: "#f1f5f9", borderRadius: 8, fontWeight: 900, color: "#004b93" }}>
                {mode === "ALL" ? "ALL REGISTERED INVESTORS (Entire Database)" : `SPECIFIC USER: ${targetUserID || "Selected User"}`}
              </div>
              This will contact the backend endpoint at:
              <div style={{ fontSize: 12, fontFamily: "monospace", color: "#334155", background: "#e2e8f0", padding: 6, borderRadius: 4, marginTop: 4 }}>
                /api/investment/admin/fix-balances
              </div>
            </div>

            <div style={s.modalActions}>
              <button
                type="button"
                style={s.modalCancelBtn}
                onClick={() => setConfirmModal(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                style={s.modalConfirmBtn}
                onClick={handleExecuteFix}
              >
                Yes, Run Balance Fix
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------- STYLES ----------------
const s = withAdminTheme({
  page: {
    padding: "24px",
    minHeight: "100vh",
    backgroundColor: "#f4f6f8",
    color: "#0f172a",
    fontFamily: "Segoe UI, Inter, system-ui, -apple-system, Arial, sans-serif",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: 16,
    flexWrap: "wrap",
    marginBottom: 20,
  },
  h1: {
    fontSize: 24,
    fontWeight: 900,
    color: "#0f172a",
    display: "flex",
    alignItems: "center",
  },
  sub: {
    fontSize: 13,
    color: "#64748b",
    marginTop: 4,
  },
  codeTag: {
    background: "#e2e8f0",
    color: "#0f172a",
    padding: "2px 6px",
    borderRadius: 4,
    fontSize: 12,
    fontWeight: 700,
  },
  btn: {
    padding: "9px 15px",
    borderRadius: 8,
    border: "1px solid #cbd5e1",
    background: "#fff",
    cursor: "pointer",
    fontWeight: 800,
    fontSize: 13,
    color: "#334155",
    transition: "all 0.15s ease",
  },
  endpointBox: {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: 10,
    padding: "12px 16px",
    marginBottom: 20,
    boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
  },
  methodBadge: {
    background: "#004b93",
    color: "#fff",
    fontWeight: 900,
    fontSize: 11,
    padding: "3px 8px",
    borderRadius: 4,
    letterSpacing: "0.5px",
  },
  endpointText: {
    fontSize: 13,
    fontWeight: 700,
    color: "#0f172a",
    wordBreak: "break-all",
  },
  statusBadge: {
    background: "#fef3c7",
    color: "#92400e",
    fontWeight: 800,
    fontSize: 11,
    padding: "3px 8px",
    borderRadius: 4,
  },
  alert: {
    padding: 16,
    borderRadius: 10,
    marginBottom: 20,
    border: "1px solid",
  },
  alertErr: {
    background: "#fff1f2",
    borderColor: "#fecdd3",
    color: "#9f1239",
  },
  alertOk: {
    background: "#f0fdf4",
    borderColor: "#bbf7d0",
    color: "#166534",
  },
  card: {
    background: "#fff",
    borderRadius: 12,
    padding: 24,
    boxShadow: "0 2px 10px rgba(0,0,0,0.04)",
    border: "1px solid #e2e8f0",
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: 900,
    color: "#0f172a",
    marginBottom: 16,
    borderBottom: "1px solid #f1f5f9",
    paddingBottom: 10,
  },
  label: {
    display: "block",
    fontSize: 13,
    fontWeight: 800,
    color: "#334155",
    marginBottom: 6,
  },
  input: {
    width: "100%",
    padding: "10px 14px",
    borderRadius: 8,
    border: "1px solid #cbd5e1",
    fontSize: 14,
    fontWeight: 600,
    outline: "none",
    boxSizing: "border-box",
  },
  helpText: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 4,
  },
  scopeBtn: {
    padding: "16px 12px",
    borderRadius: 10,
    cursor: "pointer",
    textAlign: "center",
    transition: "all 0.2s ease",
  },
  scopeBtnActive: {
    background: "#eff6ff",
    border: "2px solid #004b93",
    color: "#004b93",
  },
  scopeBtnInactive: {
    background: "#ffffff",
    border: "1px solid #cbd5e1",
    color: "#64748b",
  },
  userDropdown: {
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    marginTop: 6,
    background: "#fff",
    maxHeight: 200,
    overflowY: "auto",
    boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
  },
  userDropdownItem: {
    width: "100%",
    textAlign: "left",
    padding: "10px 14px",
    border: "none",
    borderBottom: "1px solid #f1f5f9",
    background: "#fff",
    cursor: "pointer",
  },
  selectedUserBox: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    background: "#f0fdf4",
    border: "1px solid #bbf7d0",
    padding: "10px 14px",
    borderRadius: 8,
    marginTop: 10,
  },
  clearBtn: {
    background: "#ffffff",
    border: "1px solid #cbd5e1",
    padding: "4px 10px",
    borderRadius: 6,
    fontSize: 11,
    fontWeight: 800,
    color: "#475569",
    cursor: "pointer",
  },
  warningBox: {
    background: "#fffbeb",
    border: "1px solid #fef3c7",
    padding: 14,
    borderRadius: 10,
  },
  submitBtn: {
    width: "100%",
    padding: "14px 20px",
    borderRadius: 10,
    border: "none",
    background: "#004b93",
    color: "#ffffff",
    fontWeight: 900,
    fontSize: 15,
    cursor: "pointer",
    boxShadow: "0 4px 14px rgba(0,75,147,0.25)",
  },
  emptyState: {
    textAlign: "center",
    padding: "40px 20px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },
  summaryStatsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
    gap: 12,
  },
  statBox: {
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    borderRadius: 8,
    padding: "12px",
    textAlign: "center",
  },
  statLabel: {
    fontSize: 11,
    color: "#64748b",
    fontWeight: 700,
    textTransform: "uppercase",
  },
  statValue: {
    fontSize: 18,
    fontWeight: 950,
    marginTop: 4,
  },
  smallBtn: {
    padding: "6px 12px",
    borderRadius: 6,
    border: "1px solid #cbd5e1",
    background: "#ffffff",
    fontSize: 12,
    fontWeight: 700,
    color: "#334155",
    cursor: "pointer",
  },
  smallLinkBtn: {
    padding: "4px 8px",
    borderRadius: 4,
    border: "1px solid #004b93",
    background: "#eff6ff",
    fontSize: 11,
    fontWeight: 800,
    color: "#004b93",
    cursor: "pointer",
  },
  rawJsonBox: {
    marginTop: 12,
    background: "#0f172a",
    color: "#38bdf8",
    padding: 14,
    borderRadius: 8,
    fontSize: 12,
    fontFamily: "monospace",
    maxHeight: 250,
    overflowY: "auto",
  },
  historyRow: {
    border: "1px solid #e2e8f0",
    borderRadius: 8,
    padding: "10px 12px",
    background: "#ffffff",
  },
  badge: {
    padding: "2px 8px",
    borderRadius: 4,
    fontSize: 10,
    fontWeight: 900,
    textTransform: "uppercase",
  },
  modalOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    backdropFilter: "blur(3px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9999,
    padding: 20,
  },
  modalContent: {
    background: "#ffffff",
    borderRadius: 14,
    maxWidth: 480,
    width: "100%",
    padding: 24,
    textAlign: "center",
    boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 900,
    color: "#0f172a",
    marginBottom: 8,
  },
  modalBody: {
    fontSize: 13,
    color: "#475569",
    lineHeight: 1.5,
  },
  modalActions: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 12,
    marginTop: 20,
  },
  modalCancelBtn: {
    padding: "10px 16px",
    borderRadius: 8,
    border: "1px solid #cbd5e1",
    background: "#ffffff",
    fontWeight: 800,
    color: "#475569",
    cursor: "pointer",
  },
  modalConfirmBtn: {
    padding: "10px 16px",
    borderRadius: 8,
    border: "none",
    background: "#004b93",
    color: "#ffffff",
    fontWeight: 900,
    cursor: "pointer",
  },
});
