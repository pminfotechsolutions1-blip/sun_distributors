/**
 * Shared admin look & feel.
 * Each admin page keeps its own style object for layout; withAdminTheme() merges
 * these visual overrides (colors, borders, radius, shadows) on top of matching keys.
 */

export const ADMIN_COLORS = {
  primary: "#4f46e5",
  primaryDark: "#1e1b4b",
  blue: "#2563eb",
  text: "#0f172a",
  muted: "#64748b",
  border: "#e2e8f0",
  gradient: "linear-gradient(135deg, #4f46e5 0%, #2563eb 100%)",
  headGradient: "linear-gradient(90deg, #1e1b4b 0%, #3730a3 55%, #2563eb 100%)",
};

const C = ADMIN_COLORS;

const pageLook = { background: "transparent", color: C.text };

const headerLook = {
  background: "#fff",
  padding: "16px 20px",
  borderRadius: 16,
  border: `1px solid ${C.border}`,
  borderLeft: `5px solid ${C.primary}`,
  boxShadow: "0 6px 20px rgba(79, 70, 229, 0.08)",
  marginBottom: 18,
};

const titleLook = {
  color: C.primaryDark,
  fontWeight: 900,
  letterSpacing: 0.2,
};

const btnLook = {
  borderRadius: 10,
  border: "1px solid #c7d2fe",
  background: "#eef2ff",
  color: "#3730a3",
  fontWeight: 800,
  cursor: "pointer",
};

const primaryBtnLook = {
  borderRadius: 10,
  border: "none",
  background: C.gradient,
  color: "#fff",
  fontWeight: 800,
  cursor: "pointer",
  boxShadow: "0 6px 16px rgba(79, 70, 229, 0.28)",
};

const cardLook = {
  background: "#fff",
  borderRadius: 16,
  border: `1px solid ${C.border}`,
  boxShadow: "0 6px 20px rgba(15, 23, 42, 0.06)",
};

const inputLook = {
  borderRadius: 10,
  border: "1.5px solid #c7d2fe",
  background: "#fff",
  color: C.text,
};

const THEME = {
  page: pageLook,
  container: pageLook,

  header: headerLook,
  topbar: headerLook,

  h1: titleLook,
  title: titleLook,
  sub: { color: C.muted },

  btn: btnLook,
  actionBtn: btnLook,
  btnPrimary: primaryBtnLook,
  primaryBtn: primaryBtnLook,
  submitBtn: primaryBtnLook,
  dangerBtn: { borderRadius: 10, border: "1px solid #fecaca", background: "#fef2f2", color: "#b91c1c", fontWeight: 800 },
  logout: { borderRadius: 10, border: "none", background: "linear-gradient(135deg, #ef4444, #dc2626)", color: "#fff", fontWeight: 800 },

  card: cardLook,
  tableWrapper: cardLook,
  hintBox: { ...cardLook, borderLeft: `5px solid #f59e0b`, background: "#fffbeb" },

  th: {
    background: "#312e81",
    color: "#fff",
    fontWeight: 800,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    borderBottom: "none",
  },
  td: { color: "#1e293b", borderBottom: "1px solid #eef2f7" },

  input: inputLook,
  modalInput: inputLook,
  searchBar: { ...inputLook, borderRadius: 14, boxShadow: "0 6px 18px rgba(79, 70, 229, 0.08)" },

  tab: { borderRadius: 10, border: "1px solid #c7d2fe", background: "#fff", color: "#3730a3", fontWeight: 700 },
  activeTab: { borderRadius: 10, border: "none", background: C.gradient, color: "#fff", fontWeight: 800, boxShadow: "0 6px 16px rgba(79, 70, 229, 0.28)" },

  sumCard: { borderRadius: 16, boxShadow: "0 6px 18px rgba(15, 23, 42, 0.06)" },
  sumLabel: { color: C.muted, fontWeight: 800, textTransform: "uppercase", fontSize: 11, letterSpacing: 0.4 },
  cardTitle: { color: C.primaryDark },
  sectionTitle: { color: C.primaryDark },

  modal: { borderRadius: 18 },
  confirm: { borderRadius: 18 },
  drawer: { borderRadius: "18px 0 0 18px" },
};

export function withAdminTheme(base) {
  const out = {};
  for (const [key, value] of Object.entries(base)) {
    out[key] = THEME[key] && value && typeof value === "object" ? { ...value, ...THEME[key] } : value;
  }
  return out;
}
