import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import { withAdminTheme } from "./adminTheme";

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [counts, setCounts] = useState({
    users: 0,
    orders: 0,
    pendingOrders: 0,
    products: 0,
    banners: 0,
    addresses: 0,
    payments: "",
    walletTxns: "",
    referal: "",
    delivery: 0,
    withdraw: "",
    settings: "",
    awards: 0,
    achivements: 0,
    tree: 0,
    categories: 0,
    subCategories: 0,
    contacts: 0,
    todayReg: 0,
    todayUpgrades: 0,
    investments: 0,
  });

  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");
    const role = (user?.role || "").toUpperCase();

    if (!token || !(role.includes("ADMIN") || role.includes("STAFF"))) {
      navigate("/login", { replace: true });
      return;
    }

    fetchCounts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  const logout = () => {
    localStorage.clear();
    navigate("/login", { replace: true });
  };

  const fetchCounts = async () => {
    try {
      const usersReq = axiosInstance
        .get("/api/users", { params: { role: "USER" } })
        .then((r) => {
          // Count only investment users (distributors) — same rule as the Users page "Investment Users" tab
          const list = Array.isArray(r.data?.users) ? r.data.users : Array.isArray(r.data) ? r.data : [];
          return list.filter((u) => {
            const ut = String(u?.userType || "").toUpperCase();
            const id = String(u?.userID || "").toUpperCase();
            return ut === "INVESTMENT_USER" || id.startsWith("SI");
          }).length;
        })
        .catch(() => 0);

      const walletTxnsReq = Promise.resolve("");

      const productsReq = axiosInstance
        .get("/api/products")
        .then((r) => r.data?.total ?? (r.data?.products?.length || (Array.isArray(r.data) ? r.data.length : 0)))
        .catch(() => 0);

      const ordersReq = axiosInstance
        .get("/api/orders/admin")
        .then((r) => {
          const list = Array.isArray(r.data) ? r.data : (r.data?.orders || []);
          const total = Array.isArray(r.data) ? r.data.length : (r.data?.total || list.length || 0);
          const pending = list.filter(o => String(o.status || "").toUpperCase() === "PENDING").length;
          return { total, pending };
        })
        .catch(() => ({ total: 0, pending: 0 }));

      const bannersReq = axiosInstance
        .get("/api/banners")
        .then((r) => r.data?.total ?? (r.data?.banners?.length || 0))
        .catch(() => 0);

      const addressesReq = axiosInstance
        .get("/api/addresses/admin/all")
        .then((r) => r.data?.total ?? (r.data?.addresses?.length || 0))
        .catch(() => 0);

      const paymentsReq = Promise.resolve(""); // User requested icon instead of count



      const referalReq = Promise.resolve("");

      const deliveryReq = axiosInstance
        .get("/api/deliverycharges")
        .then((r) => r.data?.total ?? (r.data?.deliveryCharges?.length || (Array.isArray(r.data) ? r.data.length : 0)))
        .catch(() => 0);

      const withdrawReq = Promise.resolve("");

      const awardsReq = Promise.resolve("");
      const achivementReq = Promise.resolve("");

      const treeReq = Promise.resolve("");

      // FIX: categories endpoint
      const categoryReq = axiosInstance
        .get("/api/categories")
        .then((r) => r.data?.total ?? (r.data?.categories?.length || (Array.isArray(r.data) ? r.data.length : 0)))
        .catch(() => 0);

      // FIX: subcategories endpoint
      const subCategoryReq = axiosInstance
        .get("/api/subcategories")
        .then((r) => r.data?.total ?? (r.data?.subCategories?.length || (Array.isArray(r.data) ? r.data.length : 0)))
        .catch(() => 0);

      const contactReq = axiosInstance
        .get("/api/contacts/admin/unread-count")
        .then((r) => r.data?.unreadCount ?? r.data?.count ?? 0)
        .catch(() => 0);

      const billingReq = Promise.resolve("");

      const todayRegReq = axiosInstance
        .get("/api/reports/admin/registration-stats", { params: { period: "today" } })
        .then((r) => ({
          reg: r.data?.summary?.totalRegistrations ?? 0,
          up: r.data?.summary?.totalEntrepreneurUpgrades ?? 0,
        }))
        .catch(() => ({ reg: 0, up: 0 }));

      const investmentReq = axiosInstance
        .get("/api/investment/admin/all-investments")
        // Count only users who have actually invested (active investment > 0), not empty investment wallets
        .then((r) => {
          const list = Array.isArray(r.data?.investments) ? r.data.investments : [];
          return list.filter((inv) => Number(inv?.activeInvestment || 0) > 0).length;
        })
        .catch(() => 0);

      const [
        users,
        products,
        orders,
        banners,
        addresses,
        payments,
        walletTxns,
        referal,
        delivery,
        withdraw,
        awards,
        achivements,
        tree,
        categories,
        subCategories,
        billing,
        contacts,
        todayRegData,
        investments,
      ] = await Promise.all([
        usersReq,
        productsReq,
        ordersReq,
        bannersReq,
        addressesReq,
        paymentsReq,
        walletTxnsReq,
        referalReq,
        deliveryReq,
        withdrawReq,
        awardsReq,
        achivementReq,
        treeReq,
        categoryReq,
        subCategoryReq,
        billingReq,
        contactReq,
        todayRegReq,
        investmentReq,
      ]);

      setCounts((prev) => ({
        ...prev,
        users,
        products,
        orders: orders.total,
        pendingOrders: orders.pending,
        banners,
        addresses,
        payments,
        walletTxns,
        referal,
        delivery,
        withdraw,
        awards,
        achivements,
        tree,
        categories,
        subCategories,
        billing,
        contacts,
        todayReg: todayRegData.reg,
        todayUpgrades: todayRegData.up,
        investments,
      }));
    } catch (e) {
      console.log("fetchCounts error", e);
    }
  };

  return (
    <div style={styles.page}>
      <style>{`
        @keyframes blink {
          0% { opacity: 1; }
          50% { opacity: 0.2; }
          100% { opacity: 1; }
        }
      `}</style>
      <div style={styles.header}>
        <div>
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 900 }}>Admin Investment Management</h2>
          <div style={styles.sub}>Manage investor accounts, deposits, top-ups, referral network tree & payouts</div>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={logout} style={styles.logout}>
            Logout
          </button>
        </div>
      </div>

      <div style={styles.stats}>
        <StatCard title="Users" colors={["#6366f1", "#3b82f6"]} value={counts.users || counts.investments || ""} onClick={() => navigate("/admin/users")} badge="INVESTORS" />
        <StatCard title="Total Investments" colors={["#059669", "#10b981"]} value={counts.investments || ""} onClick={() => navigate("/admin/investments")} badge="PORTFOLIO" />
        <StatCard title="User Deposit Requests" colors={["#d97706", "#f59e0b"]} value="" onClick={() => navigate("/admin/deposits")} badge="APPROVAL" />
        <StatCard title="Add Investment Top Up" colors={["#7c3aed", "#a855f7"]} value="" onClick={() => navigate("/admin/topup")} badge="DEPOSIT" />
        <StatCard title="Withdrawal Requests" colors={["#dc2626", "#f43f5e"]} value="" onClick={() => navigate("/admin/investment-withdrawals")} badge="PAYOUTS" />
        <StatCard title="Withdraw Report" colors={["#0f766e", "#0891b2"]} value="" onClick={() => navigate("/admin/withdraw-report")} badge="REPORT" />
        <StatCard title="Referral Tree Network" colors={["#15803d", "#22c55e"]} value="" onClick={() => navigate("/admin/user-tree")} badge="TREE" />
        <StatCard title="Contact Enquiries" colors={["#db2777", "#ec4899"]} value={counts.contacts || ""} onClick={() => navigate("/admin/contacts")} badge="MESSAGES" />
        <StatCard title="Investment Settings" colors={["#334155", "#64748b"]} value="" onClick={() => navigate("/admin/investment-settings")} badge="SYSTEM" />
        <StatCard title="Payment Settings (UPI & Bank)" colors={["#0f766e", "#14b8a6"]} value="" onClick={() => navigate("/admin/payment-settings")} badge="PAYMENTS" />
      </div>

      <div style={styles.hintBox}>
        <b>Investment Admin Tip:</b> Click any card above to manage investments, approve withdrawals, process top-ups, or view referral network trees.
      </div>
    </div>
  );
}

function StatCard({ title, value, onClick, badge, colors = ["#4f46e5", "#2563eb"] }) {
  return (
    <div
      onClick={onClick}
      className="adm-stat-card"
      style={{ ...styles.statCard, background: `linear-gradient(135deg, ${colors[0]} 0%, ${colors[1]} 100%)`, boxShadow: `0 10px 24px ${colors[0]}40` }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onClick()}
    >
      <div style={styles.cardTop}>
        <div style={styles.statTitle}>{title}</div>
        {badge ? <span style={styles.badge}>{badge}</span> : null}
      </div>

      <div style={styles.cardValue}>{value}</div>
      <div style={styles.cardHint}>Open →</div>
    </div>
  );
}

const styles = withAdminTheme({
  page: { padding: 20, background: "#f4f6f8", minHeight: "100vh" },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
  },
  sub: { marginTop: 4, color: "#666", fontSize: 13 },
  logout: {
    padding: "10px 14px",
    cursor: "pointer",
    borderRadius: 10,
    border: "1px solid #111",
    background: "#111",
    color: "#fff",
    fontWeight: 800,
  },
  stats: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
    gap: 16,
    marginTop: 18,
  },
  statCard: {
    padding: 18,
    borderRadius: 18,
    cursor: "pointer",
    userSelect: "none",
    color: "#fff",
    position: "relative",
    overflow: "hidden",
    minHeight: 130,
  },
  cardTop: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 },
  statTitle: { fontSize: 14, color: "#fff", fontWeight: 800, lineHeight: 1.3 },
  badge: {
    fontSize: 11,
    padding: "3px 8px",
    borderRadius: 999,
    background: "rgba(255,255,255,0.22)",
    border: "1px solid rgba(255,255,255,0.35)",
    color: "#fff",
    fontWeight: 900,
    letterSpacing: 0.4,
  },
  cardValue: { fontSize: 30, fontWeight: 900, marginTop: 10, color: "#fff" },
  cardHint: { marginTop: 8, fontSize: 12, color: "rgba(255,255,255,0.85)", fontWeight: 700 },
  hintBox: {
    marginTop: 16,
    background: "#fff",
    padding: 14,
    borderRadius: 12,
    boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
  },
});
