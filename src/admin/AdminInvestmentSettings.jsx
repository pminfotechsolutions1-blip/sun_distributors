import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import LogoSpinner from "../components/LogoSpinner";
import { withAdminTheme } from "./adminTheme";

export default function AdminInvestmentSettings() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const [settings, setSettings] = useState({
    minWithdrawalAmount: 2500,
    roiPercent: 5,
    level1Percent: 2,
    level2Percent: 1.5,
    level3Percent: 1,
    level4Percent: 0.5,
    payoutTransferDay1: 10,
    payoutTransferDay2: 25,
  });

  useEffect(() => {
    const token = localStorage.getItem("token");
    const u = JSON.parse(localStorage.getItem("user") || "null");
    const role = String(u?.role || "").toUpperCase();
    if (!token || !(role.includes("ADMIN") || role.includes("STAFF"))) {
      navigate("/login", { replace: true });
      return;
    }

    fetchSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setErr("");
      const res = await axiosInstance.get("/api/investment/admin/settings");
      const data = res?.data || {};

      const s = data?.settings || data;
      if (s) {
        const loaded = {
          minWithdrawalAmount: s.minWithdrawalAmount ?? 2500,
          roiPercent: s.roiPercent ?? 5,
          level1Percent: s.level1Percent ?? 2,
          level2Percent: s.level2Percent ?? 1.5,
          level3Percent: s.level3Percent ?? 1,
          level4Percent: s.level4Percent ?? 0.5,
          payoutTransferDay1: s.payoutTransferDay1 ?? 10,
          payoutTransferDay2: s.payoutTransferDay2 ?? 25,
        };
        setSettings(loaded);
        try {
          localStorage.setItem("investment_settings", JSON.stringify(loaded));
        } catch {}
      }
    } catch (e) {
      console.error("GET /api/investment/admin/settings error:", e);
      setErr(
        e?.response?.data?.msg ||
        e?.response?.data?.message ||
        "Failed to load investment settings."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setErr("");
      setMsg("");

      const payload = {
        minWithdrawalAmount: Number(settings.minWithdrawalAmount),
        roiPercent: Number(settings.roiPercent),
        level1Percent: Number(settings.level1Percent),
        level2Percent: Number(settings.level2Percent),
        level3Percent: Number(settings.level3Percent),
        level4Percent: Number(settings.level4Percent),
        payoutTransferDay1: Number(settings.payoutTransferDay1),
        payoutTransferDay2: Number(settings.payoutTransferDay2),
      };

      // Try POST first then PUT fallback
      let res;
      try {
        res = await axiosInstance.post("/api/investment/admin/settings", payload);
      } catch (errPost) {
        res = await axiosInstance.put("/api/investment/admin/settings", payload);
      }

      // Sync locally and notify other components
      try {
        localStorage.setItem("investment_settings", JSON.stringify(payload));
        window.dispatchEvent(new CustomEvent("investment_settings_updated", { detail: payload }));
      } catch {}

      const data = res?.data || {};
      setMsg(data?.msg || "Investment settings saved successfully!");
    } catch (e) {
      console.error("Save investment settings error:", e);
      setErr(
        e?.response?.data?.msg ||
        e?.response?.data?.message ||
        "Failed to save investment settings."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={s.page}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 768px) {
          .mobile-hide-icon { display: none !important; }
          .mobile-hide-text { display: none !important; }
          .mobile-hide-refresh { display: none !important; }
          .form-grid-mobile { grid-template-columns: 1fr !important; }
        }
      `}</style>

      {/* Top Bar Header */}
      <div style={s.header}>
        <div>
          <div style={s.h1}>Admin Investment Settings</div>
          <div style={s.sub} className="mobile-hide-text">
            Configure ROI %, minimum withdrawal limits, and referral level percentages
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button style={s.btn} onClick={() => navigate("/admin/investments")}>
            ← All Investments
          </button>
          <button style={s.btn} onClick={() => navigate("/admin/dashboard")}>
            ← Dashboard
          </button>
          <button style={s.btn} className="mobile-hide-refresh" onClick={fetchSettings} disabled={loading}>
            {loading ? <LogoSpinner size="sm" inline={true} label="Loading..." /> : "↺ Refresh"}
          </button>
        </div>
      </div>

      {msg && <div style={{ ...s.alert, ...s.alertSuccess }}>{msg}</div>}
      {err && <div style={{ ...s.alert, ...s.alertErr }}>{err}</div>}

      <div style={s.card}>
        {loading ? (
          <div style={s.loadingBox}>
            <LogoSpinner label="Loading current settings..." /></div>
        ) : (
          <form onSubmit={handleSubmit} style={s.formGrid} className="form-grid-mobile">
            <div style={{ gridColumn: "1 / -1", marginBottom: 8 }}>
              <h3 style={s.sectionHeader}>Withdrawal Settings</h3>
            </div>

            <div style={s.fieldGroup}>
              <label style={s.label}>Minimum Withdrawal Amount (₹)</label>
              <input
                style={s.input}
                type="number"
                step="1"
                value={settings.minWithdrawalAmount}
                onChange={(e) => setSettings({ ...settings, minWithdrawalAmount: e.target.value })}
                required
              />
              <span style={s.helpText} className="mobile-hide-text">Minimum amount users must request when withdrawing</span>
            </div>

            <div style={{ gridColumn: "1 / -1", marginTop: 16, marginBottom: 8 }}>
              <h3 style={s.sectionHeader}>ROI & Referral Level Percentages</h3>
            </div>

            <div style={s.fieldGroup}>
              <label style={s.label}>Monthly ROI Percentage (%)</label>
              <input
                style={s.input}
                type="number"
                step="0.01"
                value={settings.roiPercent}
                onChange={(e) => setSettings({ ...settings, roiPercent: e.target.value })}
                required
              />
              <span style={s.helpText} className="mobile-hide-text">Estimated monthly return % for investor active pool</span>
            </div>

            <div style={s.fieldGroup}>
              <label style={s.label}>Level 1 Referral Commission (%)</label>
              <input
                style={s.input}
                type="number"
                step="0.01"
                value={settings.level1Percent}
                onChange={(e) => setSettings({ ...settings, level1Percent: e.target.value })}
                required
              />
              <span style={s.helpText} className="mobile-hide-text">Direct referrer percentage</span>
            </div>

            <div style={s.fieldGroup}>
              <label style={s.label}>Level 2 Referral Commission (%)</label>
              <input
                style={s.input}
                type="number"
                step="0.01"
                value={settings.level2Percent}
                onChange={(e) => setSettings({ ...settings, level2Percent: e.target.value })}
                required
              />
              <span style={s.helpText} className="mobile-hide-text">2nd generation downline percentage</span>
            </div>

            <div style={s.fieldGroup}>
              <label style={s.label}>Level 3 Referral Commission (%)</label>
              <input
                style={s.input}
                type="number"
                step="0.01"
                value={settings.level3Percent}
                onChange={(e) => setSettings({ ...settings, level3Percent: e.target.value })}
                required
              />
              <span style={s.helpText} className="mobile-hide-text">3rd generation downline percentage</span>
            </div>

            <div style={s.fieldGroup}>
              <label style={s.label}>Level 4 Referral Commission (%)</label>
              <input
                style={s.input}
                type="number"
                step="0.01"
                value={settings.level4Percent}
                onChange={(e) => setSettings({ ...settings, level4Percent: e.target.value })}
                required
              />
              <span style={s.helpText} className="mobile-hide-text">4th generation downline percentage</span>
            </div>

            <div style={{ gridColumn: "1 / -1", marginTop: 16, marginBottom: 8 }}>
              <h3 style={s.sectionHeader}>Payout Settlement Days</h3>
              <div style={{ fontSize: 13, color: "#64748b", marginTop: 4, lineHeight: 1.5 }}>
                Users can submit withdrawal requests anytime (on any date). Approved withdrawals are processed and settled on these scheduled monthly payout days.
              </div>
            </div>

            <div style={s.fieldGroup}>
              <label style={s.label}>Payout Settlement Day 1</label>
              <input
                style={s.input}
                type="number"
                step="1"
                min="1"
                max="31"
                value={settings.payoutTransferDay1}
                onChange={(e) => setSettings({ ...settings, payoutTransferDay1: e.target.value })}
                required
              />
              <span style={s.helpText} className="mobile-hide-text">First monthly settlement day</span>
            </div>

            <div style={s.fieldGroup}>
              <label style={s.label}>Payout Settlement Day 2</label>
              <input
                style={s.input}
                type="number"
                step="1"
                min="1"
                max="31"
                value={settings.payoutTransferDay2}
                onChange={(e) => setSettings({ ...settings, payoutTransferDay2: e.target.value })}
                required
              />
              <span style={s.helpText} className="mobile-hide-text">Second monthly settlement day</span>
            </div>

            <div style={{ gridColumn: "1 / -1", marginTop: 20 }}>
              <button style={s.btnPrimary} type="submit" disabled={saving}>
                {saving ? <LogoSpinner size="sm" inline={true} label="Saving Settings..." /> : <>Save Investment Settings</>}
              </button>
            </div>
          </form>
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
    padding: "12px 24px",
    borderRadius: 10,
    border: "1px solid #111",
    background: "#111",
    color: "#fff",
    cursor: "pointer",
    fontWeight: 950,
    fontSize: 14,
    whiteSpace: "nowrap",
  },

  card: {
    background: "#fff",
    borderRadius: 14,
    padding: 24,
    boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
    border: "1px solid rgba(0,0,0,0.06)",
    maxWidth: 800,
  },

  alert: { marginBottom: 16, padding: 14, borderRadius: 12, fontWeight: 900, border: "1px solid", maxWidth: 800 },
  alertErr: { background: "#fff0f0", borderColor: "#ffd2d2", color: "#b00020" },
  alertSuccess: { background: "#f0fdf4", borderColor: "#b9f6c7", color: "#166534" },

  loadingBox: { padding: 40, textAlign: "center", fontWeight: 700, color: "#555" },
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

  sectionHeader: { fontSize: 16, fontWeight: 950, color: "#111", borderBottom: "1px solid #eee", paddingBottom: 6 },
  formGrid: { display: "grid", gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 },
  fieldGroup: { display: "flex", flexDirection: "column", gap: 6 },
  label: { fontSize: 13, fontWeight: 900, color: "#334155" },
  input: { padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 14, outline: "none", fontWeight: 700 },
  helpText: { fontSize: 11, color: "#64748b" },
});
