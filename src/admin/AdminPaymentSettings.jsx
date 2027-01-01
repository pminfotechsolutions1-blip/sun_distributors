import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import LogoSpinner from "../components/LogoSpinner";
import { withAdminTheme } from "./adminTheme";

/* ─── helpers ─── */
const getImageUrl = (path) => {
    if (!path) return null;
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    const base = axiosInstance?.defaults?.baseURL || "";
    try {
        const origin = base.startsWith("http") ? new URL(base).origin : window.location.origin;
        return path.startsWith("/") ? `${origin}${path}` : `${origin}/${path}`;
    } catch { return path; }
};

// Get UPI ID from item — handles all possible field names from API
const getUpId = (item) => item?.upId || item?.upTId || item?.upiId || item?.upid || "";

const EMPTY_UPI = { upId: "", payeeName: "", isActive: true };
const EMPTY_BANK = { bankName: "", accountHolderName: "", accountNumber: "", ifscCode: "", branchName: "", accountType: "CURRENT", isActive: true };

export default function AdminPaymentSettings() {
    const navigate = useNavigate();

    /* ── UPI state ── */
    const [upiList, setUpiList] = useState([]);
    const [upiLoading, setUpiLoading] = useState(true);
    const [upiErr, setUpiErr] = useState("");
    const [upiMsg, setUpiMsg] = useState("");
    const [upiModal, setUpiModal] = useState(false);   // open/close modal
    const [upiForm, setUpiForm] = useState(EMPTY_UPI);
    const [upiEditId, setUpiEditId] = useState(null);
    const [savingUpi, setSavingUpi] = useState(false);
    const [qrFile, setQrFile] = useState(null);
    const [qrPreview, setQrPreview] = useState("");
    const qrRef = useRef();

    /* ── Bank state ── */
    const [bankList, setBankList] = useState([]);
    const [bankLoading, setBankLoading] = useState(true);
    const [bankErr, setBankErr] = useState("");
    const [bankMsg, setBankMsg] = useState("");
    const [bankModal, setBankModal] = useState(false);
    const [bankForm, setBankForm] = useState(EMPTY_BANK);
    const [bankEditId, setBankEditId] = useState(null);
    const [savingBank, setSavingBank] = useState(false);

    /* ── Auth ── */
    useEffect(() => {
        const token = localStorage.getItem("token");
        const u = JSON.parse(localStorage.getItem("user") || "null");
        if (!token || !String(u?.role || "").toUpperCase().match(/ADMIN|STAFF/)) {
            navigate("/login", { replace: true }); return;
        }
        fetchUpi(); fetchBank();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [navigate]);

    /* ══════════════ UPI ══════════════ */
    const fetchUpi = async () => {
        try {
            setUpiLoading(true); setUpiErr("");
            const res = await axiosInstance.get("/api/admin-upi");
            const d = res?.data;
            // Handle: array | { upiDetails: [...] } | { data: [...] } | single object
            const list = Array.isArray(d)
                ? d
                : Array.isArray(d?.upiDetails) ? d.upiDetails
                    : Array.isArray(d?.upiDetail) ? d.upiDetail
                        : Array.isArray(d?.data) ? d.data
                            : d && typeof d === "object" && !Array.isArray(d) && (d.id || d.upId || d.upTId) ? [d]
                                : [];
            setUpiList(list);
        } catch (e) {
            setUpiErr(e?.response?.data?.msg || e?.response?.data?.message || "Failed to load UPI details.");
        } finally { setUpiLoading(false); }
    };

    const openUpiAddModal = () => {
        setUpiEditId(null); setUpiForm(EMPTY_UPI);
        setQrFile(null); setQrPreview("");
        setUpiErr(""); setUpiMsg("");
        setUpiModal(true);
    };

    const openUpiEditModal = (item) => {
        setUpiEditId(item.id);
        setUpiForm({ upId: getUpId(item), payeeName: item.payeeName || "", isActive: item.isActive !== false });
        setQrFile(null);
        setQrPreview(item.qrCode ? getImageUrl(item.qrCode) : "");
        setUpiErr(""); setUpiMsg("");
        setUpiModal(true);
    };

    const closeUpiModal = () => { setUpiModal(false); setQrFile(null); setQrPreview(""); };

    const handleUpiSave = async (e) => {
        e.preventDefault();
        if (!upiForm.upId.trim()) { setUpiErr("UPI ID is required."); return; }
        try {
            setSavingUpi(true); setUpiErr(""); setUpiMsg("");
            const fd = new FormData();
            fd.append("upId", upiForm.upId.trim());
            if (upiForm.payeeName.trim()) fd.append("payeeName", upiForm.payeeName.trim());
            fd.append("isActive", upiForm.isActive);
            if (qrFile) fd.append("qrCode", qrFile);

            let res;
            if (upiEditId) {
                res = await axiosInstance.put(`/api/admin-upi/${upiEditId}`, fd, { headers: { "Content-Type": "multipart/form-data" } });
            } else {
                res = await axiosInstance.post("/api/admin-upi", fd, { headers: { "Content-Type": "multipart/form-data" } });
            }
            const data = res?.data;
            if (data?.success || res?.status === 200 || res?.status === 201) {
                setUpiMsg(data?.msg || data?.message || `UPI ${upiEditId ? "updated" : "added"} successfully!`);
                closeUpiModal();
                fetchUpi();
            } else {
                setUpiErr(data?.msg || data?.message || "Failed to save UPI.");
            }
        } catch (e) {
            setUpiErr(e?.response?.data?.msg || e?.response?.data?.message || "Failed to save UPI.");
        } finally { setSavingUpi(false); }
    };

    const toggleUpiActive = async (item) => {
        try {
            setUpiMsg(""); setUpiErr("");
            const fd = new FormData();
            fd.append("upId", getUpId(item));
            if (item.payeeName) fd.append("payeeName", item.payeeName);
            fd.append("isActive", !item.isActive);
            await axiosInstance.put(`/api/admin-upi/${item.id}`, fd, { headers: { "Content-Type": "multipart/form-data" } });
            setUpiMsg(`UPI ${!item.isActive ? "activated" : "deactivated"} successfully.`);
            fetchUpi();
        } catch (e) { setUpiErr(e?.response?.data?.msg || "Failed to toggle."); }
    };

    const deleteUpi = async (id) => {
        if (!window.confirm("Delete this UPI entry permanently?")) return;
        try {
            setUpiErr(""); setUpiMsg("");
            await axiosInstance.delete(`/api/admin-upi/${id}`);
            setUpiMsg("UPI entry deleted."); fetchUpi();
        } catch (e) { setUpiErr(e?.response?.data?.msg || "Failed to delete."); }
    };

    /* ══════════════ BANK ══════════════ */
    const fetchBank = async () => {
        try {
            setBankLoading(true); setBankErr("");
            const res = await axiosInstance.get("/api/admin-bank");
            const d = res?.data;
            // Handle: array | { bankDetails: [...] } | { data: [...] } | single object
            const list = Array.isArray(d)
                ? d
                : Array.isArray(d?.bankDetails) ? d.bankDetails
                    : Array.isArray(d?.bankDetail) ? d.bankDetail
                        : Array.isArray(d?.data) ? d.data
                            : d && typeof d === "object" && !Array.isArray(d) && (d.id || d.accountNumber) ? [d]
                                : [];
            setBankList(list);
        } catch (e) {
            setBankErr(e?.response?.data?.msg || e?.response?.data?.message || "Failed to load bank details.");
        } finally { setBankLoading(false); }
    };

    const openBankAddModal = () => {
        setBankEditId(null); setBankForm(EMPTY_BANK);
        setBankErr(""); setBankMsg(""); setBankModal(true);
    };

    const openBankEditModal = (item) => {
        setBankEditId(item.id);
        setBankForm({
            bankName: item.bankName || "", accountHolderName: item.accountHolderName || "",
            accountNumber: item.accountNumber || "", ifscCode: item.ifscCode || "",
            branchName: item.branchName || "", accountType: item.accountType || "CURRENT",
            isActive: item.isActive !== false,
        });
        setBankErr(""); setBankMsg(""); setBankModal(true);
    };

    const closeBankModal = () => setBankModal(false);

    const handleBankSave = async (e) => {
        e.preventDefault();
        if (!bankForm.accountNumber.trim() || !bankForm.ifscCode.trim() || !bankForm.accountHolderName.trim()) {
            setBankErr("Account Holder Name, Account Number, and IFSC Code are required."); return;
        }
        try {
            setSavingBank(true); setBankErr(""); setBankMsg("");
            let res;
            if (bankEditId) {
                res = await axiosInstance.put(`/api/admin-bank/${bankEditId}`, bankForm);
            } else {
                res = await axiosInstance.post("/api/admin-bank", bankForm);
            }
            const data = res?.data;
            if (data?.success || res?.status === 200 || res?.status === 201) {
                setBankMsg(data?.msg || data?.message || `Bank ${bankEditId ? "updated" : "added"} successfully!`);
                closeBankModal(); fetchBank();
            } else {
                setBankErr(data?.msg || data?.message || "Failed to save bank.");
            }
        } catch (e) {
            setBankErr(e?.response?.data?.msg || e?.response?.data?.message || "Failed to save bank.");
        } finally { setSavingBank(false); }
    };

    const toggleBankActive = async (item) => {
        try {
            setBankMsg(""); setBankErr("");
            await axiosInstance.put(`/api/admin-bank/${item.id}`, { ...item, isActive: !item.isActive });
            setBankMsg(`Bank ${!item.isActive ? "activated" : "deactivated"} successfully.`); fetchBank();
        } catch (e) { setBankErr(e?.response?.data?.msg || "Failed to toggle."); }
    };

    const deleteBank = async (id) => {
        if (!window.confirm("Delete this bank entry permanently?")) return;
        try {
            setBankErr(""); setBankMsg("");
            await axiosInstance.delete(`/api/admin-bank/${id}`);
            setBankMsg("Bank entry deleted."); fetchBank();
        } catch (e) { setBankErr(e?.response?.data?.msg || "Failed to delete."); }
    };

    /* ══════════════ RENDER ══════════════ */
    return (
        <div style={s.page}>
            <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity:0; transform:translate(-50%,-48%) scale(0.97); } to { opacity:1; transform:translate(-50%,-50%) scale(1); } }
        .pay-card { transition: box-shadow 0.2s, transform 0.15s; cursor:default; }
        .pay-card:hover { box-shadow: 0 8px 28px rgba(0,0,0,0.11) !important; transform: translateY(-2px); }
      `}</style>

            {/* Header */}
            <div style={s.header}>
                <div>
                    <div style={s.h1}>Payment Settings</div>
                    <div style={s.sub}>Manage UPI & bank details shown to users on the deposit page</div>
                </div>
                <button style={s.outlineBtn} onClick={() => navigate("/admin/dashboard")}>← Dashboard</button>
            </div>

            {/* ══════════ UPI SECTION ══════════ */}
            <div style={s.section}>
                <div style={s.sectionHead}>
                    <div>
                        <div style={s.sectionTitle}>UPI Payment Details</div>
                        <div style={s.sectionSub}>These UPI IDs are shown to users during fund deposit</div>
                    </div>
                    <button style={s.addBtn} onClick={openUpiAddModal}>+ Add New UPI</button>
                </div>

                {upiMsg && <div style={{ ...s.alert, ...s.alertOk }}>{upiMsg}</div>}
                {upiErr && <div style={{ ...s.alert, ...s.alertErr }}>{upiErr}</div>}

                {/* UPI List */}
                {upiLoading ? (
                    <div style={s.loadBox}><LogoSpinner label="Loading UPI entries..." /></div>
                ) : upiList.length === 0 ? (
                    <div style={s.emptyBox}>
                        
                        <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 4 }}>No UPI Details Added Yet</div>
                        <div style={{ fontSize: 13, color: "#94a3b8" }}>Click "+ Add New UPI" to add your first UPI payment detail.</div>
                    </div>
                ) : (
                    <div style={s.cardGrid}>
                        {upiList.map(item => {
                            const upId = getUpId(item);
                            const isActive = item.isActive !== false;
                            const qrUrl = getImageUrl(item.qrCode);
                            return (
                                <div key={item.id} className="pay-card" style={{ ...s.card, borderTop: `4px solid ${isActive ? "#16a34a" : "#94a3b8"}` }}>
                                    {/* Top row */}
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                                
                                                <span style={{ fontWeight: 950, fontSize: 16, color: "#0f172a", wordBreak: "break-all" }}>
                                                    {upId || <span style={{ color: "#94a3b8", fontStyle: "italic" }}>No UPI ID</span>}
                                                </span>
                                            </div>
                                            {item.payeeName && (
                                                <div style={{ fontSize: 13, color: "#475569", marginTop: 4 }}>
                                                    Payee: <b>{item.payeeName}</b>
                                                </div>
                                            )}
                                        </div>
                                        <span style={{ ...s.badge, background: isActive ? "#dcfce7" : "#f1f5f9", color: isActive ? "#166534" : "#64748b", flexShrink: 0 }}>
                                            {isActive ? "● ACTIVE" : "● INACTIVE"}
                                        </span>
                                    </div>

                                    {/* QR Code */}
                                    {qrUrl && (
                                        <div style={{ marginBottom: 14, background: "#f8fafc", borderRadius: 10, padding: 10, display: "inline-block", border: "1px solid #e2e8f0" }}>
                                            <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>QR CODE</div>
                                            <img src={qrUrl} alt="QR Code" style={{ width: 100, height: 100, objectFit: "contain", display: "block" }} />
                                        </div>
                                    )}

                                    {/* ID badge */}
                                    <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 12 }}>Entry ID: #{item.id}</div>

                                    {/* Actions */}
                                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                        <button
                                            style={s.editBtn}
                                            onClick={() => openUpiEditModal(item)}
                                        >
                                            Edit
                                        </button>
                                        <button
                                            style={{ ...s.actionBtn, background: isActive ? "#fff1f2" : "#f0fdf4", color: isActive ? "#b91c1c" : "#166534", borderColor: isActive ? "#fecdd3" : "#bbf7d0" }}
                                            onClick={() => toggleUpiActive(item)}
                                        >
                                            {isActive ? "Deactivate" : "Activate"}
                                        </button>
                                        <button
                                            style={{ ...s.actionBtn, color: "#b91c1c", borderColor: "#fecdd3", background: "#fff1f2" }}
                                            onClick={() => deleteUpi(item.id)}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* ══════════ BANK SECTION ══════════ */}
            <div style={{ ...s.section, marginTop: 24 }}>
                <div style={s.sectionHead}>
                    <div>
                        <div style={s.sectionTitle}>Bank Account Details</div>
                        <div style={s.sectionSub}>These bank accounts are shown to users during fund deposit</div>
                    </div>
                    <button style={s.addBtn} onClick={openBankAddModal}>+ Add New Bank</button>
                </div>

                {bankMsg && <div style={{ ...s.alert, ...s.alertOk }}>{bankMsg}</div>}
                {bankErr && <div style={{ ...s.alert, ...s.alertErr }}>{bankErr}</div>}

                {/* Bank List */}
                {bankLoading ? (
                    <div style={s.loadBox}><LogoSpinner label="Loading bank entries..." /></div>
                ) : bankList.length === 0 ? (
                    <div style={s.emptyBox}>
                        
                        <div style={{ fontWeight: 900, fontSize: 15, marginBottom: 4 }}>No Bank Accounts Added Yet</div>
                        <div style={{ fontSize: 13, color: "#94a3b8" }}>Click "+ Add New Bank" to add your company bank account.</div>
                    </div>
                ) : (
                    <div style={s.cardGrid}>
                        {bankList.map(item => {
                            const isActive = item.isActive !== false;
                            return (
                                <div key={item.id} className="pay-card" style={{ ...s.card, borderTop: `4px solid ${isActive ? "#1d4ed8" : "#94a3b8"}` }}>
                                    {/* Top */}
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                            
                                            <span style={{ fontWeight: 950, fontSize: 16, color: "#0f172a" }}>{item.bankName || "Bank Account"}</span>
                                        </div>
                                        <span style={{ ...s.badge, background: isActive ? "#dbeafe" : "#f1f5f9", color: isActive ? "#1d4ed8" : "#64748b", flexShrink: 0 }}>
                                            {isActive ? "● ACTIVE" : "● INACTIVE"}
                                        </span>
                                    </div>

                                    {/* Details grid */}
                                    <div style={{ display: "grid", gap: 6, marginBottom: 14, background: "#f8fafc", borderRadius: 10, padding: 12, border: "1px solid #e2e8f0" }}>
                                        {[
                                            ["Account Holder", item.accountHolderName],
                                            ["Account Number", item.accountNumber],
                                            ["IFSC Code", item.ifscCode],
                                            ["Branch", item.branchName],
                                            ["Account Type", item.accountType],
                                        ].filter(([, v]) => v).map(([label, val]) => (
                                            <div key={label} style={{ display: "flex", gap: 8, fontSize: 13, alignItems: "flex-start" }}>
                                                <span style={{ color: "#64748b", fontWeight: 700, minWidth: 120, flexShrink: 0 }}>{label}:</span>
                                                <span style={{ fontWeight: 900, color: "#0f172a", wordBreak: "break-all" }}>{val}</span>
                                            </div>
                                        ))}
                                    </div>

                                    <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 12 }}>Entry ID: #{item.id}</div>

                                    {/* Actions */}
                                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                        <button style={s.editBtn} onClick={() => openBankEditModal(item)}>Edit</button>
                                        <button
                                            style={{ ...s.actionBtn, background: isActive ? "#fff1f2" : "#f0fdf4", color: isActive ? "#b91c1c" : "#166534", borderColor: isActive ? "#fecdd3" : "#bbf7d0" }}
                                            onClick={() => toggleBankActive(item)}
                                        >
                                            {isActive ? "Deactivate" : "Activate"}
                                        </button>
                                        <button
                                            style={{ ...s.actionBtn, color: "#b91c1c", borderColor: "#fecdd3", background: "#fff1f2" }}
                                            onClick={() => deleteBank(item.id)}
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* ══════════ UPI MODAL ══════════ */}
            {upiModal && (
                <div style={s.overlay} onClick={(e) => { if (e.target === e.currentTarget) closeUpiModal(); }}>
                    <div style={s.modalBox}>
                        <div style={s.modalHeader}>
                            <div style={{ fontWeight: 950, fontSize: 17 }}>{upiEditId ? "Edit UPI Details" : "Add New UPI"}</div>
                            <button style={s.closeBtn} onClick={closeUpiModal}>✕</button>
                        </div>

                        {upiErr && <div style={{ ...s.alert, ...s.alertErr, margin: "0 0 14px" }}>{upiErr}</div>}

                        <form onSubmit={handleUpiSave} style={{ display: "grid", gap: 14 }}>
                            <div style={s.field}>
                                <label style={s.label}>UPI ID / VPA *</label>
                                <input style={s.input} placeholder="e.g. company@ybl" value={upiForm.upId}
                                    onChange={e => setUpiForm({ ...upiForm, upId: e.target.value })} required />
                            </div>

                            <div style={s.field}>
                                <label style={s.label}>Payee Name (Optional)</label>
                                <input style={s.input} placeholder="e.g. MySun Enterprises" value={upiForm.payeeName}
                                    onChange={e => setUpiForm({ ...upiForm, payeeName: e.target.value })} />
                            </div>

                            <div style={s.field}>
                                <label style={s.label}>QR Code Image (Optional)</label>
                                <input ref={qrRef} type="file" accept="image/*" style={s.input}
                                    onChange={e => {
                                        const f = e.target.files?.[0];
                                        if (f) { setQrFile(f); setQrPreview(URL.createObjectURL(f)); }
                                        else { setQrFile(null); setQrPreview(""); }
                                    }}
                                />
                                {qrPreview && (
                                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
                                        <img src={qrPreview} alt="QR Preview" style={{ width: 90, height: 90, objectFit: "contain", border: "1px solid #ddd", borderRadius: 8 }} />
                                        <button type="button" onClick={() => { setQrFile(null); setQrPreview(""); if (qrRef.current) qrRef.current.value = ""; }}
                                            style={{ ...s.actionBtn, color: "#b91c1c", borderColor: "#fecdd3", background: "#fff1f2" }}>Remove</button>
                                    </div>
                                )}
                            </div>

                            <div style={s.field}>
                                <label style={s.label}>Status</label>
                                <div style={{ display: "flex", gap: 10 }}>
                                    {[true, false].map(v => (
                                        <button key={String(v)} type="button" onClick={() => setUpiForm({ ...upiForm, isActive: v })}
                                            style={{ ...s.toggleBtn, background: upiForm.isActive === v ? (v ? "#166534" : "#991b1b") : "#f1f5f9", color: upiForm.isActive === v ? "#fff" : "#555", border: upiForm.isActive === v ? "none" : "1px solid #ddd" }}>
                                            {v ? "Active" : "Inactive"}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                                <button type="submit" disabled={savingUpi} style={{ ...s.primaryBtn, opacity: savingUpi ? 0.7 : 1, flex: 1 }}>
                                    {savingUpi ? <LogoSpinner size="sm" inline={true} label="Saving..." /> : upiEditId ? "Update UPI" : "Add UPI"}
                                </button>
                                <button type="button" style={s.outlineBtn} onClick={closeUpiModal}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ══════════ BANK MODAL ══════════ */}
            {bankModal && (
                <div style={s.overlay} onClick={(e) => { if (e.target === e.currentTarget) closeBankModal(); }}>
                    <div style={s.modalBox}>
                        <div style={s.modalHeader}>
                            <div style={{ fontWeight: 950, fontSize: 17 }}>{bankEditId ? "Edit Bank Details" : "Add New Bank Account"}</div>
                            <button style={s.closeBtn} onClick={closeBankModal}>✕</button>
                        </div>

                        {bankErr && <div style={{ ...s.alert, ...s.alertErr, margin: "0 0 14px" }}>{bankErr}</div>}

                        <form onSubmit={handleBankSave} style={{ display: "grid", gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
                            <div style={s.field}>
                                <label style={s.label}>Bank Name</label>
                                <input style={s.input} placeholder="e.g. HDFC Bank" value={bankForm.bankName}
                                    onChange={e => setBankForm({ ...bankForm, bankName: e.target.value })} />
                            </div>

                            <div style={s.field}>
                                <label style={s.label}>Account Holder Name *</label>
                                <input style={s.input} placeholder="e.g. MySun Enterprises" value={bankForm.accountHolderName}
                                    onChange={e => setBankForm({ ...bankForm, accountHolderName: e.target.value })} required />
                            </div>

                            <div style={s.field}>
                                <label style={s.label}>Account Number *</label>
                                <input style={s.input} placeholder="e.g. 50100012345678" value={bankForm.accountNumber}
                                    onChange={e => setBankForm({ ...bankForm, accountNumber: e.target.value })} required />
                            </div>

                            <div style={s.field}>
                                <label style={s.label}>IFSC Code *</label>
                                <input style={s.input} placeholder="e.g. HDFC0001234" value={bankForm.ifscCode}
                                    onChange={e => setBankForm({ ...bankForm, ifscCode: e.target.value.toUpperCase() })} required />
                            </div>

                            <div style={s.field}>
                                <label style={s.label}>Branch Name</label>
                                <input style={s.input} placeholder="e.g. Madhapur" value={bankForm.branchName}
                                    onChange={e => setBankForm({ ...bankForm, branchName: e.target.value })} />
                            </div>

                            <div style={s.field}>
                                <label style={s.label}>Account Type</label>
                                <select style={s.input} value={bankForm.accountType} onChange={e => setBankForm({ ...bankForm, accountType: e.target.value })}>
                                    <option value="CURRENT">CURRENT</option>
                                    <option value="SAVINGS">SAVINGS</option>
                                    <option value="OD">OVERDRAFT (OD)</option>
                                    <option value="NRE">NRE</option>
                                    <option value="NRO">NRO</option>
                                </select>
                            </div>

                            <div style={{ ...s.field, gridColumn: "1 / -1" }}>
                                <label style={s.label}>Status</label>
                                <div style={{ display: "flex", gap: 10 }}>
                                    {[true, false].map(v => (
                                        <button key={String(v)} type="button" onClick={() => setBankForm({ ...bankForm, isActive: v })}
                                            style={{ ...s.toggleBtn, background: bankForm.isActive === v ? (v ? "#166534" : "#991b1b") : "#f1f5f9", color: bankForm.isActive === v ? "#fff" : "#555", border: bankForm.isActive === v ? "none" : "1px solid #ddd" }}>
                                            {v ? "Active" : "Inactive"}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div style={{ gridColumn: "1 / -1", display: "flex", gap: 10 }}>
                                <button type="submit" disabled={savingBank} style={{ ...s.primaryBtn, opacity: savingBank ? 0.7 : 1, flex: 1 }}>
                                    {savingBank ? <LogoSpinner size="sm" inline={true} label="Saving..." /> : bankEditId ? "Update Bank" : "Add Bank Account"}
                                </button>
                                <button type="button" style={s.outlineBtn} onClick={closeBankModal}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

/* ─── Styles ─── */
const s = withAdminTheme({
    page: { padding: 24, minHeight: "100vh", background: "#f4f6f8", fontFamily: "Segoe UI, Inter, system-ui, Arial" },
    header: { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 24 },
    h1: { fontSize: 22, fontWeight: 950, color: "#111" },
    sub: { fontSize: 13, color: "#666", marginTop: 4 },

    section: { background: "#fff", borderRadius: 16, padding: 22, boxShadow: "0 2px 12px rgba(0,0,0,0.06)", border: "1px solid rgba(0,0,0,0.06)" },
    sectionHead: { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 18 },
    sectionTitle: { fontSize: 17, fontWeight: 950, color: "#0f172a" },
    sectionSub: { fontSize: 12, color: "#94a3b8", marginTop: 2 },

    cardGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 },
    card: { background: "#fff", padding: 18, borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" },
    badge: { fontSize: 10, fontWeight: 900, padding: "4px 10px", borderRadius: 99, letterSpacing: "0.5px", whiteSpace: "nowrap" },

    field: { display: "flex", flexDirection: "column", gap: 5 },
    label: { fontSize: 11, fontWeight: 800, color: "#475569", textTransform: "uppercase", letterSpacing: "0.5px" },
    input: { padding: "10px 12px", borderRadius: 9, border: "1px solid #d1d5db", outline: "none", fontWeight: 600, fontSize: 13, width: "100%", boxSizing: "border-box", background: "#fff" },

    alert: { padding: 12, borderRadius: 10, fontWeight: 900, marginBottom: 16, border: "1px solid" },
    alertOk: { background: "#ecfff1", borderColor: "#b9f6c7", color: "#0f7a2f" },
    alertErr: { background: "#fff0f0", borderColor: "#ffd2d2", color: "#b00020" },

    outlineBtn: { padding: "10px 16px", borderRadius: 10, border: "1px solid #ddd", background: "#fff", cursor: "pointer", fontWeight: 900, color: "#111", whiteSpace: "nowrap" },
    primaryBtn: { padding: "11px 20px", borderRadius: 10, border: "none", background: "#0f172a", color: "#fff", cursor: "pointer", fontWeight: 950, fontSize: 14 },
    addBtn: { padding: "9px 18px", borderRadius: 10, border: "none", background: "#0f172a", color: "#fff", cursor: "pointer", fontWeight: 900, fontSize: 13 },
    editBtn: { padding: "7px 14px", borderRadius: 8, border: "1px solid #bfdbfe", background: "#eff6ff", color: "#1d4ed8", cursor: "pointer", fontSize: 12, fontWeight: 800 },
    actionBtn: { padding: "7px 14px", borderRadius: 8, border: "1px solid #ddd", background: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 800 },
    toggleBtn: { padding: "9px 18px", borderRadius: 9, cursor: "pointer", fontWeight: 800, fontSize: 13 },

    loadBox: { padding: 40, textAlign: "center", color: "#555", fontWeight: 700 },
    emptyBox: { padding: 40, textAlign: "center", color: "#94a3b8", background: "#f8fafc", borderRadius: 12, border: "2px dashed #cbd5e1", marginTop: 4 },
    spinner: { width: 16, height: 16, borderRadius: "50%", border: "2px solid #cbd5e1", borderTopColor: "#111", animation: "spin .7s linear infinite", display: "inline-block", marginRight: 8 },

    /* Modal */
    overlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", backdropFilter: "blur(3px)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 },
    modalBox: { background: "#fff", borderRadius: 18, padding: 28, width: "100%", maxWidth: 560, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.25)", animation: "fadeIn 0.18s ease" },
    modalHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
    closeBtn: { width: 32, height: 32, borderRadius: "50%", border: "1px solid #e2e8f0", background: "#f8fafc", cursor: "pointer", fontWeight: 900, fontSize: 14, display: "grid", placeItems: "center" },
});
