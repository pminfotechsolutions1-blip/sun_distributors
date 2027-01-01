import React, { useEffect, useState } from "react";
import axiosInstance from "../utils/axiosInstance";

const money = (v) => `₹${Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const BANK_MSG = "Please upload/save your Bank Details first before submitting a withdrawal request.";

/**
 * Withdraw from the Referral (SPOT) balance — allowed any day.
 * Posts { amount, walletType: "SPOT" } to /api/investment/withdraw/request.
 *
 * props:
 *   open, balance            — popup visibility and current referral balance
 *   hasBank                  — true/false if the parent already knows; undefined → fetched here
 *   onClose()                — close the popup
 *   onSuccess()              — called after a successful request (refresh balances)
 *   onGoToBank()             — open the Bank Details tab
 */
export default function SpotWithdrawModal({ open, balance, hasBank, onClose, onSuccess, onGoToBank }) {
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [bankKnown, setBankKnown] = useState(hasBank);

  // Reset every time the popup opens; prefill the full referral balance
  useEffect(() => {
    if (!open) return;
    setAmount(String(Number(balance || 0)));
    setErr("");
    setMsg("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Look up bank details only when the parent doesn't already know them
  useEffect(() => {
    if (!open) return;
    if (hasBank !== undefined) {
      setBankKnown(hasBank);
      return;
    }
    let alive = true;
    axiosInstance
      .get("/api/investment/bank-details")
      .then((res) => {
        const d = res?.data || {};
        const info = d?.bankDetails || d?.details || (d?.success ? d : null);
        if (alive) setBankKnown(!!(info && (info.accountNumber || info.id)));
      })
      .catch(() => alive && setBankKnown(undefined)); // unknown → let the backend decide
    return () => {
      alive = false;
    };
  }, [open, hasBank]);

  if (!open) return null;

  const close = () => !submitting && onClose();

  const submit = async (e) => {
    e.preventDefault();
    const amt = Number(amount);
    const bal = Number(balance || 0);

    if (!amt || amt <= 0) return setErr("Please enter a valid positive withdrawal amount.");
    if (amt > bal) return setErr(`Requested amount (${money(amt)}) exceeds your referral balance (${money(bal)}).`);
    if (bankKnown === false) return setErr(BANK_MSG);

    try {
      setSubmitting(true);
      setErr("");
      const res = await axiosInstance.post("/api/investment/withdraw/request", { amount: amt, walletType: "SPOT" });
      const data = res?.data || {};
      if (data?.success || res?.status === 200 || res?.status === 201) {
        setMsg(data?.msg || data?.message || `Referral withdrawal request of ${money(amt)} submitted successfully!`);
        setAmount("");
        onSuccess && onSuccess();
      } else {
        setErr(data?.msg || data?.message || "Failed to submit withdrawal request.");
      }
    } catch (e2) {
      console.error("POST /api/investment/withdraw/request (SPOT) error:", e2);
      let m = e2?.response?.data?.msg || e2?.response?.data?.message || "Failed to submit withdrawal request.";
      if (typeof m === "string" && m.toLowerCase().includes("bank")) m = BANK_MSG;
      setErr(m);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={s.overlay} onClick={close}>
      <form style={s.modal} onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div style={s.head} className="no-wrap">
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 17, fontWeight: 900 }}>Withdraw Referral Balance</div>
            <div style={{ fontSize: 12, opacity: 0.9, marginTop: 2 }}>Referral amount can be withdrawn any day</div>
          </div>
          <button type="button" style={s.close} onClick={close} disabled={submitting} aria-label="Close">✕</button>
        </div>

        <div style={{ padding: 18 }}>
          <div style={s.avail} className="no-wrap">
            <span>Available referral balance</span>
            <b style={{ fontSize: 18 }}>{money(balance)}</b>
          </div>

          {msg ? (
            <>
              <div style={s.ok}>{msg}</div>
              <button type="button" style={s.submit} onClick={onClose}>Done</button>
            </>
          ) : (
            <>
              <label style={s.label}>Withdraw Amount (₹)</label>
              <div style={{ display: "flex", gap: 8, marginTop: 6 }} className="no-wrap">
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  style={s.input}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter amount"
                  autoFocus
                />
                <button type="button" style={s.max} onClick={() => setAmount(String(Number(balance || 0)))}>MAX</button>
              </div>

              {bankKnown === false && (
                <div style={{ marginTop: 10, fontSize: 12, fontWeight: 700, color: "#b45309" }}>
                  Add your bank details in the{" "}
                  <span style={{ textDecoration: "underline", cursor: "pointer" }} onClick={onGoToBank}>Bank Details</span>{" "}
                  tab first.
                </div>
              )}

              {err && <div style={s.err}>{err}</div>}

              <button type="submit" style={{ ...s.submit, marginTop: 16, opacity: submitting ? 0.7 : 1 }} disabled={submitting}>
                {submitting ? "Submitting..." : `Request Withdrawal${Number(amount) > 0 ? ` (${money(amount)})` : ""}`}
              </button>
            </>
          )}
        </div>
      </form>
    </div>
  );
}

const s = {
  overlay: { position: "fixed", inset: 0, zIndex: 3000, background: "rgba(15,23,42,0.55)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 },
  modal: { width: "100%", maxWidth: 420, background: "#fff", borderRadius: 18, overflow: "hidden", boxShadow: "0 24px 60px rgba(15,23,42,0.35)", fontFamily: "Segoe UI, Inter, system-ui, -apple-system, Arial", color: "#0f172a" },
  head: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, padding: "16px 18px", color: "#fff", background: "linear-gradient(135deg, #9f1239 0%, #e11d48 100%)" },
  close: { width: 34, height: 34, borderRadius: 10, border: "none", background: "rgba(255,255,255,0.2)", color: "#fff", fontSize: 15, cursor: "pointer", flexShrink: 0 },
  avail: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "12px 14px", borderRadius: 12, background: "#fff1f2", border: "1px solid #fecdd3", color: "#9f1239", fontSize: 13, fontWeight: 700, marginBottom: 14 },
  label: { fontSize: 13, fontWeight: 800, color: "#334155" },
  input: { flex: 1, minWidth: 0, padding: "11px 12px", borderRadius: 10, border: "1.5px solid #cbd5e1", fontSize: 15, fontWeight: 700, outline: "none" },
  max: { padding: "0 14px", borderRadius: 10, border: "1px solid #fecdd3", background: "#fff1f2", color: "#be123c", fontWeight: 900, fontSize: 12, cursor: "pointer" },
  err: { marginTop: 12, padding: "10px 12px", borderRadius: 10, background: "#fff0f0", border: "1px solid #ffd2d2", color: "#b00020", fontWeight: 700, fontSize: 13 },
  ok: { marginBottom: 14, padding: "12px 14px", borderRadius: 10, background: "#ecfdf5", border: "1px solid #a7f3d0", color: "#047857", fontWeight: 700, fontSize: 13 },
  submit: { width: "100%", padding: "12px 14px", borderRadius: 12, border: "none", background: "linear-gradient(135deg, #9f1239 0%, #e11d48 100%)", color: "#fff", fontWeight: 900, fontSize: 14, cursor: "pointer", boxShadow: "0 8px 20px rgba(225,29,72,0.3)" },
};
