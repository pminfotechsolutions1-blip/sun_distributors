import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import LogoSpinner from "../components/LogoSpinner";
import { withAdminTheme } from "./adminTheme";

const money = (v) => `₹${Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function AdminUserTree() {
  const navigate = useNavigate();
  const { userID: urlUserID } = useParams();

  const [searchUserID, setSearchUserID] = useState("");
  const [activeUserID, setActiveUserID] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [treeData, setTreeData] = useState(null);
  const [collapsedNodes, setCollapsedNodes] = useState({});

  useEffect(() => {
    const token = localStorage.getItem("token");
    const u = JSON.parse(localStorage.getItem("user") || "null");
    const role = String(u?.role || "").toUpperCase();
    if (!token || !(role.includes("ADMIN") || role.includes("STAFF"))) {
      navigate("/login", { replace: true });
      return;
    }

    if (urlUserID && urlUserID !== "S312914") {
      setActiveUserID(urlUserID);
      setSearchUserID(urlUserID);
      fetchUserTree(urlUserID);
    } else {
      setActiveUserID("");
      setSearchUserID("");
      setTreeData(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlUserID, navigate]);

  const fetchUserTree = async (idToFetch) => {
    const target = (idToFetch || searchUserID || "").trim();
    if (!target) return;

    try {
      setLoading(true);
      setErr("");
      setActiveUserID(target);

      const res = await axiosInstance.get(`/api/investment/admin/user-tree/${target}`);
      const data = res?.data || {};

      if (data?.success || res?.status === 200) {
        setTreeData(data);
      } else {
        setErr(data?.msg || `Failed to fetch investment tree for user ${target}`);
      }
    } catch (e) {
      console.error(`GET /api/investment/admin/user-tree/${target} error:`, e);
      setErr(
        e?.response?.data?.msg ||
        e?.response?.data?.message ||
        `Failed to load tree for user ID ${target}`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchUserID.trim()) return;
    navigate(`/admin/user-tree/${searchUserID.trim()}`);
    fetchUserTree(searchUserID.trim());
  };

  const toggleCollapse = (uid) => {
    setCollapsedNodes((prev) => ({ ...prev, [uid]: !prev[uid] }));
  };

  const getTreeStats = (data) => {
    if (!data) return { totalMembers: 0, totalNetworkInvestment: 0, maxDepth: 0 };
    let totalMembers = 0;
    let totalNetworkInvestment = 0;
    let maxDepth = 0;

    const rootNode = data.tree || data.root || data.user || (Array.isArray(data) ? data[0] : data);
    if (!rootNode) return { totalMembers: 0, totalNetworkInvestment: 0, maxDepth: 0 };

    const traverse = (n, currentDepth = 1) => {
      if (!n) return;
      totalMembers += 1;
      const inv = n.investment?.activeInvestment || n.activeInvestment || n.totalInvested || n.amount || 0;
      totalNetworkInvestment += Number(inv || 0);
      if (currentDepth > maxDepth) maxDepth = currentDepth;

      const children = Array.isArray(n.children) ? n.children : Array.isArray(n.downline) ? n.downline : [];
      children.forEach((c) => traverse(c, currentDepth + 1));
    };

    traverse(rootNode);
    return { totalMembers, totalNetworkInvestment, maxDepth };
  };

  const fmtDate = (iso) => {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return String(iso);
      return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
    } catch {
      return String(iso);
    }
  };

  const renderInvestmentTreeContent = (data) => {
    if (!data) return <div style={s.emptyBox}>No tree data loaded.</div>;

    const summary = data?.summary || null;
    const rawTree = data?.tree || data?.root || data?.user || data;

    const isLevelWise =
      rawTree &&
      typeof rawTree === "object" &&
      !Array.isArray(rawTree) &&
      (rawTree.level1 || rawTree.level2 || rawTree.level3 || rawTree.level4);

    if (isLevelWise) {
      const levelKeys = Object.keys(rawTree).filter((k) => k.startsWith("level")).sort();

      let totalDownlines = summary?.totalDownlines ?? 0;
      let totalActiveInv = summary?.totalActiveInvestment ?? 0;
      let totalInvested = summary?.totalInvested ?? 0;

      if (!summary) {
        levelKeys.forEach((k) => {
          const list = Array.isArray(rawTree[k]) ? rawTree[k] : [];
          totalDownlines += list.length;
          list.forEach((item) => {
            const inv = item.Investment || item.investment || {};
            totalActiveInv += Number(inv.activeInvestment || item.activeInvestment || 0);
            totalInvested += Number(inv.totalInvested || item.totalInvested || 0);
          });
        });
      }

      const rootUser = data?.user || data?.rootUser || { userID: activeUserID, name: `User ${activeUserID}` };

      return (
        <div>
          {/* Target Root User Header Card */}
          {rootUser && (
            <div style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)", color: "#fff", padding: "16px 20px", borderRadius: 14, marginBottom: 20, display: "flex", alignItems: "center", gap: 14, boxShadow: "0 4px 12px rgba(15,23,42,0.12)" }}>
              <div style={{ width: 48, height: 48, borderRadius: "50%", background: "#2563eb", color: "#ffffff", display: "grid", placeItems: "center", fontWeight: 950, fontSize: 20, flexShrink: 0 }}>
                {(rootUser.name || "U")[0].toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span style={{ fontWeight: 950, fontSize: 17, color: "#ffffff" }}>{rootUser.name || `User ${rootUser.userID || activeUserID}`}</span>
                  <span style={{ background: "rgba(255,255,255,0.2)", color: "#e2e8f0", padding: "2px 10px", borderRadius: 6, fontSize: 12, fontWeight: 900 }}>
                    ID: {rootUser.userID || activeUserID}
                  </span>
                  <span style={{ background: "#dbeafe", color: "#1e40af", padding: "2px 10px", borderRadius: 6, fontSize: 11, fontWeight: 900 }}>
                    Target Root Account
                  </span>
                </div>
                <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4, display: "flex", gap: 14, flexWrap: "wrap" }}>
                  {rootUser.phone && <span>{rootUser.phone}</span>}
                  {rootUser.email && <span>{rootUser.email}</span>}
                </div>
              </div>
            </div>
          )}

          {/* Level Breakdown Summary Pills */}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 20, background: "#f8fafc", padding: 14, borderRadius: 12, border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: 13, fontWeight: 950, color: "#0f172a" }}>Level Breakdown:</span>
            {levelKeys.map((lvl) => {
              const count = summary?.levelCounts?.[lvl] ?? (Array.isArray(rawTree[lvl]) ? rawTree[lvl].length : 0);
              const lvlNum = lvl.replace("level", "");
              return (
                <span
                  key={lvl}
                  style={{
                    fontSize: 12,
                    fontWeight: 800,
                    padding: "4px 12px",
                    borderRadius: 999,
                    background: count > 0 ? "#e0f2fe" : "#ffffff",
                    color: count > 0 ? "#0369a1" : "#64748b",
                    border: `1px solid ${count > 0 ? "#bae6fd" : "#cbd5e1"}`,
                  }}
                >
                  Level {lvlNum}: <b>{count}</b> {count === 1 ? "member" : "members"}
                </span>
              );
            })}
          </div>

          {/* Level Sections */}
          <div style={{ display: "grid", gap: 20 }}>
            {levelKeys.map((lvlKey) => {
              const rawList = Array.isArray(rawTree[lvlKey]) ? rawTree[lvlKey] : [];
              const lvlNum = lvlKey.replace("level", "");
              const isCollapsed = !!collapsedNodes[lvlKey];

              const lvlActiveCapital = rawList.reduce((acc, m) => {
                const inv = m.Investment || m.investment || {};
                return acc + Number(inv.activeInvestment || m.activeInvestment || 0);
              }, 0);

              return (
                <div
                  key={lvlKey}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: 16,
                    overflow: "hidden",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
                  }}
                >
                  {/* Level Header */}
                  <div
                    style={{
                      background: lvlNum === "1" ? "#0f172a" : lvlNum === "2" ? "#1e293b" : "#334155",
                      color: "#ffffff",
                      padding: "14px 18px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 10,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      
                      <span style={{ fontWeight: 950, fontSize: 16 }}>Level {lvlNum} Downline Members</span>
                      <span style={{ background: "rgba(255,255,255,0.2)", padding: "2px 10px", borderRadius: 999, fontSize: 12, fontWeight: 900 }}>
                        {rawList.length} {rawList.length === 1 ? "Member" : "Members"}
                      </span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <span style={{ fontSize: 13, fontWeight: 800, color: "#86efac" }}>
                        Active Capital: {money(lvlActiveCapital)}
                      </span>
                      {rawList.length > 0 && (
                        <button
                          type="button"
                          onClick={() => toggleCollapse(lvlKey)}
                          style={{
                            background: "rgba(255,255,255,0.15)",
                            border: "1px solid rgba(255,255,255,0.3)",
                            color: "#fff",
                            padding: "4px 12px",
                            borderRadius: 8,
                            cursor: "pointer",
                            fontSize: 12,
                            fontWeight: 800,
                          }}
                        >
                          {isCollapsed ? "Expand Level" : "Hide Level"}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Level Member Cards */}
                  {!isCollapsed && (
                    <div style={{ padding: 16 }}>
                      {rawList.length === 0 ? (
                        <div style={{ padding: 24, textAlign: "center", color: "#94a3b8", fontWeight: 700, fontSize: 13 }}>
                          No downline team members in Level {lvlNum} yet.
                        </div>
                      ) : (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 14 }}>
                          {rawList.map((m) => {
                            const invObj = m.Investment || m.investment || {};
                            const activeInv = Number(invObj.activeInvestment || m.activeInvestment || 0);
                            const totalInv = Number(invObj.totalInvested || m.totalInvested || 0);
                            const status = invObj.status || m.status || "ACTIVE";
                            const targetUid = m.userID || m.id;

                            return (
                              <div
                                key={m.id || m.userID || Math.random()}
                                style={{
                                  background: "#f8fafc",
                                  border: "1px solid #cbd5e1",
                                  borderRadius: 14,
                                  padding: 16,
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: 10,
                                  boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
                                }}
                              >
                                {/* Header: Avatar, Name, ID, Status */}
                                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                  <div
                                    style={{
                                      width: 44,
                                      height: 44,
                                      borderRadius: "50%",
                                      background: "linear-gradient(135deg, #0f172a 0%, #2563eb 100%)",
                                      color: "#fff",
                                      display: "grid",
                                      placeItems: "center",
                                      fontWeight: 950,
                                      fontSize: 18,
                                      flexShrink: 0,
                                    }}
                                  >
                                    {(m.name || "U")[0].toUpperCase()}
                                  </div>

                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontWeight: 950, fontSize: 16, color: "#0f172a" }}>
                                      {m.name || `User ${targetUid}`}
                                    </div>
                                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2, flexWrap: "wrap" }}>
                                      <span style={s.userIdBadge}>ID: {targetUid}</span>
                                      <span
                                        style={{
                                          fontSize: 10,
                                          fontWeight: 900,
                                          padding: "2px 8px",
                                          borderRadius: 999,
                                          background: status === "ACTIVE" ? "#dcfce7" : "#fef3c7",
                                          color: status === "ACTIVE" ? "#166534" : "#92400e",
                                          border: `1px solid ${status === "ACTIVE" ? "#b9f6c7" : "#fcd34d"}`,
                                        }}
                                      >
                                        ● {status}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                {/* Contact & Joined Info */}
                                <div style={{ fontSize: 12, color: "#475569", display: "grid", gap: 4, background: "#fff", padding: 10, borderRadius: 10, border: "1px solid #e2e8f0" }}>
                                  {m.phone && <div>Phone: <b>{m.phone}</b></div>}
                                  {m.email && <div>Email: <b>{m.email}</b></div>}
                                  {m.createdAt && <div>Joined: <b>{fmtDate(m.createdAt)}</b></div>}
                                  {m.sponsorId && <div>Sponsor DB ID: <b>{m.sponsorId}</b></div>}
                                </div>

                                {/* Investment Capital Box */}
                                <div style={{ background: "#f0fdf4", border: "1px solid #b9f6c7", padding: 10, borderRadius: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                  <div>
                                    <div style={{ fontSize: 11, fontWeight: 800, color: "#15803d" }}>Active Investment</div>
                                    <div style={{ fontSize: 18, fontWeight: 950, color: "#166534" }}>{money(activeInv)}</div>
                                  </div>
                                  <div style={{ textAlign: "right" }}>
                                    <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>Total Invested</div>
                                    <div style={{ fontSize: 13, fontWeight: 900, color: "#0f172a" }}>{money(totalInv)}</div>
                                  </div>
                                </div>

                                {/* Actions */}
                                <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                                  <button
                                    type="button"
                                    style={{ ...s.inspectBtn, flex: 1, textAlign: "center" }}
                                    onClick={() => navigate(`/admin/user-investment/${targetUid}`)}
                                  >
                                    Inspect User
                                  </button>
                                  <button
                                    type="button"
                                    style={{ ...s.focusBtn, flex: 1, textAlign: "center" }}
                                    onClick={() => {
                                      setSearchUserID(targetUid);
                                      navigate(`/admin/user-tree/${targetUid}`);
                                      fetchUserTree(targetUid);
                                    }}
                                  >
                                    Focus Tree
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // Fallback for nested tree structures
    const rootNode = rawTree?.tree || rawTree?.root || rawTree?.user || (Array.isArray(rawTree) ? rawTree[0] : rawTree);
    if (!rootNode) return <div style={s.emptyBox}>No referral downline records found.</div>;
    return renderTreeNode(rootNode);
  };

  const renderTreeNode = (node, depth = 0) => {
    if (!node) return null;
    const name = node.name || node.userName || `User ${node.userID || node.id || ""}`;
    const uid = node.userID || node.userId || node.id || "";
    const children = Array.isArray(node.children) ? node.children : Array.isArray(node.downline) ? node.downline : [];
    const invAmount = node.investment?.activeInvestment || node.activeInvestment || node.totalInvested || node.amount || 0;
    const isRoot = depth === 0;
    const isCollapsed = !!collapsedNodes[uid];
    const hasChildren = children.length > 0;

    return (
      <div key={uid || Math.random()} style={{ marginLeft: depth > 0 ? 24 : 0, marginTop: 12 }}>
        <div
          style={{
            ...s.treeCard,
            borderLeft: isRoot ? "4px solid #2563eb" : "4px solid #94a3b8",
            background: isRoot ? "#eff6ff" : "#ffffff",
          }}
        >
          <div style={{ ...s.treeAvatar, background: isRoot ? "#1d4ed8" : "#0f172a" }}>
            {(name || "U")[0].toUpperCase()}
          </div>

          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ fontWeight: 950, fontSize: 15, color: "#0f172a" }}>{name}</span>
              <span style={s.userIdBadge}>ID: {uid}</span>
              <span style={s.levelBadge}>
                {isRoot ? "Root User" : `Level ${depth}`}
              </span>
              {hasChildren && (
                <span style={s.childrenCountBadge}>
                  {children.length} Direct {children.length === 1 ? "Downline" : "Downlines"}
                </span>
              )}
            </div>

            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 6, fontSize: 12, color: "#475569" }}>
              <span>Active Capital: <b style={{ color: "#166534" }}>{money(invAmount)}</b></span>
              {node.phone && <span>{node.phone}</span>}
              {node.email && <span>{node.email}</span>}
            </div>
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            {hasChildren && (
              <button
                type="button"
                style={s.toggleBtn}
                onClick={() => toggleCollapse(uid)}
                title={isCollapsed ? "Expand downline tree" : "Collapse downline tree"}
              >
                {isCollapsed ? "Expand (" + children.length + ")" : "Collapse"}
              </button>
            )}
            <button
              type="button"
              style={s.inspectBtn}
              onClick={() => navigate(`/admin/user-investment/${uid}`)}
              title="View complete investment details for this user"
            >
              Inspect User
            </button>
            {!isRoot && (
              <button
                type="button"
                style={s.focusBtn}
                onClick={() => {
                  setSearchUserID(uid);
                  navigate(`/admin/user-tree/${uid}`);
                  fetchUserTree(uid);
                }}
                title="Focus network tree on this user"
              >
                Focus Tree
              </button>
            )}
          </div>
        </div>

        {!isCollapsed && hasChildren && (
          <div style={{ borderLeft: "2px dashed #cbd5e1", marginLeft: 18, paddingLeft: 6 }}>
            {children.map((child) => renderTreeNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  const stats = getTreeStats(treeData);

  return (
    <div style={s.page}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      {/* Header */}
      <div style={s.header}>
        <div>
          <div style={s.h1}>Admin User Investment Tree</div>
          <div style={s.sub}>
            Inspect referral tree details for any user
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button style={s.btn} onClick={() => navigate("/admin/investments")}>
            ← All Investments
          </button>
          <button style={s.btn} onClick={() => navigate("/admin/dashboard")}>
            ← Dashboard
          </button>
          <button style={s.btnPrimary} onClick={() => fetchUserTree(activeUserID)} disabled={loading}>
            ↺ {loading ? <LogoSpinner size="sm" inline={true} label="Loading..." /> : "Refresh Tree"}
          </button>
        </div>
      </div>

      {/* Search Bar & Quick Switch */}
      <div style={s.filterCard}>
        <form onSubmit={handleSearchSubmit} style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ fontSize: 13, fontWeight: 900 }}>User ID:</span>
          <input
            style={s.input}
            value={searchUserID}
            onChange={(e) => setSearchUserID(e.target.value)}
            placeholder="Enter User ID (e.g. S312914 or SI...)"
            required
          />
          <button type="submit" style={s.btnPrimary} disabled={loading}>
            View Tree Details
          </button>
        </form>
      </div>

      {err && <div style={{ ...s.alert, ...s.alertErr }}>{err}</div>}

      {/* Stats Bar */}
      {treeData && !loading && (
        <div style={s.statsGrid}>
          <div style={s.statBox}>
            <div style={s.statLabel}>Target User ID</div>
            <div style={{ ...s.statVal, color: "#2563eb" }}>{activeUserID}</div>
            <div style={s.statSub}>Root node user</div>
          </div>
          <div style={s.statBox}>
            <div style={s.statLabel}>Total Network Downline</div>
            <div style={{ ...s.statVal, color: "#0f172a" }}>{stats.totalMembers} Members</div>
            <div style={s.statSub}>Including root & downlines</div>
          </div>
          <div style={s.statBox}>
            <div style={s.statLabel}>Total Network Capital</div>
            <div style={{ ...s.statVal, color: "#166534" }}>{money(stats.totalNetworkInvestment)}</div>
            <div style={s.statSub}>Active invested funds</div>
          </div>
          <div style={s.statBox}>
            <div style={s.statLabel}>Max Tree Depth</div>
            <div style={{ ...s.statVal, color: "#7e22ce" }}>{stats.maxDepth} Levels</div>
            <div style={s.statSub}>Hierarchy level depth</div>
          </div>
        </div>
      )}

      {/* Tree Content */}
      <div style={s.card}>
        {loading ? (
          <div style={s.loadingBox}>
            <LogoSpinner label="Loading tree structure for User" /><b>{activeUserID}</b>...
          </div>
        ) : !treeData ? (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            
            <div style={{ fontSize: 18, fontWeight: 950, color: "#0f172a" }}>No User Tree Loaded</div>
            <div style={{ fontSize: 14, color: "#64748b", marginTop: 6, maxWidth: 480, margin: "6px auto 0" }}>
              Please enter a <b>User ID</b> in the search box above and click <b>"View Tree Details"</b> to load the referral network structure.
            </div>
          </div>
        ) : (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
              <h3 style={s.sectionHeader}>
                Referral Network Tree for User ID: <b style={{ color: "#2563eb" }}>{activeUserID}</b>
              </h3>
            </div>

            {renderInvestmentTreeContent(treeData)}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------- STYLES ----------------
const s = withAdminTheme({
  page: { padding: 20, minHeight: "100vh", background: "#f4f6f8", color: "#111", fontFamily: "Segoe UI, Inter, system-ui, -apple-system, Arial" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12, flexWrap: "wrap", marginBottom: 16 },
  h1: { fontSize: 22, fontWeight: 950, color: "#111" },
  sub: { fontSize: 13, color: "#666", marginTop: 4 },

  btn: { padding: "10px 14px", borderRadius: 10, border: "1px solid #ddd", background: "#fff", cursor: "pointer", fontWeight: 900, color: "#111" },
  btnPrimary: { padding: "10px 18px", borderRadius: 10, border: "1px solid #111", background: "#111", color: "#fff", cursor: "pointer", fontWeight: 950 },
  quickChip: { padding: "3px 10px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#f8fafc", color: "#2563eb", fontWeight: 800, cursor: "pointer", fontSize: 12 },

  filterCard: { background: "#fff", borderRadius: 12, padding: 14, boxShadow: "0 2px 8px rgba(0,0,0,0.04)", border: "1px solid rgba(0,0,0,0.06)", marginBottom: 16, maxWidth: 640 },
  input: { flex: 1, minWidth: 200, padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 14, outline: "none", fontWeight: 700 },

  statsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginBottom: 16 },
  statBox: { background: "#fff", borderRadius: 12, padding: 14, border: "1px solid #e2e8f0", boxShadow: "0 2px 6px rgba(0,0,0,0.03)" },
  statLabel: { fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase" },
  statVal: { fontSize: 18, fontWeight: 950, marginTop: 4 },
  statSub: { fontSize: 11, color: "#94a3b8", marginTop: 2, fontWeight: 600 },

  card: { background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 2px 12px rgba(0,0,0,0.06)", border: "1px solid rgba(0,0,0,0.06)" },

  alert: { marginBottom: 16, padding: 14, borderRadius: 12, fontWeight: 900, border: "1px solid" },
  alertErr: { background: "#fff0f0", borderColor: "#ffd2d2", color: "#b00020" },

  loadingBox: { padding: 40, textAlign: "center", fontWeight: 700, color: "#555" },
  emptyBox: { padding: 40, textAlign: "center", color: "#666", fontWeight: 700 },
  spinner: { width: 16, height: 16, borderRadius: "50%", border: "2px solid #cbd5e1", borderTopColor: "#111", animation: "spin .7s linear infinite", display: "inline-block", marginRight: 8 },

  sectionHeader: { fontSize: 16, fontWeight: 950, color: "#111", margin: 0 },
  treeCard: { padding: 14, borderRadius: 12, display: "flex", alignItems: "center", gap: 14, boxShadow: "0 1px 4px rgba(0,0,0,0.04)", border: "1px solid #e2e8f0", flexWrap: "wrap" },
  treeAvatar: { width: 42, height: 42, borderRadius: "50%", color: "#fff", display: "grid", placeItems: "center", fontWeight: 950, fontSize: 16, flexShrink: 0 },
  userIdBadge: { background: "#dbeafe", color: "#1e40af", padding: "2px 8px", borderRadius: 6, fontSize: 12, fontWeight: 900 },
  levelBadge: { background: "#f1f5f9", color: "#475569", padding: "2px 8px", borderRadius: 6, fontSize: 11, fontWeight: 800 },
  childrenCountBadge: { background: "#fef3c7", color: "#92400e", padding: "2px 8px", borderRadius: 6, fontSize: 11, fontWeight: 800 },

  toggleBtn: { padding: "6px 12px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#f8fafc", color: "#334155", cursor: "pointer", fontSize: 12, fontWeight: 800 },
  inspectBtn: { padding: "6px 12px", borderRadius: 8, border: "1px solid #2563eb", background: "#eff6ff", color: "#1d4ed8", cursor: "pointer", fontSize: 12, fontWeight: 800 },
  focusBtn: { padding: "6px 12px", borderRadius: 8, border: "1px solid #166534", background: "#f0fdf4", color: "#15803d", cursor: "pointer", fontSize: 12, fontWeight: 800 },
});
