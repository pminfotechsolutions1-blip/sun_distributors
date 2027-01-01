import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import { BASE_URL } from "../API/Constants";
import LogoSpinner from "../components/LogoSpinner";
import SpotWithdrawModal from "../components/SpotWithdrawModal";


/* Convert relative API image paths to full URLs */
const getApiImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const base = BASE_URL || axiosInstance?.defaults?.baseURL || "";
  const origin = base.replace(/\/$/, ""); // remove trailing slash
  return path.startsWith("/") ? `${origin}${path}` : `${origin}/${path}`;
};

/* Same support number shown in the navbar & footer */
const SUPPORT_NUMBER = "9182729720";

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

/* Format joining date (e.g. 12 Sep 2026) */
const fmtJoinDate = (iso) => {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(iso);
  }
};

/* Transaction Badge & Classification for colorful presentation */
const getTransactionBadge = (tx, remark = "") => {
  const rLower = String(remark || "").toLowerCase();
  const tUpper = String(tx?.type || "").toUpperCase();

  // 1. Level Commissions (e.g. Level 1, Level 2, Level 3, Level 4...)
  const lvlMatch = remark.match(/Level\s*(\d+)/i);
  if (lvlMatch) {
    const lvl = lvlMatch[1];
    const lvlConfigs = {
      "1": { bg: "linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)", text: "#1d4ed8", border: "#93c5fd", icon: "", label: "Level 1" },
      "2": { bg: "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)", text: "#15803d", border: "#86efac", icon: "", label: "Level 2" },
      "3": { bg: "linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%)", text: "#7e22ce", border: "#d8b4fe", icon: "", label: "Level 3" },
      "4": { bg: "linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)", text: "#be123c", border: "#fda4af", icon: "", label: "Level 4" },
      "5": { bg: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)", text: "#b45309", border: "#fcd34d", icon: "", label: "Level 5" },
    };
    return {
      ...(lvlConfigs[lvl] || {
        bg: "linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)",
        text: "#334155",
        border: "#cbd5e1",
        icon: "",
        label: `Level ${lvl}`,
      }),
      isCredit: true,
    };
  }

  // 2. Direct Referral / Spot Bonus
  if (rLower.includes("referral") || rLower.includes("spot") || rLower.includes("sponsor")) {
    return {
      bg: "linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)",
      text: "#e11d48",
      border: "#fecdd3",
      icon: "",
      label: "Referral Bonus",
      isCredit: true,
    };
  }

  // 3. Daily ROI / Returns
  if (rLower.includes("roi") || rLower.includes("daily return") || tUpper.includes("ROI")) {
    return {
      bg: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)",
      text: "#d97706",
      border: "#fde68a",
      icon: "",
      label: "Daily ROI",
      isCredit: true,
    };
  }

  // 4. Withdrawal
  if (tUpper === "WITHDRAWAL" || rLower.includes("withdraw")) {
    return {
      bg: "linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)",
      text: "#dc2626",
      border: "#fecaca",
      icon: "",
      label: "Withdrawal",
      isCredit: false,
    };
  }

  // 5. Deposit / Topup
  if (tUpper === "DEPOSIT" || rLower.includes("deposit")) {
    return {
      bg: "linear-gradient(135deg, #eff6ff 0%, #e0f2fe 100%)",
      text: "#0284c7",
      border: "#bae6fd",
      icon: "",
      label: "Deposit",
      isCredit: true,
    };
  }

  // 6. Default Transaction
  return {
    bg: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)",
    text: "#475569",
    border: "#e2e8f0",
    icon: "",
    label: tx?.type || "Transaction",
    isCredit: true,
  };
};

/* Render styled description with highlighted Member ID (SDXXXXXX) */
const renderStyledRemark = (remark) => {
  if (!remark || remark === "-") return <span style={{ color: "#94a3b8" }}>-</span>;

  // Split and style Member IDs like (SD123456)
  const parts = [];
  const sdRegex = /\((SD[A-Za-z0-9]+)\)/g;
  let lastIndex = 0;
  let match;

  while ((match = sdRegex.exec(remark)) !== null) {
    if (match.index > lastIndex) {
      parts.push(remark.substring(lastIndex, match.index));
    }
    const code = match[1];
    parts.push(
      <span
        key={match.index}
        style={{
          background: "linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)",
          color: "#0369a1",
          border: "1px solid #7dd3fc",
          padding: "1px 7px",
          borderRadius: 6,
          fontWeight: 850,
          fontSize: 11,
          letterSpacing: "0.5px",
          margin: "0 4px",
          display: "inline-block",
        }}
      >
        {code}
      </span>
    );
    lastIndex = sdRegex.lastIndex;
  }

  if (lastIndex < remark.length) {
    parts.push(remark.substring(lastIndex));
  }

  return (
    <span style={{ fontSize: 13, color: "#1e293b", fontWeight: 650, lineHeight: 1.45 }}>
      {parts.length > 0 ? parts : remark}
    </span>
  );
};

/* Render formatted Date & Time column with clock icon */
const renderDateTime = (iso) => {
  if (!iso) return <span style={{ color: "#94a3b8" }}>-</span>;
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return <span style={{ fontWeight: 750, color: "#334155" }}>{String(iso)}</span>;
    const dateStr = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    const timeStr = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });

    return (
      <div style={{ display: "inline-flex", flexDirection: "column", gap: 3 }}>
        <span style={{ fontWeight: 850, color: "#0f172a", fontSize: 13 }}>
          {dateStr}
        </span>
        <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
          {timeStr}
        </span>
      </div>
    );
  } catch {
    return <span style={{ fontWeight: 750, color: "#334155" }}>{String(iso)}</span>;
  }
};

/* Format ordinal suffixes: 1st, 2nd, 3rd, 10th, 25th, etc. */
const getOrdinal = (n) => {
  const num = Number(n);
  if (!num) return String(n || "");
  const s = ["th", "st", "nd", "rd"];
  const v = num % 100;
  return num + (s[(v - 20) % 10] || s[v] || s[0]);
};

/* Calculate whether today is a scheduled payout day and what the next opening date is */
const getPayoutScheduleInfo = (day1 = 10, day2 = 25) => {
  const d1 = Number(day1) || 10;
  const d2 = Number(day2) || 25;
  const validDays = Array.from(new Set([d1, d2])).sort((a, b) => a - b);

  const now = new Date();
  const currentDay = now.getDate();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const isTodayAllowed = validDays.includes(currentDay);

  let targetDate = null;
  let nextDayNum = null;

  for (const d of validDays) {
    if (d > currentDay) {
      targetDate = new Date(currentYear, currentMonth, d);
      nextDayNum = d;
      break;
    }
  }

  if (!targetDate) {
    // Falls into the next month
    targetDate = new Date(currentYear, currentMonth + 1, validDays[0]);
    nextDayNum = validDays[0];
  }

  const msDiff = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate()).getTime() - new Date(currentYear, currentMonth, currentDay).getTime();
  const daysRemaining = Math.max(0, Math.round(msDiff / (1000 * 60 * 60 * 24)));

  const formattedNextDate = targetDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return {
    isTodayAllowed,
    currentDay,
    validDays,
    day1: d1,
    day2: d2,
    nextDate: formattedNextDate,
    nextDayNum,
    daysRemaining,
  };
};

export default function InvestmentPlan() {
  const navigate = useNavigate();
  const location = useLocation();

  // Tab State
  const queryTab = new URLSearchParams(location.search).get("tab") || "wallet";
  const [activeTab, setActiveTab] = useState(queryTab);

  // Sync activeTab if location search query changes
  useEffect(() => {
    const t = new URLSearchParams(location.search).get("tab");
    if (t && ["wallet", "bank", "withdraw", "deposit", "tree", "referral"].includes(t)) {
      setActiveTab(t);
    }
  }, [location.search]);

  // Wallet Data State
  const [loadingWallet, setLoadingWallet] = useState(true);
  const [walletErr, setWalletErr] = useState("");
  const [userData, setUserData] = useState(null);
  const [investment, setInvestment] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [txnPage, setTxnPage] = useState(1);
  const [txnTotalPages, setTxnTotalPages] = useState(1);
  const [loadingTxns, setLoadingTxns] = useState(false);

  // Deposit Request State
  const [depositAmount, setDepositAmount] = useState(50000);
  const [depositPaymode, setDepositPaymode] = useState("UPI");
  const [depositTxnId, setDepositTxnId] = useState("");
  const [depositUpiId, setDepositUpiId] = useState("");
  const [depositBankName, setDepositBankName] = useState("");
  const [depositAccountNumber, setDepositAccountNumber] = useState("");
  const [depositIfscCode, setDepositIfscCode] = useState("");
  const [depositProofFile, setDepositProofFile] = useState(null);
  const [depositProofPreview, setDepositProofPreview] = useState("");
  const [submittingDeposit, setSubmittingDeposit] = useState(false);
  const [depositErr, setDepositErr] = useState("");
  const [depositMsg, setDepositMsg] = useState("");

  // My Deposit Requests List State
  const [myDeposits, setMyDeposits] = useState([]);
  const [loadingMyDeposits, setLoadingMyDeposits] = useState(false);
  const [myDepositsErr, setMyDepositsErr] = useState("");
  const [previewDepositProof, setPreviewDepositProof] = useState(null);

  // Bank Details State
  const [loadingBank, setLoadingBank] = useState(false);
  const [bankErr, setBankErr] = useState("");
  const [bankMsg, setBankMsg] = useState("");
  const [bankDetails, setBankDetails] = useState({
    accountNumber: "",
    ifscCode: "",
    accountHolderName: "",
    bankName: "",
    branchName: "",
  });
  const [savedBankInfo, setSavedBankInfo] = useState(null);
  const [savingBank, setSavingBank] = useState(false);

  // Withdraw Request State
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [requestingWithdraw, setRequestingWithdraw] = useState(false);
  const [withdrawErr, setWithdrawErr] = useState("");
  const [withdrawMsg, setWithdrawMsg] = useState("");

  // Referral (SPOT) balance withdraw — allowed any day, from the Referral Balance card
  const [spotModalOpen, setSpotModalOpen] = useState(false);

  // Dynamic Admin Investment Settings State (Payout Days, Min Withdrawal, etc.)
  const [investmentSettings, setInvestmentSettings] = useState(() => {
    try {
      const cached = localStorage.getItem("investment_settings");
      if (cached) return JSON.parse(cached);
    } catch { }
    return {
      payoutTransferDay1: 10,
      payoutTransferDay2: 25,
      minWithdrawalAmount: 2500,
      roiPercent: 5,
    };
  });
  const [loadingSettings, setLoadingSettings] = useState(false);

  // Investment Tree State
  const [loadingTree, setLoadingTree] = useState(false);
  const [treeErr, setTreeErr] = useState("");
  const [treeData, setTreeData] = useState(null);
  const [treeSearch, setTreeSearch] = useState("");
  const [treeCollapsed, setTreeCollapsed] = useState({});
  const [treeViewMode, setTreeViewMode] = useState("tree"); // "tree" (referral connections) | "level" (flat breakdown)

  // Referral Link State
  const [referralLinkInfo, setReferralLinkInfo] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Admin Payment Details State (for Deposit tab)
  const [adminUpiDetails, setAdminUpiDetails] = useState(null);
  const [adminBankDetails, setAdminBankDetails] = useState(null);
  const [loadingAdminPayment, setLoadingAdminPayment] = useState(false);
  const [copiedAdminField, setCopiedAdminField] = useState("");

  const token = localStorage.getItem("token") || localStorage.getItem("accessToken") || localStorage.getItem("jwt") || "";

  // Compute live payout schedule info based on dynamic settings
  const payoutInfo = getPayoutScheduleInfo(
    investmentSettings?.payoutTransferDay1,
    investmentSettings?.payoutTransferDay2
  );
  const isWithdrawalOpen = payoutInfo.isTodayAllowed;
  const minWithdrawalAmount = Number(investmentSettings?.minWithdrawalAmount ?? 2500);

  useEffect(() => {
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }
    fetchUserProfile();
    fetchMyWallet();
    fetchBankDetails();
    fetchReferralLink();
    fetchMyDeposits();
    fetchAdminPaymentDetails();
    fetchInvestmentSettings();

    // Listen to admin updates in real-time
    const handleSettingsUpdate = (e) => {
      if (e?.detail) {
        setInvestmentSettings((prev) => ({ ...prev, ...e.detail }));
      } else {
        try {
          const cached = localStorage.getItem("investment_settings");
          if (cached) setInvestmentSettings(JSON.parse(cached));
        } catch { }
      }
    };

    window.addEventListener("investment_settings_updated", handleSettingsUpdate);
    window.addEventListener("storage", handleSettingsUpdate);
    return () => {
      window.removeEventListener("investment_settings_updated", handleSettingsUpdate);
      window.removeEventListener("storage", handleSettingsUpdate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  /* API -3: Fetch User Profile from /api/users/me */
  const fetchUserProfile = async () => {
    try {
      const res = await axiosInstance.get("/api/users/me");
      const d = res?.data;
      const u = d?.user || (d && typeof d === "object" && (d.createdAt || d.id || d.userID) ? d : null) || d;
      if (u) {
        setUserData((prev) => {
          const merged = { ...prev, ...u };
          try {
            const currentLocal = JSON.parse(localStorage.getItem("user") || "{}");
            localStorage.setItem("user", JSON.stringify({ ...currentLocal, ...u }));
          } catch { }
          return merged;
        });
      }
    } catch (e) {
      console.log("GET /api/users/me note:", e);
    }
  };

  /* API -2: Fetch Investment Settings (Payout Transfer Days, Min Withdrawal Amount) */
  const fetchInvestmentSettings = async () => {
    try {
      setLoadingSettings(true);
      const t = localStorage.getItem("token") || localStorage.getItem("accessToken") || localStorage.getItem("jwt");
      const headers = t ? { Authorization: `Bearer ${t}` } : {};
      const res = await fetch(`${BASE_URL}api/investment/admin/settings`, { headers });
      if (res.ok) {
        const data = await res.json();
        const s = data?.settings || data;
        if (s) {
          const loaded = {
            payoutTransferDay1: Number(s.payoutTransferDay1 ?? 10),
            payoutTransferDay2: Number(s.payoutTransferDay2 ?? 25),
            minWithdrawalAmount: Number(s.minWithdrawalAmount ?? 2500),
            roiPercent: Number(s.roiPercent ?? 5),
          };
          setInvestmentSettings(loaded);
          try {
            localStorage.setItem("investment_settings", JSON.stringify(loaded));
          } catch { }
        }
      }
    } catch (e) {
      console.log("fetchInvestmentSettings note:", e);
    } finally {
      setLoadingSettings(false);
    }
  };

  /* API -1: Fetch Admin UPI & Bank Details for Deposit */
  const fetchAdminPaymentDetails = async () => {
    try {
      setLoadingAdminPayment(true);
      const [upiRes, bankRes] = await Promise.allSettled([
        axiosInstance.get("/api/admin-upi"),
        axiosInstance.get("/api/admin-bank"),
      ]);
      if (upiRes.status === "fulfilled") {
        const d = upiRes.value?.data;
        // Handle array | { upiDetails:[...] } | { data:[...] } | single object
        const list = Array.isArray(d) ? d
          : Array.isArray(d?.upiDetails) ? d.upiDetails
            : Array.isArray(d?.upiDetail) ? d.upiDetail
              : Array.isArray(d?.data) ? d.data
                : d && typeof d === "object" ? [d]
                  : [];
        const upi = list.find(u => u.isActive !== false) || list[0];
        if (upi) setAdminUpiDetails(upi);
      }
      if (bankRes.status === "fulfilled") {
        const d = bankRes.value?.data;
        // Handle array | { bankDetails:[...] } | { data:[...] } | single object
        const list = Array.isArray(d) ? d
          : Array.isArray(d?.bankDetails) ? d.bankDetails
            : Array.isArray(d?.bankDetail) ? d.bankDetail
              : Array.isArray(d?.data) ? d.data
                : d && typeof d === "object" ? [d]
                  : [];
        const bank = list.find(b => b.isActive !== false) || list[0];
        if (bank) setAdminBankDetails(bank);
      }
    } catch (e) {
      console.log("fetchAdminPaymentDetails note:", e);
    } finally {
      setLoadingAdminPayment(false);
    }
  };

  const copyToClipboard = (text, key) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedAdminField(key);
      setTimeout(() => setCopiedAdminField(""), 2000);
    });
  };

  /* API 0: Fetch Referral Link Info */
  const fetchReferralLink = async () => {
    try {
      const res = await axiosInstance.get("/api/investment/referral-link");
      const data = res?.data;
      if (Array.isArray(data) && data[0]) {
        setReferralLinkInfo(data[0]);
      } else if (data && data.url) {
        setReferralLinkInfo(data);
      }
    } catch (e) {
      console.log("GET /api/investment/referral-link note:", e);
    }
  };

  const getReferralUrl = () => {
    if (referralLinkInfo?.url) return referralLinkInfo.url;
    const refCode = userData?.userID || userData?.referralCode || userData?.id || "";
    const origin = window?.location?.origin || "https://mysun.in";
    return `${origin}/investment-register?ref=${refCode}`;
  };

  const getSponsorCode = () => {
    return String(userData?.userID || userData?.referralCode || userData?.id || "");
  };

  const copyReferral = (text, key) => {
    if (!text) return;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedLink(key);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const shareOnWhatsApp = () => {
    const link = getReferralUrl();
    const code = getSponsorCode();
    const userName = userData?.name ? ` by *${userData.name}*` : "";
    const waText = encodeURIComponent(
      `*SUN DISTRIBUTORS INVESTMENT PROGRAM* \n\n` +
      `Hello! You have been invited${userName} to join SUN Distributors.\n\n` +
      `*Earn Daily ROI & 4-Level Team Commissions!*\n` +
      `*Sponsor / Referral Code:* *${code}*\n\n` +
      `*Click here to Register Now:*\n${link}\n\n` +
      `Join today and start building your financial growth! `
    );
    window.open(`https://wa.me/?text=${waText}`, "_blank");
  };

  useEffect(() => {
    if (activeTab === "tree" && !treeData) {
      fetchInvestmentTree();
    }
    if (activeTab === "deposit") {
      fetchMyDeposits();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  /* API Deposit 1: Fetch My Deposit Requests */
  const fetchMyDeposits = async () => {
    try {
      setLoadingMyDeposits(true);
      setMyDepositsErr("");
      const res = await axiosInstance.get("/api/deposits/my-requests");
      const data = res?.data;
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.deposits)
          ? data.deposits
          : Array.isArray(data?.data)
            ? data.data
            : [];
      setMyDeposits(list);
    } catch (e) {
      console.error("GET /api/deposits/my-requests error:", e);
      setMyDepositsErr(
        e?.response?.data?.msg ||
        e?.response?.data?.message ||
        "Failed to fetch your deposit requests."
      );
    } finally {
      setLoadingMyDeposits(false);
    }
  };

  /* API Deposit 2: Submit Deposit Request */
  const handleDepositSubmit = async (e) => {
    if (e) e.preventDefault();
    setDepositErr("");
    setDepositMsg("");

    const amt = Number(depositAmount);
    if (!amt || amt <= 0) {
      setDepositErr("Please enter a valid positive deposit amount.");
      return;
    }

    try {
      setSubmittingDeposit(true);

      const formData = new FormData();
      formData.append("amount", amt);
      formData.append("paymode", depositPaymode);

      if (depositTxnId.trim()) formData.append("transactionId", depositTxnId.trim());

      if (depositPaymode === "UPI" && depositUpiId.trim()) {
        formData.append("upiId", depositUpiId.trim());
      } else if (depositPaymode === "BANK") {
        if (depositBankName.trim()) formData.append("bankName", depositBankName.trim());
        if (depositAccountNumber.trim()) formData.append("accountNumber", depositAccountNumber.trim());
        if (depositIfscCode.trim()) formData.append("ifscCode", depositIfscCode.trim());
      }

      if (depositProofFile) {
        formData.append("proofPic", depositProofFile);
      }

      const res = await axiosInstance.post("/api/deposits", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const data = res?.data;
      if (data?.success || res?.status === 200 || res?.status === 201) {
        setDepositMsg(
          data?.msg ||
          data?.message ||
          `Deposit request of ₹${amt.toLocaleString("en-IN")} submitted successfully!`
        );
        // Reset inputs
        setDepositTxnId("");
        setDepositUpiId("");
        setDepositBankName("");
        setDepositAccountNumber("");
        setDepositIfscCode("");
        setDepositProofFile(null);
        setDepositProofPreview("");

        fetchMyDeposits();
      } else {
        setDepositErr(data?.msg || data?.message || "Failed to submit deposit request.");
      }
    } catch (e) {
      console.error("POST /api/deposits error:", e);
      setDepositErr(
        e?.response?.data?.msg ||
        e?.response?.data?.message ||
        "Failed to submit deposit request. Please try again."
      );
    } finally {
      setSubmittingDeposit(false);
    }
  };

  /* API 1: Fetch My Investment Wallet */
  const fetchMyWallet = async () => {
    try {
      setLoadingWallet(true);
      setWalletErr("");

      const res = await axiosInstance.get("/api/investment/my-wallet");
      const data = res?.data || {};

      if (data?.success || res?.status === 200) {
        const localUser = JSON.parse(localStorage.getItem("user") || "{}");
        const apiUser = data?.user || {};

        const mergedUser = {
          ...localUser,
          ...apiUser,
          status: apiUser.status || localUser.status || (apiUser.isActive === false || localUser.isActive === false ? "INACTIVE" : "ACTIVE"),
        };


        setUserData((prev) => ({ ...prev, ...mergedUser }));
        setInvestment(data?.investment || null);

        // /admin/settings is admin-only, so users get the admin-configured min withdrawal from my-wallet
        const walletMin = data?.investment?.minWithdrawalAmount;
        if (walletMin != null && Number.isFinite(Number(walletMin))) {
          setInvestmentSettings((prev) => {
            const next = { ...prev, minWithdrawalAmount: Number(walletMin) };
            try {
              localStorage.setItem("investment_settings", JSON.stringify(next));
            } catch { }
            return next;
          });
        }
        // Transactions are fetched separately via fetchMyTransactions
      } else {
        setWalletErr(data?.msg || "Failed to load investment details");
      }
    } catch (e) {
      console.error("GET /api/investment/my-wallet error:", e);
      setWalletErr(
        e?.response?.data?.msg ||
        e?.response?.data?.message ||
        "Unable to fetch investment wallet."
      );
    } finally {
      setLoadingWallet(false);
    }
  };

  const fetchMyTransactions = async (page = 1) => {
    try {
      setLoadingTxns(true);
      const res = await axiosInstance.get(`/api/investment/my-transactions?page=${page}&limit=10`);
      const data = res?.data || {};

      if (data?.success || res?.status === 200) {
        setTransactions(Array.isArray(data?.transactions) ? data.transactions : Array.isArray(data?.data) ? data.data : []);
        setTxnTotalPages(data?.totalPages || 1);
        setTxnPage(page);
      }
    } catch (e) {
      console.error("fetchMyTransactions error:", e);
    } finally {
      setLoadingTxns(false);
    }
  };

  useEffect(() => {
    if (activeTab === "wallet") {
      fetchMyTransactions(txnPage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [txnPage, activeTab]);

  const getUserStatusStr = () => {
    const localUser = JSON.parse(localStorage.getItem("user") || "{}");
    const raw = String(
      userData?.status ||
      localUser?.status ||
      (userData?.isActive === false || localUser?.isActive === false ? "INACTIVE" : "") ||
      investment?.status ||
      "ACTIVE"
    ).toUpperCase();

    if (
      raw === "INACTIVE" ||
      userData?.status === "INACTIVE" ||
      localUser?.status === "INACTIVE" ||
      userData?.isActive === false ||
      localUser?.isActive === false
    ) {
      return "INACTIVE";
    }
    return raw;
  };

  /* API 2: Bank Details GET & POST */
  const fetchBankDetails = async () => {
    try {
      setLoadingBank(true);
      setBankErr("");
      const res = await axiosInstance.get("/api/investment/bank-details");
      const data = res?.data || {};

      const info = data?.bankDetails || data?.details || (data?.success ? data : null);
      if (info && (info.accountNumber || info.id)) {
        setSavedBankInfo(info);
        setBankDetails({
          accountNumber: info.accountNumber || "",
          ifscCode: info.ifscCode || info.ifsc || "",
          accountHolderName: info.accountHolderName || "",
          bankName: info.bankName || "",
          branchName: info.branchName || "",
        });
      }
    } catch (e) {
      console.log("GET /api/investment/bank-details note:", e);
    } finally {
      setLoadingBank(false);
    }
  };

  const handleSaveBankDetails = async (e) => {
    e.preventDefault();
    if (!bankDetails.accountNumber || !bankDetails.ifscCode || !bankDetails.accountHolderName) {
      setBankErr("Please fill in Account Number, IFSC Code, and Account Holder Name.");
      return;
    }

    try {
      setSavingBank(true);
      setBankErr("");
      setBankMsg("");

      const res = await axiosInstance.post("/api/investment/bank-details", bankDetails);
      const data = res?.data || {};

      if (data?.success || res?.status === 200 || res?.status === 201) {
        setBankMsg(data?.msg || "Investment bank details saved successfully!");
        if (data?.bankDetails) {
          setSavedBankInfo(data.bankDetails);
        }
      } else {
        setBankErr(data?.msg || "Failed to save bank details.");
      }
    } catch (e) {
      console.error("POST /api/investment/bank-details error:", e);
      setBankErr(
        e?.response?.data?.msg ||
        e?.response?.data?.message ||
        "Failed to save bank details."
      );
    } finally {
      setSavingBank(false);
    }
  };

  /* API 3: Withdraw Request POST */
  const handleWithdrawRequest = async (e) => {
    e.preventDefault();

    const minAmt = minWithdrawalAmount;
    const amt = Number(withdrawAmount);
    if (!amt || amt <= 0) {
      setWithdrawErr("Please enter a valid positive withdrawal amount.");
      return;
    }

    if (amt < minAmt) {
      setWithdrawErr(`Minimum withdrawal amount is ${money(minAmt)}.`);
      return;
    }

    const avail = Number(investment?.availableBalance || 0);
    if (amt > avail) {
      setWithdrawErr(`Requested amount (${money(amt)}) exceeds your available balance (${money(avail)}).`);
      return;
    }

    // Proactive check: Check if user has added bank details before submitting
    const hasBank = !!(savedBankInfo?.accountNumber || bankDetails?.accountNumber);
    if (!hasBank) {
      setWithdrawErr("Please upload/save your Bank Details first before submitting a withdrawal request.");
      return;
    }

    try {
      setRequestingWithdraw(true);
      setWithdrawErr("");
      setWithdrawMsg("");

      const res = await axiosInstance.post("/api/investment/withdraw/request", { amount: amt, walletType: "MAIN" });
      const data = res?.data || {};

      if (data?.success || res?.status === 200 || res?.status === 201) {
        setWithdrawMsg(
          data?.msg ||
          `Withdrawal request of ${money(amt)} submitted successfully! It will be processed and settled on the scheduled payout date (${payoutInfo.nextDate}).`
        );
        setWithdrawAmount("");
        fetchMyWallet(); // refresh wallet balances
      } else {
        let msg = data?.msg || data?.message || "Failed to submit withdrawal request.";
        if (typeof msg === "string" && (msg.toLowerCase().includes("bank details") || msg.toLowerCase().includes("bank-details"))) {
          msg = "Please upload/save your Bank Details first before submitting a withdrawal request.";
        }
        setWithdrawErr(msg);
      }
    } catch (e) {
      console.error("POST /api/investment/withdraw/request error:", e);
      let msg =
        e?.response?.data?.msg ||
        e?.response?.data?.message ||
        "Failed to submit withdrawal request.";
      if (typeof msg === "string" && (msg.toLowerCase().includes("bank details") || msg.toLowerCase().includes("bank-details"))) {
        msg = "Please upload/save your Bank Details first before submitting a withdrawal request.";
      }
      setWithdrawErr(msg);
    } finally {
      setRequestingWithdraw(false);
    }
  };

  /* API 4: Fetch Investment Referral Tree */
  const fetchInvestmentTree = async () => {
    try {
      setLoadingTree(true);
      setTreeErr("");
      const res = await axiosInstance.get("/api/investment/tree");
      const data = res?.data || {};

      if (data?.success || res?.status === 200) {
        setTreeData(data);
      } else {
        setTreeErr(data?.msg || "Failed to load investment tree.");
      }
    } catch (e) {
      console.error("GET /api/investment/tree error:", e);
      setTreeErr(
        e?.response?.data?.msg ||
        e?.response?.data?.message ||
        "Failed to load investment referral tree."
      );
    } finally {
      setLoadingTree(false);
    }
  };

  const toggleTreeCollapse = (uid) => {
    setTreeCollapsed((prev) => ({ ...prev, [uid]: !prev[uid] }));
  };

  // Comprehensive Investment Tree Renderer supporting both hierarchical connected tree and level-wise view
  const renderInvestmentTreeContent = (data) => {
    if (!data) return <div style={styles.emptyBox}>No tree data loaded.</div>;

    const summary = data?.summary || null;
    const rawTree = data?.tree || data?.root || data?.user || data;

    const levelKeys = (rawTree && typeof rawTree === "object" && !Array.isArray(rawTree))
      ? Object.keys(rawTree).filter((k) => k.startsWith("level")).sort()
      : [];

    let totalDownlines = summary?.totalDownlines ?? 0;
    let totalActiveInv = summary?.totalActiveInvestment ?? 0;
    let totalInvested = summary?.totalInvested ?? 0;

    if (!summary && levelKeys.length > 0) {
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

    // Build or retrieve nested tree with parent -> referrals hierarchy
    const nestedTreeData = (() => {
      if (Array.isArray(data?.nestedTree) && data.nestedTree.length > 0) {
        return data.nestedTree;
      }
      if (!rawTree || typeof rawTree !== "object") return [];
      const l1 = Array.isArray(rawTree.level1) ? JSON.parse(JSON.stringify(rawTree.level1)) : [];
      const l2 = Array.isArray(rawTree.level2) ? JSON.parse(JSON.stringify(rawTree.level2)) : [];
      const l3 = Array.isArray(rawTree.level3) ? JSON.parse(JSON.stringify(rawTree.level3)) : [];
      const l4 = Array.isArray(rawTree.level4) ? JSON.parse(JSON.stringify(rawTree.level4)) : [];

      const attach = (parents, children) => {
        parents.forEach((p) => {
          p.referrals = p.referrals || [];
          const pid = p.id;
          const pCode = p.userID || p.referralCode;
          children.forEach((c) => {
            const sid = c.sponsorId || c.sponsor?.id || c.referredBy?.id;
            const scode = c.sponsor?.userID || c.referredBy?.userID;
            if ((sid && sid === pid) || (scode && scode === pCode)) {
              if (!p.referrals.some((r) => r.id === c.id)) {
                p.referrals.push(c);
              }
            }
          });
        });
      };

      attach(l3, l4);
      attach(l2, l3);
      attach(l1, l2);
      return l1;
    })();

    // Search filter helper for tree
    const filterTreeNodes = (nodes, qStr) => {
      if (!qStr) return nodes;
      const q = qStr.toLowerCase().trim();
      const checkNode = (n) => {
        const name = (n.name || "").toLowerCase();
        const uid = String(n.userID || n.id || "").toLowerCase();
        const selfMatch = name.includes(q) || uid.includes(q);
        const children = Array.isArray(n.referrals) ? n.referrals : [];
        const filteredChildren = checkList(children);
        if (selfMatch || filteredChildren.length > 0) {
          return { ...n, referrals: filteredChildren };
        }
        return null;
      };
      const checkList = (list) => list.map(checkNode).filter(Boolean);
      return checkList(nodes);
    };

    const rootUser = userData || data?.user || data?.rootUser || null;
    const q = (treeSearch || "").toLowerCase().trim();
    const displayedNestedList = filterTreeNodes(nestedTreeData, treeSearch);

    // Recursive connected tree renderer with branch connector lines
    const renderConnectedTreeNode = (node, depth = 0, parentName = "") => {
      if (!node) return null;
      const name = node.name || `User ${node.userID || node.id || ""}`;
      const uid = node.userID || node.id || "";
      const invObj = node.Investment || node.investment || {};
      const activeInv = Number(invObj.activeInvestment || node.activeInvestment || 0);
      const totalInv = Number(invObj.totalInvested || node.totalInvested || 0);
      const status = invObj.status || node.status || "ACTIVE";
      const referrals = Array.isArray(node.referrals) ? node.referrals : [];
      const hasReferrals = referrals.length > 0;
      const nodeKey = `tree_node_${node.id || uid}`;
      const isExpanded = !!treeCollapsed[nodeKey];

      const lvlColors = [
        { bg: "#eff6ff", text: "#1d4ed8", border: "#bfdbfe" }, // Level 1
        { bg: "#f0fdf4", text: "#15803d", border: "#bbf7d0" }, // Level 2
        { bg: "#faf5ff", text: "#7e22ce", border: "#e9d5ff" }, // Level 3
        { bg: "#fff7ed", text: "#c2410c", border: "#ffedd5" }, // Level 4
        { bg: "#fdf2f8", text: "#be185d", border: "#fbcfe8" }, // Level 5+
      ];
      const lvlCol = lvlColors[depth] || lvlColors[4];

      return (
        <div key={node.id || uid || Math.random()} style={{ position: "relative", width: "100%" }}>
          {/* Member Card - Ultra Compact */}
          <div
            className="tree-node-card-responsive"
            style={{
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderLeft: depth === 0 ? "3px solid #2563eb" : depth === 1 ? "3px solid #16a34a" : depth === 2 ? "3px solid #9333ea" : "3px solid #ea580c",
              borderRadius: 6,
              padding: "5px 8px",
              boxShadow: "0 1px 2px rgba(15, 23, 42, 0.03)",
              display: "flex",
              flexDirection: "column",
              gap: 4,
            }}
          >
            {/* Top Row: Avatar, Name, ID, Level badge, Referrals Button */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 5, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    background: depth === 0 ? "linear-gradient(135deg, #1e3a8a, #2563eb)" : "linear-gradient(135deg, #0f172a, #334155)",
                    color: "#fff",
                    display: "grid",
                    placeItems: "center",
                    fontWeight: 950,
                    fontSize: 10,
                    flexShrink: 0,
                  }}
                >
                  {(name || "U")[0].toUpperCase()}
                </div>

                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 950, fontSize: 12, color: "#0f172a", textTransform: "uppercase" }}>
                      {name}
                    </span>
                    <span style={{ background: "#dbeafe", color: "#1e40af", padding: "1px 5px", borderRadius: 4, fontSize: 9, fontWeight: 900 }}>
                      ID: {uid}
                    </span>
                    <span style={{ background: lvlCol.bg, color: lvlCol.text, border: `1px solid ${lvlCol.border}`, padding: "1px 5px", borderRadius: 4, fontSize: 8.5, fontWeight: 900 }}>
                      Level {depth + 1}
                    </span>
                  </div>
                </div>
              </div>

              {/* Direct Referrals Pill & Expand Button */}
              {hasReferrals ? (
                <button
                  type="button"
                  onClick={() => toggleTreeCollapse(nodeKey)}
                  style={{
                    background: isExpanded ? "#f1f5f9" : "#eff6ff",
                    border: isExpanded ? "1px solid #cbd5e1" : "1px solid #bfdbfe",
                    color: isExpanded ? "#334155" : "#1d4ed8",
                    padding: "2px 7px",
                    borderRadius: 4,
                    cursor: "pointer",
                    fontSize: 10,
                    fontWeight: 800,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 3,
                  }}
                >
                  <span>{referrals.length} {referrals.length === 1 ? "Referral" : "Referrals"}</span>
                  <span style={{ fontSize: 8.5 }}>{isExpanded ? "▲ Hide" : "▼ Show"}</span>
                </button>
              ) : (
                <span style={{ fontSize: 9.5, color: "#94a3b8", fontWeight: 700, padding: "1px 5px", background: "#f8fafc", borderRadius: 4 }}>
                  0 Referrals
                </span>
              )}
            </div>

            {/* Bottom Row: Invested Amount (Ultra-compact Strip) */}
            <div
              style={{
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: 4,
                padding: "2px 6px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ fontSize: 9, fontWeight: 800, color: "#15803d", textTransform: "uppercase" }}>
                  Invested:
                </span>
                <span style={{ fontSize: 11.5, fontWeight: 950, color: "#166534" }}>
                  {money(activeInv || totalInv)}
                </span>
              </div>
              {parentName && depth > 0 && (
                <span style={{ fontSize: 9, color: "#64748b" }}>
                  Referred by: <b style={{ color: "#334155" }}>{parentName}</b>
                </span>
              )}
            </div>
          </div>

          {/* Connected Tree Lines & Branch Section Below Member - Collapsed by default */}
          {hasReferrals && isExpanded && (
            <div
              className="tree-branch-line-container"
              style={{
                position: "relative",
                marginLeft: 12,
                paddingLeft: 10,
                borderLeft: "2px solid #2563eb",
                marginTop: 4,
                marginBottom: 6,
                display: "flex",
                flexDirection: "column",
                gap: 5,
              }}
            >
              {/* Header label showing who referred whom */}
              <div style={{ fontSize: 10, fontWeight: 800, color: "#2563eb", marginTop: 1, display: "flex", alignItems: "center", gap: 3 }}>
                <span>↳</span> Referred by <b>{name}</b> ({referrals.length}):
              </div>

              {referrals.map((childNode) => (
                <div key={childNode.id || childNode.userID || Math.random()} style={{ position: "relative", width: "100%" }}>
                  {/* Horizontal branch elbow line */}
                  <div
                    style={{
                      position: "absolute",
                      left: -10,
                      top: 15,
                      width: 10,
                      height: 2,
                      background: "#2563eb",
                    }}
                  />
                  {renderConnectedTreeNode(childNode, depth + 1, name)}
                </div>
              ))}
            </div>
          )}
        </div>
      );
    };

    return (
      <div>
        {/* Root User (You) Header Card */}
        {rootUser && (
          <div style={{ background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)", color: "#fff", padding: "16px 20px", borderRadius: 14, marginBottom: 20, display: "flex", alignItems: "center", gap: 14, boxShadow: "0 4px 12px rgba(15,23,42,0.12)" }}>
            <div style={{ width: 48, height: 48, borderRadius: "50%", background: "#eab308", color: "#0f172a", display: "grid", placeItems: "center", fontWeight: 950, fontSize: 20, flexShrink: 0 }}>
              {(rootUser.name || "U")[0].toUpperCase()}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontWeight: 950, fontSize: 17, color: "#ffffff", textTransform: "uppercase" }}>{(rootUser.name || `User ${rootUser.userID || rootUser.id}`).toUpperCase()}</span>
                <span style={{ background: "rgba(255,255,255,0.2)", color: "#e2e8f0", padding: "2px 10px", borderRadius: 6, fontSize: 12, fontWeight: 900 }}>
                  ID: {rootUser.userID || rootUser.id}
                </span>
                <span style={{ background: "#dcfce7", color: "#166534", padding: "2px 10px", borderRadius: 6, fontSize: 11, fontWeight: 900 }}>
                  You (Root Account)
                </span>
              </div>
              <div style={{ fontSize: 13, color: "#86efac", marginTop: 6, fontWeight: 800 }}>
                Active Capital: {money(investment?.activeInvestment ?? 0)}
              </div>
            </div>
          </div>
        )}

        {/* Summary Cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginBottom: 20 }}>
          <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 14, padding: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 900, color: "#64748b", textTransform: "uppercase" }}>Total Downline Team</div>
            <div style={{ fontSize: 24, fontWeight: 950, color: "#0f172a", marginTop: 4 }}>{totalDownlines} Members</div>
            <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }} className="mobile-hide-text">Direct & network team count</div>
          </div>

          <div style={{ background: "#f0fdf4", border: "1px solid #b9f6c7", borderRadius: 14, padding: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 900, color: "#166534", textTransform: "uppercase" }}>Network Active Capital</div>
            <div style={{ fontSize: 24, fontWeight: 950, color: "#166534", marginTop: 4 }}>{money(totalActiveInv)}</div>
            <div style={{ fontSize: 11, color: "#15803d", marginTop: 2 }} className="mobile-hide-text">Currently active generating returns</div>
          </div>

          <div style={{ background: "#faf5ff", border: "1px solid #e9d5ff", borderRadius: 14, padding: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 900, color: "#6b21a8", textTransform: "uppercase" }}>Total Invested Capital</div>
            <div style={{ fontSize: 24, fontWeight: 950, color: "#6b21a8", marginTop: 4 }}>{money(totalInvested)}</div>
            <div style={{ fontSize: 11, color: "#7e22ce", marginTop: 2 }} className="mobile-hide-text">Lifetime network capital sum</div>
          </div>
        </div>

        {/* Level Breakdown Summary Pills */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 16, background: "#fff", padding: 14, borderRadius: 12, border: "1px solid #e2e8f0" }}>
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
                  background: count > 0 ? "#e0f2fe" : "#f1f5f9",
                  color: count > 0 ? "#0369a1" : "#64748b",
                  border: `1px solid ${count > 0 ? "#bae6fd" : "#cbd5e1"}`,
                }}
              >
                Level {lvlNum}: <b>{count}</b> {count === 1 ? "member" : "members"}
              </span>
            );
          })}
        </div>

        {/* View Mode Switcher */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", gap: 6, background: "#f1f5f9", padding: 4, borderRadius: 10, border: "1px solid #e2e8f0" }}>
            <button
              type="button"
              onClick={() => setTreeViewMode("tree")}
              style={{
                padding: "7px 16px",
                borderRadius: 8,
                border: "none",
                cursor: "pointer",
                fontSize: 12.5,
                fontWeight: 800,
                background: treeViewMode === "tree" ? "#0f172a" : "transparent",
                color: treeViewMode === "tree" ? "#ffffff" : "#475569",
                boxShadow: treeViewMode === "tree" ? "0 2px 6px rgba(0,0,0,0.15)" : "none",
                transition: "all 0.15s ease",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              Referral Flow (Lines)
            </button>
            <button
              type="button"
              onClick={() => setTreeViewMode("level")}
              style={{
                padding: "7px 16px",
                borderRadius: 8,
                border: "none",
                cursor: "pointer",
                fontSize: 12.5,
                fontWeight: 800,
                background: treeViewMode === "level" ? "#0f172a" : "transparent",
                color: treeViewMode === "level" ? "#ffffff" : "#475569",
                boxShadow: treeViewMode === "level" ? "0 2px 6px rgba(0,0,0,0.15)" : "none",
                transition: "all 0.15s ease",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              Level Breakdown
            </button>
          </div>

          <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>
            {treeViewMode === "tree"
              ? "Showing who referred whom with branch lines"
              : "Showing members grouped by level"}
          </div>
        </div>

        {/* Search Filter Box */}
        <div style={{ marginBottom: 20 }}>
          <input
            type="text"
            placeholder="Search downlines by Name or User ID (e.g. SD888914)..."
            value={treeSearch}
            onChange={(e) => setTreeSearch(e.target.value)}
            style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: "1px solid #cbd5e1", fontSize: 14, outline: "none", fontWeight: 600, boxSizing: "border-box" }}
          />
        </div>

        {/* ── MODE 1: HIERARCHICAL CONNECTED TREE WITH BRANCH LINES ── */}
        {treeViewMode === "tree" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {displayedNestedList.length === 0 ? (
              <div style={{ padding: 20, textAlign: "center", color: "#64748b", fontWeight: 700, fontSize: 12.5, background: "#fff", borderRadius: 10, border: "1px solid #e2e8f0" }}>
                {treeSearch ? `No downline members matched your search "${treeSearch}".` : "No downline members found."}
              </div>
            ) : (
              displayedNestedList.map((node) => renderConnectedTreeNode(node, 0, rootUser?.name || "Sun Distributors"))
            )}
          </div>
        )}

        {/* ── MODE 2: FLAT LEVEL-WISE BREAKDOWN ── */}
        {treeViewMode === "level" && (
          <div style={{ display: "grid", gap: 16 }}>
            {levelKeys.map((lvlKey) => {
              const rawList = Array.isArray(rawTree[lvlKey]) ? rawTree[lvlKey] : [];
              const filteredList = rawList.filter((m) => {
                if (!q) return true;
                const name = (m.name || "").toLowerCase();
                const uid = (m.userID || String(m.id || "")).toLowerCase();
                return name.includes(q) || uid.includes(q);
              });

              const lvlNum = lvlKey.replace("level", "");
              const isCollapsed = !!treeCollapsed[lvlKey];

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
                    borderRadius: 12,
                    overflow: "hidden",
                    boxShadow: "0 1px 4px rgba(0,0,0,0.03)",
                  }}
                >
                  {/* Level Header */}
                  <div
                    style={{
                      background: lvlNum === "1" ? "#0f172a" : lvlNum === "2" ? "#1e293b" : "#334155",
                      color: "#ffffff",
                      padding: "10px 14px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 8,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      
                      <span style={{ fontWeight: 950, fontSize: 14 }}>Level {lvlNum} Downline Members</span>
                      <span style={{ background: "rgba(255,255,255,0.2)", padding: "1px 8px", borderRadius: 999, fontSize: 11, fontWeight: 900 }}>
                        {rawList.length} {rawList.length === 1 ? "Member" : "Members"}
                      </span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 12, fontWeight: 800, color: "#86efac" }}>
                        Active Capital: {money(lvlActiveCapital)}
                      </span>
                      {rawList.length > 0 && (
                        <button
                          type="button"
                          onClick={() => toggleTreeCollapse(lvlKey)}
                          style={{
                            background: "rgba(255,255,255,0.15)",
                            border: "1px solid rgba(255,255,255,0.3)",
                            color: "#fff",
                            padding: "3px 10px",
                            borderRadius: 6,
                            cursor: "pointer",
                            fontSize: 11,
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
                    <div style={{ padding: 12 }}>
                      {rawList.length === 0 ? (
                        <div style={{ padding: 16, textAlign: "center", color: "#94a3b8", fontWeight: 700, fontSize: 12 }}>
                          No downline team members in Level {lvlNum} yet.
                        </div>
                      ) : filteredList.length === 0 ? (
                        <div style={{ padding: 16, textAlign: "center", color: "#64748b", fontWeight: 700, fontSize: 12 }}>
                          No Level {lvlNum} members matched your filter query "{treeSearch}".
                        </div>
                      ) : (
                        <div className="tree-grid-mobile" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 10 }}>
                          {filteredList.map((m) => {
                            const invObj = m.Investment || m.investment || {};
                            const activeInv = Number(invObj.activeInvestment || m.activeInvestment || 0);
                            const totalInv = Number(invObj.totalInvested || m.totalInvested || 0);
                            const sponsorName = m.referredBy?.name || m.sponsor?.name || "";

                            return (
                              <div
                                key={m.id || m.userID || Math.random()}
                                className="tree-member-card-mobile"
                                style={{
                                  background: "#ffffff",
                                  border: "1px solid #e2e8f0",
                                  borderRadius: 8,
                                  padding: "6px 9px",
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: 4,
                                  boxShadow: "0 1px 3px rgba(15, 23, 42, 0.03)",
                                }}
                              >
                                {/* Avatar, Name, ID */}
                                <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                                  <div
                                    style={{
                                      width: 24,
                                      height: 24,
                                      borderRadius: "50%",
                                      background: "linear-gradient(135deg, #0f172a 0%, #2563eb 100%)",
                                      color: "#fff",
                                      display: "grid",
                                      placeItems: "center",
                                      fontWeight: 950,
                                      fontSize: 11,
                                      flexShrink: 0,
                                    }}
                                  >
                                    {(m.name || "U")[0].toUpperCase()}
                                  </div>

                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div
                                      style={{
                                        fontWeight: 950,
                                        fontSize: 12,
                                        color: "#0f172a",
                                        textTransform: "uppercase",
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                        whiteSpace: "nowrap",
                                      }}
                                      title={m.name}
                                    >
                                      {m.name || `User ${m.userID || m.id}`}
                                    </div>
                                    <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 1, flexWrap: "wrap" }}>
                                      <span style={{ background: "#dbeafe", color: "#1e40af", padding: "1px 5px", borderRadius: 3, fontSize: 9, fontWeight: 900 }}>
                                        ID: {m.userID || m.id}
                                      </span>
                                      {sponsorName && (
                                        <span style={{ fontSize: 9, color: "#64748b" }}>
                                          Referred by: <b style={{ color: "#334155" }}>{sponsorName}</b>
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* Invested Amount Strip */}
                                <div
                                  style={{
                                    background: "#f0fdf4",
                                    border: "1px solid #bbf7d0",
                                    borderRadius: 4,
                                    padding: "2px 6px",
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                  }}
                                >
                                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                    <span style={{ fontSize: 9, fontWeight: 800, color: "#15803d", textTransform: "uppercase" }}>
                                      Invested:
                                    </span>
                                    <span style={{ fontSize: 11.5, fontWeight: 950, color: "#166534" }}>
                                      {money(activeInv || totalInv)}
                                    </span>
                                  </div>
                                  {totalInv > activeInv && activeInv > 0 && (
                                    <div style={{ textAlign: "right", fontSize: 9, color: "#64748b" }}>
                                      Total: <b style={{ color: "#0f172a" }}>{money(totalInv)}</b>
                                    </div>
                                  )}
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
        )}
      </div>
    );
  };

  const isUserActive = getUserStatusStr() === "ACTIVE";

  return (
    <div style={styles.page}>
      <style>{cssRules}</style>

      {/* Referral (SPOT) Withdraw popup */}
      <SpotWithdrawModal
        open={spotModalOpen}
        balance={investment?.spotBalance}
        hasBank={!!(savedBankInfo?.accountNumber || bankDetails?.accountNumber)}
        onClose={() => setSpotModalOpen(false)}
        onSuccess={fetchMyWallet}
        onGoToBank={() => { setSpotModalOpen(false); setActiveTab("bank"); navigate("/InvestmentPlan?tab=bank"); }}
      />

      <div style={styles.container}>
        {/* User Profile Header Card */}
        {userData && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 10 }}>
            <div style={styles.userCard} className="user-card-mobile">
              <div style={styles.userAvatar} className="mobile-hide-icon">
                {(userData.name || "U")[0].toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={styles.userNameRow}>
                  <span style={styles.userName}>{(userData.name || "").toUpperCase()}</span>
                  <span style={styles.userIDBadge}>ID: {userData.userID || userData.id}</span>
                </div>

                {/* 2nd Line: Active Badge + Joining Date */}
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
                  {(() => {
                    const statusStr = getUserStatusStr();
                    const isInactive = statusStr === "INACTIVE";
                    const isActive = statusStr === "ACTIVE";

                    return (
                      <span
                        style={{
                          ...styles.statusBadge,
                          background: isActive ? "rgba(34, 197, 94, 0.25)" : isInactive ? "rgba(239, 68, 68, 0.25)" : "rgba(245, 158, 11, 0.25)",
                          color: isActive ? "#86efac" : isInactive ? "#fca5a5" : "#fde047",
                          borderColor: isActive ? "rgba(74, 222, 128, 0.6)" : isInactive ? "rgba(248, 113, 113, 0.6)" : "rgba(251, 191, 36, 0.6)",
                        }}
                      >
                        ● {statusStr}
                      </span>
                    );
                  })()}

                  {/* Joining Date displayed right next to Active badge */}
                  {(() => {
                    const rawDate = userData?.createdAt || userData?.joiningDate || userData?.joinDate || userData?.created_at || investment?.createdAt;
                    if (!rawDate) return null;
                    return (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          background: "rgba(255, 255, 255, 0.16)",
                          border: "1px solid rgba(255, 255, 255, 0.28)",
                          color: "#ffffff",
                          padding: "3px 10px",
                          borderRadius: 999,
                          fontSize: 12,
                          fontWeight: 800,
                          backdropFilter: "blur(4px)",
                          letterSpacing: "0.2px",
                        }}
                      >
                        
                        <span>Joining Date: {fmtJoinDate(rawDate)}</span>
                      </span>
                    );
                  })()}
                </div>

                {/* 3rd Line: Sponsor ID & Quick Referral Actions (Compact Side-by-side Copy Code & WhatsApp Share) */}
                {isUserActive && (
                  <div
                    className="hero-ref-bar"
                    style={{
                      marginTop: 10,
                      background: "rgba(0, 15, 40, 0.55)",
                      border: "1px solid rgba(255, 255, 255, 0.22)",
                      borderRadius: 10,
                      padding: "8px 10px",
                      backdropFilter: "blur(6px)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                    }}
                  >
                    {/* Top Row: Referral Code Label + Badge */}
                    <div
                      className="hero-ref-code-row"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        
                        <span style={{ fontSize: 11, fontWeight: 900, color: "rgba(255, 255, 255, 0.85)", textTransform: "uppercase", letterSpacing: "0.4px" }}>
                          REFERRAL CODE:
                        </span>
                      </div>
                      <span style={{
                        fontSize: 13,
                        fontWeight: 950,
                        color: "#fef08a",
                        background: "rgba(255, 255, 255, 0.15)",
                        border: "1px solid rgba(254, 240, 138, 0.4)",
                        padding: "2px 8px",
                        borderRadius: 6,
                        letterSpacing: "0.8px",
                        fontFamily: "monospace",
                      }}>
                        {getSponsorCode()}
                      </span>
                    </div>

                    {/* Bottom Row: Copy Code & Share on WhatsApp (Compact & side-by-side) */}
                    <div
                      className="hero-ref-btn-row"
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: 6,
                        width: "100%",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => copyReferral(getSponsorCode(), "top-code")}
                        title="Copy Referral Code"
                        style={{
                          background: copiedLink === "top-code" ? "#166534" : "rgba(255, 255, 255, 0.16)",
                          color: "#ffffff",
                          border: "1px solid rgba(255, 255, 255, 0.25)",
                          padding: "5px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 850,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 5,
                          transition: "all 0.15s ease",
                          width: "100%",
                          boxSizing: "border-box",
                          whiteSpace: "nowrap",
                          height: 30,
                        }}
                      >
                        
                        <span>{copiedLink === "top-code" ? "Copied!" : "Copy Code"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={shareOnWhatsApp}
                        title="Share on WhatsApp"
                        style={{
                          background: "linear-gradient(135deg, #25D366 0%, #128C7E 100%)",
                          color: "#ffffff",
                          border: "none",
                          padding: "5px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 900,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 5,
                          boxShadow: "0 2px 6px rgba(37, 211, 102, 0.35)",
                          transition: "all 0.15s ease",
                          width: "100%",
                          boxSizing: "border-box",
                          whiteSpace: "nowrap",
                          height: 30,
                        }}
                      >
                        <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" style={{ flexShrink: 0 }}>
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
                        </svg>
                        
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div style={styles.tabBar} className="tab-bar-mobile no-wrap">
          {/* 1. Wallet & Stats */}
          <button
            style={{ ...styles.tabBtn, ...(activeTab === "wallet" ? styles.tabBtnActive : {}) }}
            className={`tab-btn-mobile ${activeTab === "wallet" ? "is-active" : ""}`}
            onClick={() => { setActiveTab("wallet"); navigate("/InvestmentPlan?tab=wallet"); }}
          >
            Wallet & Stats
          </button>

          {/* 2. Investment Tree */}
          <button
            style={{ ...styles.tabBtn, ...(activeTab === "tree" ? styles.tabBtnActive : {}) }}
            className={`tab-btn-mobile ${activeTab === "tree" ? "is-active" : ""}`}
            onClick={() => { setActiveTab("tree"); navigate("/InvestmentPlan?tab=tree"); }}
          >
            Investment Tree
          </button>

          {/* 3. Deposit Funds */}
          <button
            style={{ ...styles.tabBtn, ...(activeTab === "deposit" ? styles.tabBtnActive : {}) }}
            className={`tab-btn-mobile ${activeTab === "deposit" ? "is-active" : ""}`}
            onClick={() => { setActiveTab("deposit"); navigate("/InvestmentPlan?tab=deposit"); }}
          >
            Deposit Funds
          </button>

          {/* 4. Request Withdrawal */}
          <button
            style={{ ...styles.tabBtn, ...(activeTab === "withdraw" ? styles.tabBtnActive : {}) }}
            className={`tab-btn-mobile ${activeTab === "withdraw" ? "is-active" : ""}`}
            onClick={() => { setActiveTab("withdraw"); navigate("/InvestmentPlan?tab=withdraw"); }}
          >
            Request Withdrawal
          </button>

          {/* 5. Bank Details */}
          <button
            style={{ ...styles.tabBtn, ...(activeTab === "bank" ? styles.tabBtnActive : {}) }}
            className={`tab-btn-mobile ${activeTab === "bank" ? "is-active" : ""}`}
            onClick={() => { setActiveTab("bank"); navigate("/InvestmentPlan?tab=bank"); }}
          >
            Bank Details
          </button>

          {/* 6. Referral Link */}
          <button
            style={{ ...styles.tabBtn, ...(activeTab === "referral" ? styles.tabBtnActive : {}) }}
            className={`tab-btn-mobile ${activeTab === "referral" ? "is-active" : ""}`}
            onClick={() => { setActiveTab("referral"); navigate("/InvestmentPlan?tab=referral"); }}
          >
            Referral Link
          </button>
        </div>

        {/* TAB 1: WALLET & STATS */}
        {activeTab === "wallet" && (
          <div>
            {loadingWallet && (
              <div style={styles.cardInfo}>
                <LogoSpinner size="md" inline /> Loading Investment Wallet...
              </div>
            )}

            {walletErr && <div style={{ ...styles.cardInfo, ...styles.cardErr }}>{walletErr}</div>}

            {!loadingWallet && !walletErr && investment && (
              <div className="inv-grid">
                {/* Total Invested 
                <div style={{ ...styles.invCard, ...styles.cardTotalInvested }} className="inv-card-mobile inv-card-colored card-total-invested total-invested-hero">
                  <div style={styles.invCardHeader}>
                    
                    <span style={styles.invBadge} className="stat-badge hero-badge">TOTAL</span>
                  </div>
                  <div style={styles.invLabel} className="stat-label hero-label">Total Invested</div>
                  <div style={{ ...styles.invVal, color: "#ffffff" }} className="stat-val hero-val">{money(investment.totalInvested)}</div>
                  <div style={styles.invSub} className="stat-sub mobile-hide-text">Lifetime total capital invested</div>
                </div>
                */}

                {/* Active Investment */}
                <div style={{ ...styles.invCard, ...styles.cardActiveInvestment }} className="inv-card-mobile inv-card-colored card-active-inv">
                  <div style={styles.invCardHeader}>
                    
                    {(() => {
                      const st = getUserStatusStr();
                      return (
                        <span style={styles.invBadge} className="stat-badge">
                          ● {st}
                        </span>
                      );
                    })()}
                  </div>
                  <div style={styles.invLabel} className="stat-label">Active Investment</div>
                  <div style={{ ...styles.invVal, color: "#ffffff" }} className="stat-val">{money(investment.activeInvestment)}</div>
                  <div style={styles.invSub} className="stat-sub mobile-hide-text">Currently active generating returns</div>
                </div>

                {/* Est. Monthly ROI 
                <div style={{ ...styles.invCard, ...styles.cardMonthlyRoi }} className="inv-card-mobile inv-card-colored card-monthly-roi">
                  <div style={styles.invCardHeader}>
                    
                    <span style={styles.invBadge} className="stat-badge">MONTHLY ROI</span>
                  </div>
                  <div style={styles.invLabel} className="stat-label">  ROI</div>
                  <div style={{ ...styles.invVal, color: "#ffffff" }} className="stat-val">{money(investment.monthlyEstRoi)}</div>
                  <div style={styles.invSub} className="stat-sub mobile-hide-text">Estimated monthly return</div>
                </div>
*/}
                {/* Available Balance */}
                <div style={{ ...styles.invCard, ...styles.cardAvailableBalance, cursor: "pointer" }} className="inv-card-mobile inv-card-colored card-available-bal" onClick={() => navigate("/available-balance-history")} title="View available balance history">
                  <div style={styles.invCardHeader}>
                    
                    <span style={styles.invBadge} className="stat-badge">AVAILABLE</span>
                  </div>
                  <div style={styles.invLabel} className="stat-label">Available Balance</div>
                  <div style={{ ...styles.invVal, color: "#ffffff" }} className="stat-val">{money(investment.availableBalance)}</div>
                  <div style={styles.invSub} className="stat-sub mobile-hide-text">Ready for withdrawal</div>
                </div>

                {/* ROI Balance */}
                <div style={{ ...styles.invCard, ...styles.cardRoiBalance, cursor: "pointer" }} className="inv-card-mobile inv-card-colored card-roi-bal" onClick={() => navigate("/roi-history")} title="View ROI transactions">
                  <div style={styles.invCardHeader}>
                    
                    <span style={styles.invBadge} className="stat-badge">ROI</span>
                  </div>
                  <div style={styles.invLabel} className="stat-label">ROI Balance</div>
                  <div style={{ ...styles.invVal, color: "#ffffff" }} className="stat-val">{money(investment.roiBalance)}</div>
                  <div style={styles.invSub} className="stat-sub mobile-hide-text">Earned return on investment</div>
                </div>

                {/* Incentive Balance (Formerly Commission) */}
                <div style={{ ...styles.invCard, ...styles.cardCommissionBalance, cursor: "pointer" }} className="inv-card-mobile inv-card-colored card-comm-bal" onClick={() => navigate("/level-incentives")} title="View level-wise incentives">
                  <div style={styles.invCardHeader}>
                    
                    <span style={styles.invBadge} className="stat-badge">INCENTIVE</span>
                  </div>
                  <div style={styles.invLabel} className="stat-label">Incentive Balance</div>
                  <div style={{ ...styles.invVal, color: "#ffffff" }} className="stat-val">{money(investment.commissionBalance)}</div>
                  <div style={styles.invSub} className="stat-sub mobile-hide-text">Direct & team level incentives</div>
                </div>

                {/* Referral Balance (Formerly Spot) */}
                <div style={{ ...styles.invCard, ...styles.cardSpotBalance, cursor: "pointer" }} className="inv-card-mobile inv-card-colored card-spot-bal" onClick={() => navigate("/referral-history")} title="View referral transactions">
                  <div style={styles.invCardHeader}>
                    
                    <span style={styles.invBadge} className="stat-badge">REFERRAL</span>
                  </div>
                  <div style={styles.invLabel} className="stat-label">Referral Balance</div>
                  <div style={{ ...styles.invVal, color: "#ffffff" }} className="stat-val">{money(investment.spotBalance)}</div>
                  <div style={styles.invSub} className="stat-sub mobile-hide-text">Direct referral bonus</div>
                  {Number(investment.spotBalance || 0) > 0 && (
                    <button
                      type="button"
                      style={styles.spotWithdrawBtn}
                      onClick={(e) => { e.stopPropagation(); setSpotModalOpen(true); }}
                    >
                      Withdraw
                    </button>
                  )}
                </div>

                {/* Total Withdrawn */}
                <div style={{ ...styles.invCard, ...styles.cardTotalWithdrawn, cursor: "pointer" }} className="inv-card-mobile inv-card-colored card-withdrawn" onClick={() => navigate("/withdrawal-history")} title="View withdrawal history">
                  <div style={styles.invCardHeader}>
                    
                    <span style={styles.invBadge} className="stat-badge">WITHDRAWN</span>
                  </div>
                  <div style={styles.invLabel} className="stat-label">Total Withdrawn</div>
                  <div style={{ ...styles.invVal, color: "#ffffff" }} className="stat-val">{money(investment.totalWithdrawn)}</div>
                  <div style={styles.invSub} className="stat-sub mobile-hide-text">Total earnings paid out</div>
                </div>
              </div>
            )}

            {/* Transactions Section */}
            <div style={{ marginTop: 28 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
                <h2 style={{ ...styles.sectionTitle, margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
                  
                  <span>Investment Transactions</span>
                  {loadingTxns && <span style={{ fontSize: 13, color: '#0284c7', fontWeight: 700 }}>Updating...</span>}
                </h2>
                {transactions.length > 0 && (
                  <span style={{ fontSize: 12, fontWeight: 850, color: "#004b93", background: "#e0f2fe", border: "1px solid #bae6fd", padding: "4px 12px", borderRadius: 999 }}>
                    Page {txnPage} of {txnTotalPages}
                  </span>
                )}
              </div>

              {transactions.length === 0 && !loadingTxns ? (
                <div style={{ ...styles.emptyBox, background: "#ffffff", borderRadius: 14, border: "1px solid #e2e8f0", padding: "36px 20px" }}>
                  
                  <div style={{ fontWeight: 800, color: "#475569", fontSize: 14 }}>No investment transactions recorded yet.</div>
                  <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>Your daily commission and ROI payouts will appear here automatically.</div>
                </div>
              ) : (
                <>
                  {/* Mobile swipe hint */}
                  <div
                    className="mobile-only-scroll-hint"
                    style={{
                      fontSize: 12,
                      color: "#0369a1",
                      fontWeight: 800,
                      marginBottom: 8,
                      display: "none",
                      alignItems: "center",
                      gap: 6,
                      background: "#f0f9ff",
                      padding: "7px 12px",
                      borderRadius: 8,
                      border: "1px solid #bae6fd",
                    }}
                  >
                    
                    <span>Swipe right to view Date & Time </span>
                  </div>

                  <div
                    className="table-responsive-container txn-table-card"
                    style={{
                      overflowX: "auto",
                      WebkitOverflowScrolling: "touch",
                      borderRadius: 14,
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      boxShadow: "0 8px 24px rgba(0, 75, 147, 0.08), 0 2px 6px rgba(0, 0, 0, 0.03)",
                      opacity: loadingTxns ? 0.6 : 1,
                      transition: "opacity 0.2s",
                      width: "100%",
                      maxWidth: "100%",
                    }}
                  >
                    <table style={{ ...styles.table, width: "max-content", minWidth: "100%", overflow: "visible" }}>
                      <thead>
                        <tr style={{ background: "linear-gradient(135deg, #002b54 0%, #004b93 50%, #0284c7 100%)" }}>
                          <th style={{ ...styles.th, background: "transparent", color: "#ffffff", padding: "14px 18px", fontSize: 12, fontWeight: 900, letterSpacing: "0.6px", textTransform: "uppercase", borderBottom: "none", minWidth: "140px", whiteSpace: "nowrap" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                              AMOUNT
                            </span>
                          </th>
                          <th style={{ ...styles.th, background: "transparent", color: "#ffffff", padding: "14px 18px", fontSize: 12, fontWeight: 900, letterSpacing: "0.6px", textTransform: "uppercase", borderBottom: "none", minWidth: "380px", whiteSpace: "nowrap" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                              DESCRIPTION & NOTE
                            </span>
                          </th>
                          <th style={{ ...styles.th, background: "transparent", color: "#ffffff", padding: "14px 18px", fontSize: 12, fontWeight: 900, letterSpacing: "0.6px", textTransform: "uppercase", borderBottom: "none", minWidth: "160px", whiteSpace: "nowrap" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                              DATE & TIME
                            </span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {transactions.map((tx, idx) => {
                          const remark = tx?.meta?.remark || tx?.description || "-";
                          const badge = getTransactionBadge(tx, remark);
                          const isWithdrawal = String(tx?.type).toUpperCase() === "WITHDRAWAL" || !badge.isCredit;

                          return (
                            <tr
                              key={tx.id || Math.random()}
                              className={`txn-table-row ${idx % 2 === 0 ? "txn-table-row-even" : "txn-table-row-odd"}`}
                              style={{
                                borderBottom: idx === transactions.length - 1 ? "none" : "1px solid #f1f5f9",
                                background: idx % 2 === 0 ? "#ffffff" : "#fbfcfe",
                              }}
                            >
                              {/* 1. Amount */}
                              <td style={{ ...styles.td, padding: "14px 18px", verticalAlign: "middle", whiteSpace: "nowrap", minWidth: "140px" }}>
                                <div
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 6,
                                    background: isWithdrawal
                                      ? "linear-gradient(135deg, #fff1f2 0%, #fee2e2 100%)"
                                      : "linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)",
                                    color: isWithdrawal ? "#b91c1c" : "#047857",
                                    border: `1px solid ${isWithdrawal ? "#fecaca" : "#a7f3d0"}`,
                                    padding: "6px 13px",
                                    borderRadius: 999,
                                    fontWeight: 950,
                                    fontSize: 14,
                                    boxShadow: isWithdrawal
                                      ? "0 2px 6px rgba(220, 38, 38, 0.08)"
                                      : "0 2px 6px rgba(16, 185, 129, 0.10)",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  
                                  <span>{isWithdrawal ? "- " : "+ "}{money(tx.amount)}</span>
                                </div>
                              </td>

                              {/* 2. Description & Note */}
                              <td style={{ ...styles.td, padding: "14px 18px", verticalAlign: "middle", whiteSpace: "nowrap", minWidth: "380px" }}>
                                <div style={{ display: "inline-flex", alignItems: "center", gap: 10, whiteSpace: "nowrap" }}>
                                  <span
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: 4,
                                      background: badge.bg,
                                      color: badge.text,
                                      border: `1px solid ${badge.border}`,
                                      fontSize: 11,
                                      fontWeight: 850,
                                      padding: "3px 8px",
                                      borderRadius: 6,
                                      textTransform: "uppercase",
                                      letterSpacing: "0.3px",
                                      flexShrink: 0,
                                      boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                                      whiteSpace: "nowrap",
                                    }}
                                  >
                                    
                                    <span>{badge.label}</span>
                                  </span>
                                  <span style={{ whiteSpace: "nowrap" }}>
                                    {renderStyledRemark(remark)}
                                  </span>
                                </div>
                              </td>

                              {/* 3. Date & Time */}
                              <td style={{ ...styles.td, padding: "14px 18px", verticalAlign: "middle", whiteSpace: "nowrap", minWidth: "160px" }}>
                                {renderDateTime(tx.createdAt)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination Controls */}
                  {txnTotalPages > 1 && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 18 }}>
                      <button
                        onClick={() => setTxnPage(p => Math.max(1, p - 1))}
                        disabled={txnPage <= 1 || loadingTxns}
                        style={{
                          padding: "8px 16px",
                          borderRadius: 10,
                          border: "1px solid #cbd5e1",
                          background: txnPage <= 1 ? "#f1f5f9" : "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
                          cursor: txnPage <= 1 ? "not-allowed" : "pointer",
                          fontSize: 13,
                          fontWeight: 800,
                          color: txnPage <= 1 ? "#94a3b8" : "#0f172a",
                          boxShadow: txnPage <= 1 ? "none" : "0 2px 6px rgba(0,0,0,0.06)",
                          transition: "all 0.15s ease",
                        }}
                      >
                        Previous
                      </button>
                      <span style={{ fontSize: 13, fontWeight: 900, color: "#004b93", background: "#f0f9ff", padding: "6px 14px", borderRadius: 8, border: "1px solid #bae6fd" }}>
                        Page {txnPage} of {txnTotalPages}
                      </span>
                      <button
                        onClick={() => setTxnPage(p => Math.min(txnTotalPages, p + 1))}
                        disabled={txnPage >= txnTotalPages || loadingTxns}
                        style={{
                          padding: "8px 16px",
                          borderRadius: 10,
                          border: "1px solid #cbd5e1",
                          background: txnPage >= txnTotalPages ? "#f1f5f9" : "linear-gradient(135deg, #004b93 0%, #0284c7 100%)",
                          cursor: txnPage >= txnTotalPages ? "not-allowed" : "pointer",
                          fontSize: 13,
                          fontWeight: 800,
                          color: txnPage >= txnTotalPages ? "#94a3b8" : "#ffffff",
                          boxShadow: txnPage >= txnTotalPages ? "none" : "0 4px 12px rgba(2, 132, 199, 0.3)",
                          transition: "all 0.15s ease",
                        }}
                      >
                        Next 
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: BANK DETAILS */}
        {activeTab === "bank" && (
          <div style={styles.cardSection}>
            <h2 style={styles.sectionTitle}>Investment Bank Account Details</h2>
            <p style={{ fontSize: 13, color: "#666", marginBottom: 16 }} className="mobile-hide-text">
              Update your bank details for withdrawal payouts
            </p>

            {loadingBank && (
              <div style={styles.cardInfo}><LogoSpinner size="md" inline /> Loading saved bank details...</div>
            )}
            {bankMsg && <div style={{ ...styles.cardInfo, ...styles.cardSuccessAlert }}>{bankMsg}</div>}
            {bankErr && <div style={{ ...styles.cardInfo, ...styles.cardErr }}>{bankErr}</div>}

            {savedBankInfo && savedBankInfo.isVerified && (
              <div style={styles.verifiedBanner}>
                Bank account is <b>Verified</b> for payout withdrawals.
              </div>
            )}

            <form onSubmit={handleSaveBankDetails} style={styles.formGrid} className="formGrid">
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Account Holder Name *</label>
                <input
                  style={styles.input}
                  value={bankDetails.accountHolderName}
                  onChange={(e) => setBankDetails({ ...bankDetails, accountHolderName: e.target.value })}
                  placeholder="e.g. John Doe"
                  required
                />
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>Account Number *</label>
                <input
                  style={styles.input}
                  value={bankDetails.accountNumber}
                  onChange={(e) => setBankDetails({ ...bankDetails, accountNumber: e.target.value })}
                  placeholder="e.g. 918237465012"
                  required
                />
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>IFSC Code *</label>
                <input
                  style={styles.input}
                  value={bankDetails.ifscCode}
                  onChange={(e) => setBankDetails({ ...bankDetails, ifscCode: e.target.value.toUpperCase() })}
                  placeholder="e.g. SBIN0001234"
                  required
                />
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>Bank Name</label>
                <input
                  style={styles.input}
                  value={bankDetails.bankName}
                  onChange={(e) => setBankDetails({ ...bankDetails, bankName: e.target.value })}
                  placeholder="e.g. State Bank of India"
                />
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>Branch Name</label>
                <input
                  style={styles.input}
                  value={bankDetails.branchName}
                  onChange={(e) => setBankDetails({ ...bankDetails, branchName: e.target.value })}
                  placeholder="e.g. Hyderabad Main"
                />
              </div>

              <div style={{ gridColumn: "1 / -1", marginTop: 10 }}>
                <button style={styles.submitBtn} type="submit" disabled={savingBank}>
                  {savingBank ? "Saving..." : <>Save Bank Details</>}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 3: REQUEST WITHDRAWAL */}
        {activeTab === "withdraw" && (
          <div style={styles.cardSection}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
              <div>
                <h2 style={styles.sectionTitle}>Request Investment Withdrawal</h2>
                <p style={{ fontSize: 13, color: "#666", marginTop: 2 }} className="mobile-hide-text">
                  Withdrawal requests can be submitted anytime. Payouts are settled on scheduled dates ({getOrdinal(payoutInfo.day1)} & {getOrdinal(payoutInfo.day2)})
                </p>
              </div>
              <button
                type="button"
                style={{
                  padding: "8px 14px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "#fff",
                  cursor: "pointer",
                  fontWeight: 800,
                  fontSize: 12,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6
                }}
                onClick={() => {
                  fetchInvestmentSettings();
                  fetchMyWallet();
                }}
                disabled={loadingSettings}
              >
                {loadingSettings ? <LogoSpinner size="sm" inline label="Syncing..." /> : "↺ Refresh Schedule"}
              </button>
            </div>

            {/* ===== Dynamic Scheduled Settlement Dates Banner ===== */}
            <div
              style={{
                background: "linear-gradient(135deg, #f0fdf4 0%, #e0f2fe 100%)",
                border: "1.5px solid #7dd3fc",
                borderRadius: 16,
                padding: "18px 20px",
                marginBottom: 20,
                boxShadow: "0 4px 16px rgba(2, 132, 199, 0.08)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 12,
                  marginBottom: 14,
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", gap: 12, maxWidth: 650 }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: "#e0f2fe",
                      border: "1px solid #bae6fd",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 22,
                      flexShrink: 0,
                    }}
                  >
                    
                  </div>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 950, color: "#0c4a6e" }}>
                      Scheduled Settlement Dates: {getOrdinal(payoutInfo.day1)} & {getOrdinal(payoutInfo.day2)}
                    </div>
                    <div style={{ fontSize: 13, color: "#0369a1", fontWeight: 600, marginTop: 3, lineHeight: 1.5 }}>
                      You can submit your withdrawal request <strong>anytime (on any date)</strong>. Withdrawals will be processed and settled into your bank account on scheduled dates: <strong>{getOrdinal(payoutInfo.day1)}</strong> and <strong>{getOrdinal(payoutInfo.day2)}</strong> of every month.
                    </div>
                  </div>
                </div>

                <span
                  style={{
                    background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
                    color: "#fff",
                    padding: "5px 14px",
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 900,
                    letterSpacing: "0.5px",
                    boxShadow: "0 2px 6px rgba(5,150,105,0.25)",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <span style={{ fontSize: 9 }}>●</span> REQUESTS ALWAYS OPEN
                </span>
              </div>

              {/* 3 Metric Pills */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: 12,
                  marginTop: 10,
                }}
              >
                <div
                  style={{
                    background: "#ffffff",
                    border: "1px solid #bae6fd",
                    borderRadius: 12,
                    padding: "12px 14px",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
                  }}
                >
                  
                  <div>
                    <div style={{ fontSize: 11, color: "#0369a1", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.4px" }}>
                      Next Settlement Date
                    </div>
                    <div style={{ fontSize: 14, color: "#0f172a", fontWeight: 950 }}>
                      {payoutInfo.isTodayAllowed ? `Today (${getOrdinal(payoutInfo.currentDay)})` : payoutInfo.nextDate}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    background: "#ffffff",
                    border: "1px solid #bae6fd",
                    borderRadius: 12,
                    padding: "12px 14px",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
                  }}
                >
                  
                  <div>
                    <div style={{ fontSize: 11, color: "#0369a1", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.4px" }}>
                      Settlement Timing
                    </div>
                    <div style={{ fontSize: 14, color: payoutInfo.isTodayAllowed ? "#166534" : "#d97706", fontWeight: 950 }}>
                      {payoutInfo.isTodayAllowed ? "Settling Today!" : `Settles in ${payoutInfo.daysRemaining} ${payoutInfo.daysRemaining === 1 ? "day" : "days"}`}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    background: "#ffffff",
                    border: "1px solid #bae6fd",
                    borderRadius: 12,
                    padding: "12px 14px",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
                  }}
                >
                  
                  <div>
                    <div style={{ fontSize: 11, color: "#0369a1", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.4px" }}>
                      Monthly Payout Cycle
                    </div>
                    <div style={{ fontSize: 14, color: "#0f172a", fontWeight: 950 }}>
                      {getOrdinal(payoutInfo.day1)} & {getOrdinal(payoutInfo.day2)} Every Month
                    </div>
                  </div>
                </div>
              </div>

              {/* Informational settlement notice pill */}
              <div
                style={{
                  marginTop: 14,
                  background: payoutInfo.isTodayAllowed ? "rgba(240, 253, 244, 0.95)" : "rgba(254, 249, 195, 0.6)",
                  border: payoutInfo.isTodayAllowed ? "1px solid #86efac" : "1px solid #fde047",
                  borderRadius: 10,
                  padding: "9px 14px",
                  fontSize: 12,
                  color: payoutInfo.isTodayAllowed ? "#166534" : "#854d0e",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                
                <span>
                  {payoutInfo.isTodayAllowed
                    ? `Today (${getOrdinal(payoutInfo.currentDay)}) is scheduled payout day! Requests placed or pending are being processed and settled today.`
                    : `You can place your withdrawal request now. Payout will be processed and settled into your account on the scheduled date: ${payoutInfo.nextDate}.`}
                </span>
              </div>
            </div>

            {investment && (
              <div style={styles.balanceHighlightCard}>
                <div>
                  <div style={{ fontSize: 12, color: "#555", fontWeight: 700 }}>Available Withdrawal Balance</div>
                  <div style={{ fontSize: 24, fontWeight: 950, color: "#166534" }}>{money(investment.availableBalance)}</div>
                </div>
                <div>
                  <button
                    type="button"
                    style={{
                      ...styles.smallOutlineBtn,
                      cursor: "pointer"
                    }}
                    onClick={() => {
                      setWithdrawAmount(String(investment.availableBalance || 0));
                    }}
                  >
                    Withdraw Full Balance
                  </button>
                </div>
              </div>
            )}

            {/* Bank Missing Notice */}
            {(!savedBankInfo?.accountNumber && !bankDetails?.accountNumber) && (
              <div
                style={{
                  background: "#fffbeb",
                  border: "1.5px solid #fcd34d",
                  borderRadius: 12,
                  padding: "12px 16px",
                  marginBottom: 16,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  
                  <div>
                    <div style={{ fontSize: 13, color: "#92400e", fontWeight: 900 }}>
                      Bank Details Not Saved Yet
                    </div>
                    <div style={{ fontSize: 12, color: "#b45309", fontWeight: 600, marginTop: 2 }}>
                      Please add your bank account details first before submitting a withdrawal request.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("bank")}
                  style={{
                    background: "linear-gradient(135deg, #d97706 0%, #b45309 100%)",
                    color: "#fff",
                    border: "none",
                    borderRadius: 8,
                    padding: "8px 14px",
                    fontWeight: 900,
                    fontSize: 12,
                    cursor: "pointer",
                    boxShadow: "0 2px 6px rgba(180,83,9,0.25)",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <span>Upload Bank Details →</span>
                </button>
              </div>
            )}

            {withdrawMsg && <div style={{ ...styles.cardInfo, ...styles.cardSuccessAlert }}>{withdrawMsg}</div>}

            {withdrawErr && (
              <div
                style={{
                  ...styles.cardInfo,
                  ...styles.cardErr,
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                  borderRadius: 12,
                  padding: "14px 16px",
                  border: "1.5px solid #fca5a5",
                  background: "#fef2f2",
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                  
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 900, color: "#991b1b", fontSize: 14 }}>
                      {withdrawErr}
                    </div>
                    {withdrawErr.toLowerCase().includes("bank details") && (
                      <div style={{ fontSize: 12, color: "#b91c1c", marginTop: 4, lineHeight: 1.45 }}>
                        Withdrawal payouts are transferred directly to your bank account. Please save your bank details first so admin can process your payout.
                      </div>
                    )}
                  </div>
                </div>

                {withdrawErr.toLowerCase().includes("bank details") && (
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 2 }}>
                    <button
                      type="button"
                      style={{
                        background: "linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)",
                        color: "#fff",
                        border: "none",
                        borderRadius: 8,
                        padding: "9px 16px",
                        fontWeight: 900,
                        fontSize: 12,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        boxShadow: "0 2px 6px rgba(185, 28, 28, 0.3)",
                      }}
                      onClick={() => {
                        setWithdrawErr("");
                        setActiveTab("bank");
                      }}
                    >
                      <span>Go to Bank Details Tab & Upload Now →</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleWithdrawRequest} style={{ maxWidth: 480, marginTop: 16 }}>
              <div style={styles.fieldGroup}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label style={styles.label}>Withdrawal Amount (₹) *</label>
                  <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>
                    Min: {money(minWithdrawalAmount)}
                  </span>
                </div>
                <input
                  style={{
                    ...styles.input,
                    fontSize: 18,
                    fontWeight: 900,
                    background: "#fff",
                    color: "#0f172a",
                    borderColor: "#cbd5e1",
                  }}
                  type="number"
                  step="0.01"
                  min="1"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder={`Enter amount (e.g. ${minWithdrawalAmount})`}
                  required
                />
              </div>

              <button
                style={{ ...styles.submitBtn, marginTop: 14, width: "100%" }}
                type="submit"
                disabled={requestingWithdraw}
              >
                {requestingWithdraw ? (
                  <LogoSpinner size="sm" inline label="Submitting Request..." />
                ) : (
                  <>Submit Withdrawal Request</>
                )}
              </button>

              <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600, marginTop: 10, textAlign: "center" }}>
                Withdrawal requests can be submitted anytime 24/7. Settlement will be executed on {getOrdinal(payoutInfo.day1)} & {getOrdinal(payoutInfo.day2)} of each month.
              </div>
            </form>

            {/* ===== Top-up Notice Card ===== */}
            <div style={{
              marginTop: 24,
              padding: "16px 20px",
              borderRadius: 14,
              background: "linear-gradient(135deg, #f0fdf4 0%, #e0f2fe 100%)",
              border: "1px solid #bae6fd",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                
                <div>
                  <div style={{ fontWeight: 900, color: "#0c4a6e", fontSize: 14 }}>
                    Want to top up your wallet & boost returns?
                  </div>
                  <div style={{ fontSize: 12, color: "#0369a1", fontWeight: 600, marginTop: 2 }}>
                    Deposit funds anytime via UPI or Bank transfer to grow your active investment and daily/monthly ROI!
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("deposit")}
                style={{
                  background: "linear-gradient(135deg, #0284c7 0%, #004b93 100%)",
                  color: "#fff",
                  border: "none",
                  borderRadius: 8,
                  padding: "10px 18px",
                  fontWeight: 900,
                  fontSize: 13,
                  cursor: "pointer",
                  boxShadow: "0 2px 8px rgba(0,75,147,0.25)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6
                }}
              >
                Go to Deposit / Top-Up Funds →
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: DEPOSIT FUNDS */}
        {activeTab === "deposit" && (
          <div style={styles.cardSection} className="dep-section">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
              <div>
                <h2 style={styles.sectionTitle}>Submit Deposit / Add Funds Request</h2>
                <p style={{ fontSize: 13, color: "#666", marginTop: 4 }} className="mobile-hide-text">
                  Submit a deposit request for cash, UPI, or bank transfer payments to top up your wallet
                </p>
              </div>
              <button
                type="button"
                style={{ padding: "8px 14px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer", fontWeight: 800, fontSize: 12 }}
                onClick={fetchMyDeposits}
                disabled={loadingMyDeposits}
              >
                ↺ Refresh History
              </button>
            </div>

            {/* ===== ADMIN PAYMENT DETAILS (Pay To) ===== */}
            {loadingAdminPayment && (
              <div style={{ ...styles.cardInfo, marginBottom: 16 }}><LogoSpinner size="md" inline /> Loading payment details...</div>
            )}

            {(adminUpiDetails || adminBankDetails) && (
              <div className="dep-paybox" style={{
                marginBottom: 24,
                borderRadius: 16,
                border: "2px solid #d4a017",
                background: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)",
                overflow: "hidden",
                boxShadow: "0 4px 16px rgba(212,160,23,0.12)",
              }}>
                {/* Header */}
                <div className="dep-paybox-head no-wrap" style={{
                  background: "linear-gradient(135deg, #1a3a1a 0%, #2d5a2d 100%)",
                  padding: "14px 20px",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                }}>
                  
                  <div>
                    <div style={{ color: "#fbbf24", fontWeight: 950, fontSize: 15 }}>Pay To — Company Payment Details</div>
                    <div style={{ color: "#d1fae5", fontSize: 12, fontWeight: 600, marginTop: 2 }}>Select payment method to view transfer details</div>
                  </div>
                </div>

                {/* Payment Method Tab Selector */}
                <div className="dep-method-row dep-method-row-pad" style={{ padding: "14px 20px 0", display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {[
                    { mode: "UPI", label: <>UPI<span className="dep-long"> Transfer</span></>, show: !!adminUpiDetails },
                    { mode: "BANK", label: <>Bank<span className="dep-long"> Transfer (NEFT/IMPS)</span></>, show: !!adminBankDetails },
                    { mode: "CASH", label: <>Cash<span className="dep-long"> Payment</span></>, show: true },
                  ].map(({ mode, label, show }) => show && (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setDepositPaymode(mode)}
                      className="dep-method-btn"
                      style={{
                        padding: "9px 18px",
                        borderRadius: 10,
                        border: depositPaymode === mode ? "2px solid #1a3a1a" : "1px solid #d4a017",
                        background: depositPaymode === mode ? "#1a3a1a" : "#fff",
                        color: depositPaymode === mode ? "#fbbf24" : "#1a3a1a",
                        fontWeight: 900,
                        cursor: "pointer",
                        fontSize: 13,
                        transition: "all 0.15s ease",
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Dynamic Panel */}
                <div className="dep-panel" style={{ padding: "16px 20px" }}>

                  {/* ── UPI ── */}
                  {depositPaymode === "UPI" && adminUpiDetails && adminUpiDetails.isActive !== false && (
                    <div className="dep-upi-card" style={{ background: "#fff", borderRadius: 12, border: "1px solid #fde68a", padding: "16px 18px", boxShadow: "0 2px 8px rgba(0,0,0,0.04)", display: "flex", gap: 20, flexWrap: "wrap", alignItems: "flex-start" }}>
                      {adminUpiDetails.qrCode && (
                        <div className="dep-qr" style={{ textAlign: "center", flexShrink: 0 }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>SCAN QR CODE</div>
                          <img
                            src={getApiImageUrl(adminUpiDetails.qrCode)}
                            alt="UPI QR"
                            style={{ width: 130, height: 130, objectFit: "contain", border: "2px solid #e2e8f0", borderRadius: 10, display: "block" }}
                            onError={e => { e.target.style.display = "none"; }}
                          />
                        </div>
                      )}
                      <div className="dep-upi-info" style={{ flex: 1, minWidth: 200 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                          
                          <span style={{ fontWeight: 950, fontSize: 15, color: "#1a3a1a" }}>UPI Transfer</span>
                          <span style={{ background: "#dcfce7", color: "#166534", fontSize: 10, fontWeight: 900, padding: "2px 8px", borderRadius: 99 }}>ACTIVE</span>
                        </div>
                        {(adminUpiDetails.upId || adminUpiDetails.upTId || adminUpiDetails.upiId || adminUpiDetails.upid) && (
                          <div style={{ marginBottom: 10 }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 4 }}>UPI ID / VPA</div>
                            <div className="dep-upi-row" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <span style={{ fontWeight: 950, fontSize: 16, color: "#0f172a", background: "#f1f5f9", padding: "8px 14px", borderRadius: 9, flex: 1, wordBreak: "break-all" }}>
                                {adminUpiDetails.upId || adminUpiDetails.upTId || adminUpiDetails.upiId || adminUpiDetails.upid}
                              </span>
                              <button
                                type="button"
                                onClick={() => copyToClipboard(adminUpiDetails.upId || adminUpiDetails.upTId || adminUpiDetails.upiId || adminUpiDetails.upid, "upi_id")}
                                style={{ padding: "8px 14px", borderRadius: 8, border: "1px solid #d4a017", background: copiedAdminField === "upi_id" ? "#166534" : "#1a3a1a", color: "#fff", fontSize: 12, fontWeight: 800, cursor: "pointer", whiteSpace: "nowrap" }}
                              >
                                {copiedAdminField === "upi_id" ? "Copied!" : "Copy UPI"}
                              </button>
                            </div>
                          </div>
                        )}
                        {adminUpiDetails.payeeName && (
                          <div style={{ fontSize: 13, color: "#475569", marginTop: 6 }}>Payee: <b style={{ color: "#0f172a" }}>{adminUpiDetails.payeeName}</b></div>
                        )}
                        <div style={{ marginTop: 12, background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 8, padding: "8px 12px", fontSize: 12, color: "#92400e", fontWeight: 700 }}>
                          Copy UPI ID → Open any UPI app → Pay → Enter amount → Submit form below
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── BANK ── */}
                  {depositPaymode === "BANK" && adminBankDetails && (
                    <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #fde68a", padding: "16px 18px", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                        
                        <span style={{ fontWeight: 950, fontSize: 15, color: "#1a3a1a" }}>Bank Transfer (NEFT / IMPS / RTGS)</span>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
                        {[
                          { label: "Bank Name", value: adminBankDetails.bankName, key: "bank_name", copy: false },
                          { label: "Account Holder", value: adminBankDetails.accountHolderName, key: "holder", copy: false },
                          { label: "Account Number", value: adminBankDetails.accountNumber, key: "acc_no", copy: true },
                          { label: "IFSC Code", value: adminBankDetails.ifscCode, key: "ifsc", copy: true },
                          { label: "Branch", value: adminBankDetails.branchName, key: "branch", copy: false },
                          { label: "Account Type", value: adminBankDetails.accountType, key: "acc_type", copy: false },
                        ].filter(r => r.value).map(row => (
                          <div key={row.key} style={{ background: "#f8fafc", borderRadius: 10, padding: "10px 14px", border: "1px solid #e2e8f0" }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 4, textTransform: "uppercase" }}>{row.label}</div>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                              <span style={{ fontWeight: 950, fontSize: 14, color: "#0f172a" }}>{row.value}</span>
                              {row.copy && (
                                <button
                                  type="button"
                                  onClick={() => copyToClipboard(row.value, row.key)}
                                  style={{ padding: "4px 10px", borderRadius: 7, border: "1px solid #d4a017", background: copiedAdminField === row.key ? "#166534" : "#1a3a1a", color: "#fff", fontSize: 11, fontWeight: 800, cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0 }}
                                >
                                  {copiedAdminField === row.key ? "Copied" : "Copy"}
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                      <div style={{ marginTop: 12, background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 8, padding: "8px 12px", fontSize: 12, color: "#92400e", fontWeight: 700 }}>
                        Transfer via NEFT/IMPS/RTGS → Keep UTR/Reference number → Submit form below
                      </div>
                    </div>
                  )}

                  {/* ── CASH ── */}
                  {depositPaymode === "CASH" && (
                    <div className="dep-cash-card" style={{ background: "#fff", borderRadius: 12, border: "1px solid #fde68a", padding: "24px 20px" }}>
                      <div className="no-wrap" style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                        
                        <div>
                          <div style={{ fontWeight: 950, fontSize: 16, color: "#1a3a1a" }}>Cash Payment</div>
                          <div style={{ fontSize: 12, color: "#92400e", fontWeight: 700, marginTop: 2 }}>Please contact admin before submitting cash deposit</div>
                        </div>
                      </div>

                      <div className="dep-cash-contact" style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 12, padding: "16px 18px", display: "flex", flexDirection: "column", gap: 12 }}>
                        <div style={{ fontWeight: 950, fontSize: 14, color: "#1a3a1a", marginBottom: 4 }}>Contact Admin</div>

                        <div className="dep-cash-row" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, background: "#fff", borderRadius: 10, padding: "12px 14px", border: "1px solid #e2e8f0" }}>
                          <div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 2 }}>WHATSAPP / PHONE</div>
                            <div style={{ fontWeight: 950, fontSize: 16, color: "#0f172a" }}>+91 {SUPPORT_NUMBER}</div>
                          </div>
                          <div className="dep-cash-actions" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            <a
                              href={`tel:+91${SUPPORT_NUMBER}`}
                              style={{ padding: "8px 16px", borderRadius: 9, background: "#1e3a8a", color: "#fff", fontWeight: 900, fontSize: 13, textDecoration: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, whiteSpace: "nowrap" }}
                            >
                              Call Admin
                            </a>
                            <a
                              href={`https://wa.me/91${SUPPORT_NUMBER}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ padding: "8px 16px", borderRadius: 9, background: "#25D366", color: "#fff", fontWeight: 900, fontSize: 13, textDecoration: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, whiteSpace: "nowrap" }}
                            >
                              Chat on WhatsApp
                            </a>
                          </div>
                        </div>

                        <div style={{ fontSize: 12, color: "#92400e", fontWeight: 700, background: "#fef3c7", borderRadius: 8, padding: "8px 12px", lineHeight: 1.7 }}>
                          Contact admin first → Hand over cash to authorised representative → Then submit deposit form below with the amount.
                        </div>
                      </div>
                    </div>
                  )}

                </div>

                <div className="dep-paybox-note" style={{ background: "#fef9e7", borderTop: "1px solid #fde68a", padding: "10px 20px", fontSize: 12, color: "#92400e", fontWeight: 700 }}>
                  Please transfer the exact amount and keep the transaction reference/UTR number handy before submitting the form below.
                </div>
              </div>
            )}
            {/* ===== END ADMIN PAYMENT DETAILS ===== */}

            {depositMsg && <div style={{ ...styles.cardInfo, ...styles.cardSuccessAlert }}>{depositMsg}</div>}
            {depositErr && <div style={{ ...styles.cardInfo, ...styles.cardErr }}>{depositErr}</div>}

            <form onSubmit={handleDepositSubmit} style={{ ...styles.formGrid, gridTemplateColumns: "1fr" }}>
              {/* Pay Mode Selection */}
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Select Payment Method *</label>
                <div className="dep-method-row" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {["UPI", "BANK", "CASH"].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      className="dep-method-btn"
                      style={{
                        padding: "10px 20px",
                        borderRadius: 10,
                        border: depositPaymode === mode ? "2px solid #0f172a" : "1px solid #cbd5e1",
                        background: depositPaymode === mode ? "#0f172a" : "#fff",
                        color: depositPaymode === mode ? "#fff" : "#334155",
                        fontWeight: 900,
                        cursor: "pointer",
                        fontSize: 14,
                        transition: "all 0.15s ease",
                      }}
                      onClick={() => setDepositPaymode(mode)}
                    >
                      {mode === "UPI" && <>UPI<span className="dep-long"> Transfer</span></>}
                      {mode === "BANK" && <>Bank<span className="dep-long"> Transfer (NEFT/IMPS/RTGS)</span></>}
                      {mode === "CASH" && <>Cash<span className="dep-long"> Payment</span></>}
                    </button>
                  ))}
                </div>
              </div>

              {/* Deposit Amount */}
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Deposit Amount (₹) *</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  style={styles.input}
                  placeholder="e.g. 50000"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  required
                />
                <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                  {[50000, 100000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      style={{
                        padding: "6px 12px",
                        borderRadius: 8,
                        border: "1px solid #cbd5e1",
                        background: Number(depositAmount) === preset ? "#0f172a" : "#f8fafc",
                        color: Number(depositAmount) === preset ? "#fff" : "#1e293b",
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                      onClick={() => setDepositAmount(preset)}
                    >
                      ₹{preset.toLocaleString("en-IN")}
                    </button>
                  ))}
                </div>
              </div>

              {/* Transaction ID / UTR */}
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Transaction Reference / UTR Number (Optional)</label>
                <input
                  type="text"
                  style={styles.input}
                  placeholder="e.g. UTR / Txn Ref No: 425619827361"
                  value={depositTxnId}
                  onChange={(e) => setDepositTxnId(e.target.value)}
                />
              </div>

              {/* Pay Mode Specific Inputs */}
              {depositPaymode === "UPI" && (
                <div style={styles.fieldGroup}>
                  <label style={styles.label}>Your UPI ID / VPA (Optional)</label>
                  <input
                    type="text"
                    style={styles.input}
                    placeholder="e.g. user@upi / mobile@ybl"
                    value={depositUpiId}
                    onChange={(e) => setDepositUpiId(e.target.value)}
                  />
                </div>
              )}

              {depositPaymode === "BANK" && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                  <div style={styles.fieldGroup}>
                    <label style={styles.label}>Bank Name (Optional)</label>
                    <input
                      type="text"
                      style={styles.input}
                      placeholder="e.g. State Bank of India"
                      value={depositBankName}
                      onChange={(e) => setDepositBankName(e.target.value)}
                    />
                  </div>
                  <div style={styles.fieldGroup}>
                    <label style={styles.label}>Account Number (Optional)</label>
                    <input
                      type="text"
                      style={styles.input}
                      placeholder="e.g. 918273645019"
                      value={depositAccountNumber}
                      onChange={(e) => setDepositAccountNumber(e.target.value)}
                    />
                  </div>
                  <div style={styles.fieldGroup}>
                    <label style={styles.label}>IFSC Code (Optional)</label>
                    <input
                      type="text"
                      style={styles.input}
                      placeholder="e.g. SBIN0001234"
                      value={depositIfscCode}
                      onChange={(e) => setDepositIfscCode(e.target.value.toUpperCase())}
                    />
                  </div>
                </div>
              )}

              {/* Upload Proof Pic */}
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Payment Proof Screenshot / Receipt (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  style={styles.input}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setDepositProofFile(file);
                      setDepositProofPreview(URL.createObjectURL(file));
                    } else {
                      setDepositProofFile(null);
                      setDepositProofPreview("");
                    }
                  }}
                />
                {depositProofPreview && (
                  <div style={{ marginTop: 10 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 4 }}>Proof Preview:</div>
                    <img
                      src={depositProofPreview}
                      alt="Proof Preview"
                      style={{ width: 120, height: 120, objectFit: "cover", borderRadius: 10, border: "1px solid #cbd5e1" }}
                    />
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={submittingDeposit}
                style={{
                  ...styles.submitBtn,
                  background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
                  color: "#fff",
                  opacity: submittingDeposit ? 0.7 : 1,
                  marginTop: 10,
                }}
              >
                {submittingDeposit ? "Submitting Request..." : `Submit Deposit Request (₹${Number(depositAmount || 0).toLocaleString("en-IN")})`}
              </button>
            </form>

            {/* My Deposit Requests History Table */}
            <div style={{ marginTop: 32 }}>
              <h3 style={{ fontSize: 16, fontWeight: 950, color: "#0f172a", marginBottom: 14 }}>
                My Deposit Requests History
              </h3>

              {loadingMyDeposits ? (
                <div style={styles.cardInfo}><LogoSpinner size="md" inline /> Loading deposit history...</div>
              ) : myDepositsErr ? (
                <div style={{ ...styles.cardInfo, ...styles.cardErr }}>{myDepositsErr}</div>
              ) : myDeposits.length === 0 ? (
                <div style={{ padding: 30, textAlign: "center", background: "#f8fafc", borderRadius: 12, border: "1px solid #e2e8f0", color: "#64748b", fontSize: 13, fontWeight: 700 }}>
                  You have not submitted any deposit requests yet.
                </div>
              ) : (
                <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch", borderRadius: 12, border: "1px solid #cbd5e1" }}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.th}>ID & Date</th>
                        <th style={styles.th}>Amount</th>
                        <th style={styles.th}>Paymode</th>
                        <th style={styles.th}>Details & Txn ID</th>
                        <th style={styles.th}>Proof</th>
                        <th style={styles.th}>Status</th>
                        <th style={styles.th}>Admin Note</th>
                      </tr>
                    </thead>
                    <tbody>
                      {myDeposits.map((d) => {
                        const status = String(d.status || "PENDING").toUpperCase();
                        const proofUrl = d.proofPic || d.proofImage || d.proof;

                        return (
                          <tr key={d.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                            <td style={styles.td}>
                              <div style={{ fontWeight: 900, background: "#f1f5f9", color: "#334155", padding: "2px 8px", borderRadius: 6, fontSize: 12, display: "inline-block" }}>
                                #{d.id}
                              </div>
                              <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>{fmtDate(d.createdAt || d.created_at)}</div>
                            </td>
                            <td style={styles.td}>
                              <span style={{ fontWeight: 950, fontSize: 15, color: "#166534" }}>
                                {money(d.amount)}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <span style={{ fontSize: 12, fontWeight: 900, background: "#e0f2fe", color: "#0369a1", padding: "2px 8px", borderRadius: 6 }}>
                                {d.paymode || "N/A"}
                              </span>
                            </td>
                            <td style={styles.td}>
                              {d.transactionId && (
                                <div style={{ fontSize: 12, fontWeight: 800, color: "#0f172a" }}>
                                  Txn ID: {d.transactionId}
                                </div>
                              )}
                              {d.upiId && <div style={{ fontSize: 11, color: "#475569" }}>UPI: {d.upiId}</div>}
                              {d.bankName && <div style={{ fontSize: 11, color: "#475569" }}>Bank: {d.bankName}</div>}
                            </td>
                            <td style={styles.td}>
                              {proofUrl ? (
                                <button
                                  type="button"
                                  onClick={() => setPreviewDepositProof(proofUrl)}
                                  style={{ border: "none", background: "none", cursor: "pointer", padding: 0 }}
                                >
                                  <img
                                    src={proofUrl}
                                    alt="Proof"
                                    style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 8, border: "1px solid #cbd5e1" }}
                                  />
                                </button>
                              ) : (
                                <span style={{ fontSize: 12, color: "#94a3b8" }}>-</span>
                              )}
                            </td>
                            <td style={styles.td}>
                              <span
                                style={{
                                  fontSize: 11,
                                  fontWeight: 900,
                                  padding: "3px 9px",
                                  borderRadius: 999,
                                  background: status === "APPROVED" ? "#dcfce7" : status === "REJECTED" ? "#fee2e2" : "#fef9c3",
                                  color: status === "APPROVED" ? "#166534" : status === "REJECTED" ? "#991b1b" : "#854d0e",
                                  border: `1px solid ${status === "APPROVED" ? "#b9f6c7" : status === "REJECTED" ? "#fca5a5" : "#fde047"}`,
                                  display: "inline-block",
                                }}
                              >
                                ● {status}
                              </span>
                            </td>
                            <td style={styles.td}>
                              <div style={{ fontSize: 12, color: d.adminNote ? "#334155" : "#94a3b8" }}>
                                {d.adminNote || "-"}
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

            {/* Proof Modal */}
            {previewDepositProof && (
              <div
                style={{
                  position: "fixed",
                  inset: 0,
                  background: "rgba(0,0,0,0.7)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 10000,
                  padding: 16,
                }}
                onClick={() => setPreviewDepositProof(null)}
              >
                <div style={{ position: "relative", maxWidth: "90vw", maxHeight: "90vh" }}>
                  <img
                    src={previewDepositProof}
                    alt="Deposit Proof"
                    style={{ maxWidth: "100%", maxHeight: "85vh", borderRadius: 12, objectFit: "contain" }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: INVESTMENT TREE */}
        {activeTab === "tree" && (
          <div style={styles.cardSection}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
              <div>
                <h2 style={styles.sectionTitle}>Investment Referral Network Tree</h2>
                <p style={{ fontSize: 13, color: "#666", marginBottom: 16 }} className="mobile-hide-text">
                  View your team network structure & downline referral hierarchy
                </p>
              </div>
              <button
                type="button"
                style={{ padding: "8px 14px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer", fontWeight: 800, fontSize: 12 }}
                className="mobile-hide-refresh"
                onClick={fetchInvestmentTree}
                disabled={loadingTree}
              >
                ↺ {loadingTree ? "Loading..." : "Refresh Tree"}
              </button>
            </div>

            {loadingTree && (
              <div style={styles.cardInfo}><LogoSpinner size="md" inline /> Loading investment referral tree...</div>
            )}
            {treeErr && <div style={{ ...styles.cardInfo, ...styles.cardErr }}>{treeErr}</div>}

            {!loadingTree && !treeErr && treeData && renderInvestmentTreeContent(treeData)}
          </div>
        )}

        {/* TAB 5: REFERRAL LINK */}
        {activeTab === "referral" && (
          <div style={styles.cardSection}>
            <h2 style={styles.sectionTitle}>Your Official Referral & Invite Link</h2>
            <p style={{ fontSize: 13, color: "#666", marginBottom: 20 }} className="mobile-hide-text">
              Share your official referral link or sponsor ID to invite new investors and build your 4-level commission network team.
            </p>

            {isUserActive ? (
              <div>
                {/* Main Referral Showcase Card */}
                <div
                  className="referral-card-mobile"
                  style={{
                    background: "linear-gradient(135deg, #091e3a 0%, #003366 50%, #004b93 100%)",
                    color: "#ffffff",
                    borderRadius: 20,
                    padding: "24px 26px",
                    boxShadow: "0 10px 30px rgba(0, 51, 102, 0.25)",
                    border: "1px solid rgba(56, 189, 248, 0.3)",
                    marginBottom: 24,
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  {/* Decorative background glow */}
                  <div style={{
                    position: "absolute",
                    top: -60,
                    right: -60,
                    width: 180,
                    height: 180,
                    borderRadius: "50%",
                    background: "radial-gradient(circle, rgba(56, 189, 248, 0.25) 0%, transparent 70%)",
                    pointerEvents: "none",
                  }} />

                  {/* Header Badge */}
                  <div
                    className="ref-header"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 18,
                      flexWrap: "wrap",
                      gap: 10,
                      position: "relative",
                      zIndex: 1,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      
                      <div>
                        <div style={{ fontSize: 17, fontWeight: 950, color: "#ffffff" }}>
                          Your Official Sponsor Credentials
                        </div>
                        <div style={{ fontSize: 12, color: "#93c5fd", fontWeight: 600 }}>
                          Share your Sponsor Code or direct Registration Link to grow your team
                        </div>
                      </div>
                    </div>
                    <span
                      style={{
                        background: "#047857",
                        color: "#ecfdf5",
                        fontSize: 11,
                        padding: "5px 14px",
                        borderRadius: 999,
                        fontWeight: 900,
                        border: "1px solid #10b981",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                      }}
                    >
                      ● ACTIVE SPONSOR
                    </span>
                  </div>

                  {/* Highlight Box 1: The Sponsor / Referral Code (Prominently displayed) */}
                  <div
                    style={{
                      background: "rgba(0, 0, 0, 0.35)",
                      border: "1.5px solid rgba(254, 240, 138, 0.4)",
                      borderRadius: 14,
                      padding: "16px 20px",
                      marginBottom: 16,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 14,
                      position: "relative",
                      zIndex: 1,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 800, color: "#93c5fd", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                        OFFICIAL SPONSOR / REFERRAL CODE
                      </div>
                      <div style={{
                        fontSize: 24,
                        fontWeight: 950,
                        color: "#fef08a",
                        letterSpacing: "1.5px",
                        fontFamily: "monospace",
                        marginTop: 4,
                      }}>
                        {getSponsorCode()}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyReferral(getSponsorCode(), "main-code")}
                      style={{
                        background: copiedLink === "main-code" ? "#166534" : "linear-gradient(135deg, #d97706 0%, #b45309 100%)",
                        color: "#ffffff",
                        border: "none",
                        padding: "10px 18px",
                        borderRadius: 10,
                        fontWeight: 900,
                        fontSize: 13,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        boxShadow: "0 2px 10px rgba(180, 83, 9, 0.3)",
                        transition: "all 0.15s ease",
                      }}
                    >
                      {copiedLink === "main-code" ? "Code Copied!" : "Copy Sponsor Code"}
                    </button>
                  </div>

                  {/* Highlight Box 2: Clean Invitation Link Row (No raw ugly long text) */}
                  <div
                    style={{
                      background: "rgba(0, 0, 0, 0.25)",
                      border: "1px solid rgba(255, 255, 255, 0.15)",
                      borderRadius: 14,
                      padding: "14px 18px",
                      marginBottom: 18,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 12,
                      position: "relative",
                      zIndex: 1,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 200, flex: 1 }}>
                      
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 900, color: "#ffffff" }}>
                          Direct Registration Link
                        </div>
                        <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>
                          {copiedLink === "main-url" ? (
                            <span style={{ color: "#4ade80", fontWeight: 800 }}>Original link copied to clipboard!</span>
                          ) : (
                            "Includes your Sponsor Code pre-filled automatically"
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyReferral(getReferralUrl(), "main-url")}
                      style={{
                        background: copiedLink === "main-url" ? "#166534" : "rgba(255, 255, 255, 0.15)",
                        color: "#ffffff",
                        border: "1px solid rgba(255, 255, 255, 0.3)",
                        padding: "9px 16px",
                        borderRadius: 10,
                        fontWeight: 900,
                        fontSize: 12,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        transition: "all 0.15s ease",
                      }}
                    >
                      
                      <span>{copiedLink === "main-url" ? "Copied!" : "Copy Full Link"}</span>
                    </button>
                  </div>

                  {/* Share on WhatsApp Button (Prominent & High converting) */}
                  <div
                    style={{
                      borderTop: "1px solid rgba(255, 255, 255, 0.15)",
                      paddingTop: 16,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 12,
                      position: "relative",
                      zIndex: 1,
                    }}
                  >
                    <div style={{ fontSize: 12, color: "#cbd5e1" }}>
                      Instantly invite friends via WhatsApp with your original registration link
                    </div>

                    <button
                      type="button"
                      onClick={shareOnWhatsApp}
                      style={{
                        background: "linear-gradient(135deg, #25D366 0%, #128C7E 100%)",
                        color: "#ffffff",
                        border: "none",
                        padding: "12px 24px",
                        borderRadius: 12,
                        fontSize: 14,
                        fontWeight: 950,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        boxShadow: "0 4px 15px rgba(37, 211, 102, 0.4)",
                        transition: "all 0.2s ease",
                      }}
                    >
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
                      </svg>
                      
                    </button>
                  </div>
                </div>

                {/* 3 Step Guide Card */}
                <div style={{
                  background: "#ffffff",
                  borderRadius: 16,
                  border: "1px solid #e2e8f0",
                  padding: "20px 24px",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.03)",
                }}>
                  <div style={{ fontWeight: 950, fontSize: 15, color: "#0f172a", marginBottom: 14 }}>
                    How the Referral Program Works
                  </div>
                  <div style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: 14,
                  }}>
                    <div style={{ background: "#f8fafc", borderRadius: 12, padding: "14px 16px", border: "1px solid #e2e8f0" }}>
                      <div style={{ fontSize: 24, marginBottom: 6 }}>1️⃣</div>
                      <div style={{ fontWeight: 900, color: "#0f172a", fontSize: 13 }}>Share Code or Link</div>
                      <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                        Send your Sponsor Code (<b>{getSponsorCode()}</b>) or WhatsApp invite to friends & investors.
                      </div>
                    </div>

                    <div style={{ background: "#f8fafc", borderRadius: 12, padding: "14px 16px", border: "1px solid #e2e8f0" }}>
                      <div style={{ fontSize: 24, marginBottom: 6 }}>2️⃣</div>
                      <div style={{ fontWeight: 900, color: "#0f172a", fontSize: 13 }}>They Register & Invest</div>
                      <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                        When they register through your link and deposit capital to activate their wallet.
                      </div>
                    </div>

                    <div style={{ background: "#f8fafc", borderRadius: 12, padding: "14px 16px", border: "1px solid #e2e8f0" }}>
                      <div style={{ fontSize: 24, marginBottom: 6 }}>3️⃣</div>
                      <div style={{ fontWeight: 900, color: "#0f172a", fontSize: 13 }}>Earn 4-Level Commissions</div>
                      <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                        Instant referral bonuses and monthly team incentives credited straight to your balance!
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{
                background: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)",
                border: "1.5px solid #fde68a",
                borderRadius: 18,
                padding: "32px 24px",
                textAlign: "center",
                maxWidth: 580,
                margin: "10px auto 24px",
                boxShadow: "0 8px 25px rgba(180,83,9,0.08)",
              }}>
                <div style={{
                  width: 64,
                  height: 64,
                  borderRadius: "50%",
                  background: "#fee2e2",
                  border: "2px solid #fca5a5",
                  color: "#dc2626",
                  display: "grid",
                  placeItems: "center",
                  fontSize: 30,
                  margin: "0 auto 16px",
                }}>
                  
                </div>
                <h3 style={{ fontSize: 18, fontWeight: 950, color: "#92400e", marginBottom: 8 }}>
                  Referral Link Locked (Account Inactive)
                </h3>
                <p style={{ fontSize: 13, color: "#78350f", lineHeight: 1.55, marginBottom: 18 }}>
                  Your investment account status is currently <strong>INACTIVE</strong>. Referral links and downline commission earnings are only unlocked for <strong>ACTIVE</strong> investors.
                </p>
                <div style={{
                  background: "#ffffff",
                  border: "1px solid #fde68a",
                  borderRadius: 12,
                  padding: "12px 16px",
                  fontSize: 12,
                  color: "#0f172a",
                  fontWeight: 700,
                  lineHeight: 1.5,
                  marginBottom: 20,
                  textAlign: "left"
                }}>
                  <strong>How to unlock your referral link:</strong> Make a deposit or top up your investment wallet to activate your account. Once active, your personal referral link and sponsor code will appear here automatically!
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("deposit")}
                  style={{
                    background: "linear-gradient(135deg, #004b93 0%, #0284c7 100%)",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: 12,
                    padding: "12px 24px",
                    fontWeight: 900,
                    fontSize: 14,
                    cursor: "pointer",
                    boxShadow: "0 4px 14px rgba(0,75,147,0.3)",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8
                  }}
                >
                  Go to Deposit / Top-Up to Activate →
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------- STYLES ----------------
const styles = {
  page: {
    padding: "24px 16px 60px",
    background: "#f4f6f8",
    minHeight: "100vh",
    fontFamily: "Segoe UI, Inter, system-ui, -apple-system, Arial",
    color: "#0f172a",
  },
  container: {
    maxWidth: 1200,
    margin: "0 auto",
  },
  headerRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: 16,
    flexWrap: "wrap",
    marginBottom: 20,
  },
  title: { fontSize: 26, fontWeight: 950, color: "#0f172a", margin: 0 },
  subtitle: { fontSize: 14, color: "#64748b", marginTop: 4, margin: 0 },
  refreshBtn: {
    padding: "10px 16px",
    borderRadius: 10,
    border: "1px solid #cbd5e1",
    background: "#fff",
    color: "#0f172a",
    fontWeight: 800,
    cursor: "pointer",
    fontSize: 13,
  },

  userCard: {
    background: "linear-gradient(135deg, #002b54 0%, #004b93 50%, #0284c7 100%)",
    color: "#fff",
    borderRadius: 16,
    padding: 20,
    display: "flex",
    alignItems: "center",
    gap: 16,
    flexWrap: "wrap",
    marginBottom: 0,
    boxShadow: "0 8px 25px rgba(0, 75, 147, 0.28)",
    border: "1px solid rgba(56, 189, 248, 0.35)",
    position: "relative",
    overflow: "hidden",
  },
  userAvatar: {
    width: 52,
    height: 52,
    borderRadius: "50%",
    background: "linear-gradient(135deg, #c9a84c, #eab308)",
    color: "#0f172a",
    fontSize: 22,
    fontWeight: 950,
    display: "grid",
    placeItems: "center",
    flexShrink: 0,
  },
  userNameRow: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" },
  userName: { fontSize: 18, fontWeight: 950, textTransform: "uppercase", letterSpacing: "0.5px" },
  userIDBadge: {
    background: "rgba(255,255,255,0.2)",
    border: "1px solid rgba(255,255,255,0.25)",
    color: "#ffffff",
    padding: "3px 9px",
    borderRadius: 6,
    fontSize: 12,
    fontWeight: 800,
  },
  statusBadge: {
    fontSize: 11,
    fontWeight: 900,
    padding: "3px 9px",
    borderRadius: 999,
    border: "1px solid",
  },
  userDetailsRow: {
    display: "flex",
    gap: 16,
    flexWrap: "wrap",
    marginTop: 6,
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: 700,
  },

  tabBar: {
    display: "flex",
    flexWrap: "nowrap",
    overflowX: "auto",
    WebkitOverflowScrolling: "touch",
    scrollbarWidth: "none",
    msOverflowStyle: "none",
    gap: 10,
    padding: "4px 2px 10px",
    marginBottom: 14,
    width: "100%",
  },
  tabBtn: {
    padding: "11px 18px",
    borderRadius: 12,
    border: "1.5px solid #dbe3ef",
    background: "#fff",
    cursor: "pointer",
    fontSize: 14,
    fontWeight: 800,
    color: "#475569",
    whiteSpace: "nowrap",
    flexShrink: 0,
    boxShadow: "0 2px 6px rgba(15, 23, 42, 0.05)",
    transition: "all 0.18s ease",
  },
  tabBtnActive: {
    background: "linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)",
    color: "#fff",
    border: "1.5px solid #1e40af",
    boxShadow: "0 6px 16px rgba(37, 99, 235, 0.35)",
  },

  cardSection: {
    background: "#fff",
    borderRadius: 16,
    padding: 24,
    border: "1px solid #e2e8f0",
    boxShadow: "0 2px 12px rgba(0,0,0,0.04)",
  },

  invCard: {
    borderRadius: 16,
    padding: 20,
    border: "1px solid rgba(255, 255, 255, 0.15)",
    boxShadow: "0 6px 20px rgba(0, 0, 0, 0.10)",
    color: "#ffffff",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
  },
  cardTotalInvested: {
    background: "linear-gradient(135deg, #064e3b 0%, #047857 50%, #059669 100%)",
    borderColor: "rgba(34, 197, 94, 0.4)",
    boxShadow: "0 8px 24px rgba(4, 120, 87, 0.28)",
  },
  cardActiveInvestment: {
    background: "linear-gradient(135deg, #004b93 0%, #0284c7 100%)",
    borderColor: "rgba(56, 189, 248, 0.4)",
    boxShadow: "0 8px 24px rgba(2, 132, 199, 0.28)",
  },
  cardMonthlyRoi: {
    background: "linear-gradient(135deg, #581c87 0%, #7e22ce 50%, #9333ea 100%)",
    borderColor: "rgba(192, 132, 252, 0.4)",
    boxShadow: "0 8px 24px rgba(126, 34, 206, 0.28)",
  },
  cardAvailableBalance: {
    background: "linear-gradient(135deg, #9d0099 0%, #d100cc 50%, #ff00ff 100%)",
    borderColor: "rgba(255, 0, 255, 0.4)",
    boxShadow: "0 8px 24px rgba(209, 0, 204, 0.3)",
  },
  cardRoiBalance: {
    background: "linear-gradient(135deg, #b45309 0%, #d97706 50%, #f59e0b 100%)",
    borderColor: "rgba(251, 191, 36, 0.4)",
    boxShadow: "0 8px 24px rgba(217, 119, 6, 0.28)",
  },
  cardCommissionBalance: {
    background: "linear-gradient(135deg, #312e81 0%, #4338ca 50%, #6366f1 100%)",
    borderColor: "rgba(129, 140, 248, 0.4)",
    boxShadow: "0 8px 24px rgba(67, 56, 202, 0.28)",
  },
  cardSpotBalance: {
    background: "linear-gradient(135deg, #9f1239 0%, #be123c 50%, #e11d48 100%)",
    borderColor: "rgba(251, 113, 133, 0.4)",
    boxShadow: "0 8px 24px rgba(190, 18, 60, 0.28)",
  },
  cardTotalWithdrawn: {
    background: "linear-gradient(135deg, #a67c00 0%, #d4a900 50%, #ffd700 100%)",
    borderColor: "rgba(255, 215, 0, 0.45)",
    boxShadow: "0 8px 24px rgba(212, 169, 0, 0.32)",
  },

  invCardHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },

  // Referral (SPOT) withdraw button + popup
  spotWithdrawBtn: {
    marginTop: 12,
    width: "100%",
    padding: "9px 12px",
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.55)",
    background: "rgba(255,255,255,0.95)",
    color: "#be123c",
    fontWeight: 900,
    fontSize: 13,
    cursor: "pointer",
    boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
    position: "relative",
    zIndex: 2,
  },
  invIcon: { fontSize: 22 },
  invBadge: {
    fontSize: 10,
    fontWeight: 900,
    background: "rgba(255, 255, 255, 0.2)",
    color: "#ffffff",
    padding: "3px 8px",
    borderRadius: 6,
    letterSpacing: "0.5px",
    border: "1px solid rgba(255, 255, 255, 0.3)",
    backdropFilter: "blur(4px)",
  },

  invLabel: { fontSize: 12, fontWeight: 800, color: "rgba(255, 255, 255, 0.9)", textTransform: "uppercase", letterSpacing: "0.5px" },
  invVal: { fontSize: 24, fontWeight: 950, marginTop: 4, color: "#ffffff", letterSpacing: "0.2px" },
  invSub: { fontSize: 11, color: "rgba(255, 255, 255, 0.75)", marginTop: 6, fontWeight: 600 },

  sectionTitle: { fontSize: 18, fontWeight: 950, color: "#0f172a", marginBottom: 12 },

  table: { width: "100%", borderCollapse: "collapse", background: "#fff", borderRadius: 10 },
  th: { textAlign: "left", padding: "12px 16px", borderBottom: "2px solid #f1f5f9", fontSize: 12, color: "#64748b", fontWeight: 900, background: "#f8fafc", whiteSpace: "nowrap" },
  tr: { borderBottom: "1px solid #f1f5f9" },
  td: { padding: "14px 16px", fontSize: 13, color: "#111", whiteSpace: "nowrap" },
  typePill: { fontSize: 11, fontWeight: 900, padding: "3px 9px", borderRadius: 999, border: "1px solid", display: "inline-block", whiteSpace: "nowrap" },

  cardInfo: { padding: 20, borderRadius: 12, fontWeight: 800, marginBottom: 16, background: "#f8fafc", border: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, textAlign: "center" },
  cardErr: { background: "#fff0f0", borderColor: "#ffd2d2", color: "#b00020" },
  cardSuccessAlert: { background: "#f0fdf4", borderColor: "#b9f6c7", color: "#166534" },
  spinner: { width: 14, height: 14, borderRadius: "50%", border: "2px solid #cbd5e1", borderTopColor: "#111", display: "inline-block", marginRight: 8 },

  verifiedBanner: { background: "#e6f4ea", color: "#166534", border: "1px solid #b9f6c7", padding: "10px 14px", borderRadius: 10, fontSize: 13, fontWeight: 800, marginBottom: 16 },

  formGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 },
  fieldGroup: { display: "flex", flexDirection: "column", gap: 6 },
  label: { fontSize: 13, fontWeight: 800, color: "#334155" },
  input: { padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 14, outline: "none", fontWeight: 600 },
  submitBtn: { padding: "12px 20px", borderRadius: 10, border: "none", background: "#0f172a", color: "#fff", fontWeight: 950, fontSize: 14, cursor: "pointer" },

  balanceHighlightCard: { background: "#f0fdf4", border: "1px solid #b9f6c7", padding: 16, borderRadius: 12, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 },
  smallOutlineBtn: { padding: "8px 12px", borderRadius: 8, border: "1px solid #166534", background: "#fff", color: "#166534", fontWeight: 800, cursor: "pointer", fontSize: 12 },

  treeCard: { background: "#f8fafc", border: "1px solid #e2e8f0", padding: 12, borderRadius: 10, display: "flex", alignItems: "center", gap: 10 },
  treeAvatar: { width: 36, height: 36, borderRadius: "50%", background: "#0f172a", color: "#fff", display: "grid", placeItems: "center", fontWeight: 900, fontSize: 14 },
  emptyBox: { padding: 30, textAlign: "center", color: "#64748b", fontWeight: 700 },
};

const cssRules = `
  @keyframes spin { to { transform: rotate(360deg); } }
  .inv-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
  
  .inv-card-colored {
    transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease !important;
    position: relative;
    overflow: hidden;
  }
  .inv-card-colored::before {
    content: '';
    position: absolute;
    top: -40px;
    right: -40px;
    width: 110px;
    height: 110px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 255, 255, 0.18) 0%, transparent 70%);
    pointer-events: none;
  }
  .inv-card-colored:hover {
    transform: translateY(-3px) scale(1.01) !important;
    filter: brightness(1.05);
  }
  .inv-card-colored .stat-val {
    color: #ffffff !important;
    font-weight: 950 !important;
    text-shadow: 0 2px 8px rgba(0,0,0,0.18);
  }
  .inv-card-colored .stat-label {
    color: rgba(255, 255, 255, 0.92) !important;
  }
  .inv-card-colored .stat-sub {
    color: rgba(255, 255, 255, 0.75) !important;
  }
  .inv-card-colored .stat-badge {
    background: rgba(255, 255, 255, 0.2) !important;
    color: #ffffff !important;
    border: 1px solid rgba(255, 255, 255, 0.35) !important;
  }

  /* Specific Colorful Cards */
  .card-total-invested {
    background: linear-gradient(135deg, #064e3b 0%, #047857 50%, #059669 100%) !important;
    border-color: rgba(34, 197, 94, 0.4) !important;
    box-shadow: 0 8px 24px rgba(4, 120, 87, 0.28) !important;
  }
  .card-active-inv {
    background: linear-gradient(135deg, #004b93 0%, #0284c7 100%) !important;
    border-color: rgba(56, 189, 248, 0.4) !important;
    box-shadow: 0 8px 24px rgba(2, 132, 199, 0.28) !important;
  }
  .card-monthly-roi {
    background: linear-gradient(135deg, #581c87 0%, #7e22ce 50%, #9333ea 100%) !important;
    border-color: rgba(192, 132, 252, 0.4) !important;
    box-shadow: 0 8px 24px rgba(126, 34, 206, 0.28) !important;
  }
  .card-available-bal {
    background: linear-gradient(135deg, #9d0099 0%, #d100cc 50%, #ff00ff 100%) !important;
    border-color: rgba(255, 0, 255, 0.4) !important;
    box-shadow: 0 8px 24px rgba(209, 0, 204, 0.3) !important;
  }
  .card-roi-bal {
    background: linear-gradient(135deg, #b45309 0%, #d97706 50%, #f59e0b 100%) !important;
    border-color: rgba(251, 191, 36, 0.4) !important;
    box-shadow: 0 8px 24px rgba(217, 119, 6, 0.28) !important;
  }
  .card-comm-bal {
    background: linear-gradient(135deg, #312e81 0%, #4338ca 50%, #6366f1 100%) !important;
    border-color: rgba(129, 140, 248, 0.4) !important;
    box-shadow: 0 8px 24px rgba(67, 56, 202, 0.28) !important;
  }
  .card-spot-bal {
    background: linear-gradient(135deg, #9f1239 0%, #be123c 50%, #e11d48 100%) !important;
    border-color: rgba(251, 113, 133, 0.4) !important;
    box-shadow: 0 8px 24px rgba(190, 18, 60, 0.28) !important;
  }
  .card-withdrawn {
    background: linear-gradient(135deg, #a67c00 0%, #d4a900 50%, #ffd700 100%) !important;
    border-color: rgba(255, 215, 0, 0.45) !important;
    box-shadow: 0 8px 24px rgba(212, 169, 0, 0.32) !important;
  }
  
  .table-responsive-container {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    border-radius: 12px;
    border: 1px solid #e2e8f0;
    box-shadow: 0 2px 8px rgba(0,0,0,0.02);
  }
  .table-responsive-container table {
    min-width: 650px;
    width: 100%;
  }
  .table-responsive-container th,
  .table-responsive-container td {
    white-space: nowrap !important;
  }

  .txn-table-card {
    border-radius: 14px !important;
    border: 1px solid #cbd5e1 !important;
    box-shadow: 0 10px 30px rgba(0, 75, 147, 0.08), 0 2px 6px rgba(0, 0, 0, 0.03) !important;
    background: #ffffff !important;
    overflow-x: auto !important;
    overflow-y: hidden !important;
    -webkit-overflow-scrolling: touch !important;
    touch-action: pan-x pan-y !important;
    width: 100% !important;
    max-width: 100% !important;
    display: block !important;
  }
  .txn-table-card table {
    width: max-content !important;
    min-width: 100% !important;
    border-collapse: collapse !important;
  }
  .txn-table-card th,
  .txn-table-card td {
    white-space: nowrap !important;
  }
  .txn-table-card::-webkit-scrollbar {
    height: 5px !important;
  }
  .txn-table-card::-webkit-scrollbar-track {
    background: #f1f5f9 !important;
    border-radius: 10px !important;
  }
  .txn-table-card::-webkit-scrollbar-thumb {
    background: linear-gradient(90deg, #004b93, #0284c7) !important;
    border-radius: 10px !important;
  }
  .txn-table-row {
    transition: background-color 0.18s ease-in-out !important;
  }
  .txn-table-row:hover {
    background-color: #f0f7ff !important;
  }
  .txn-table-row-even {
    background-color: #ffffff;
  }
  .txn-table-row-odd {
    background-color: #fbfcfe;
  }

  .tab-bar-mobile {
    display: flex !important;
    flex-wrap: nowrap !important;
    overflow-x: auto !important;
    -webkit-overflow-scrolling: touch !important;
    scrollbar-width: none !important;
    -ms-overflow-style: none !important;
  }
  .tab-bar-mobile::-webkit-scrollbar {
    display: none !important;
    height: 0px !important;
    width: 0px !important;
  }
  .tab-btn-mobile {
    flex-shrink: 0 !important;
    white-space: nowrap !important;
  }
  /* Hover only on inactive tabs (active one keeps its blue fill) */
  .tab-btn-mobile:not(.is-active):hover {
    border-color: #93c5fd !important;
    background: #eff6ff !important;
    color: #1e3a8a !important;
  }

  @media (max-width: 900px) { 
    .inv-grid { grid-template-columns: repeat(2, 1fr); } 
    .formGrid { grid-template-columns: 1fr !important; } 
  }
  @media (max-width: 768px) {
    .mobile-only-scroll-hint {
      display: flex !important;
    }
    /* Hide unnecessary icons, refresh button, subtext, and details on mobile */
    .mobile-hide-icon { display: none !important; }
    .mobile-hide-text { display: none !important; }
    .mobile-hide-refresh { display: none !important; }
    .mobile-hide-user-details { display: none !important; }

    .header-row-mobile {
      margin-bottom: 12px !important;
    }
    .title-mobile {
      font-size: 20px !important;
    }

    .user-card-mobile {
      background: linear-gradient(135deg, #002b54 0%, #004b93 50%, #0284c7 100%) !important;
      border: 1px solid rgba(56, 189, 248, 0.35) !important;
      box-shadow: 0 8px 24px rgba(0, 75, 147, 0.25) !important;
      padding: 14px 14px !important;
      border-radius: 14px !important;
      margin-bottom: 0 !important;
      position: relative !important;
      overflow: hidden !important;
    }
    .user-card-mobile::before {
      content: '';
      position: absolute;
      top: -30px;
      right: -30px;
      width: 90px;
      height: 90px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(255, 255, 255, 0.22) 0%, transparent 70%);
      pointer-events: none;
    }

    .tab-bar-mobile {
      display: flex !important;
      flex-wrap: nowrap !important;
      overflow-x: auto !important;
      -webkit-overflow-scrolling: touch !important;
      scrollbar-width: none !important;
      -ms-overflow-style: none !important;
      white-space: nowrap !important;
      gap: 6px !important;
      margin-bottom: 14px !important;
      padding-bottom: 3px !important;
      width: 100% !important;
      max-width: 100% !important;
    }
    .tab-bar-mobile::-webkit-scrollbar {
      display: none !important;
      height: 0px !important;
      width: 0px !important;
    }
    .tab-btn-mobile {
      flex: 0 0 auto !important;
      flex-shrink: 0 !important;
      white-space: nowrap !important;
      padding: 9px 14px !important;
      font-size: 13px !important;
      border-radius: 10px !important;
    }

    /* ── Deposit tab ── */
    .dep-section { padding: 16px 14px !important; }
    .dep-paybox { margin-bottom: 18px !important; border-radius: 14px !important; }
    .dep-paybox-head { padding: 12px 14px !important; }
    .dep-method-row { display: grid !important; grid-template-columns: repeat(auto-fit, minmax(0, 1fr)) !important; gap: 8px !important; }
    .dep-method-row-pad { padding: 12px 12px 0 !important; }
    .dep-method-btn { padding: 10px 6px !important; font-size: 13px !important; text-align: center !important; white-space: nowrap !important; }
    .dep-long { display: none !important; }
    .dep-panel { padding: 12px !important; }
    .dep-upi-card { flex-direction: column !important; align-items: stretch !important; gap: 14px !important; padding: 14px !important; }
    .dep-qr { align-self: center !important; }
    .dep-qr img { width: 170px !important; height: 170px !important; }
    .dep-upi-info { min-width: 0 !important; }
    .dep-upi-row { flex-direction: column !important; align-items: stretch !important; }
    .dep-upi-row button { padding: 10px 14px !important; }
    .dep-cash-card { padding: 14px 12px !important; }
    .dep-cash-contact { padding: 12px 10px !important; }
    .dep-cash-row { flex-direction: column !important; align-items: stretch !important; padding: 12px 10px !important; }
    .dep-cash-actions { display: grid !important; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important; gap: 8px !important; }
    .dep-cash-actions a { padding: 10px 6px !important; font-size: 12px !important; white-space: normal !important; text-align: center !important; }
    .dep-paybox-note { padding: 10px 14px !important; }

    /* Clean 1-column layout on mobile (1 box per row) */
    .inv-grid {
      grid-template-columns: 1fr !important;
      gap: 14px !important;
    }

    /* Unique & Prominent Total Invested Card on Mobile */
    .total-invested-hero {
      grid-column: 1 / -1 !important;
      padding: 18px 16px !important;
      border-radius: 16px !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: center !important;
    }

    .total-invested-hero .hero-label {
      font-size: 13px !important;
      font-weight: 800 !important;
      text-transform: uppercase !important;
      letter-spacing: 0.5px !important;
    }

    .total-invested-hero .hero-val {
      font-size: 28px !important;
      font-weight: 950 !important;
      margin-top: 4px !important;
    }

    /* Prominent 1-box-per-row styling for mobile stat cards */
    .inv-card-mobile {
      padding: 16px 18px !important;
      border-radius: 16px !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
      min-height: 110px !important;
    }
    .inv-card-mobile .stat-val {
      font-size: 26px !important;
      font-weight: 950 !important;
      margin-top: 4px !important;
    }
    .inv-card-mobile .stat-label {
      font-size: 13px !important;
      font-weight: 800 !important;
      letter-spacing: 0.3px !important;
    }
    .hero-ref-bar {
      display: flex !important;
      flex-direction: column !important;
      align-items: stretch !important;
      gap: 10px !important;
    }
    .hero-ref-code-row {
      display: flex !important;
      justify-content: space-between !important;
      align-items: center !important;
      width: 100% !important;
    }
    .hero-ref-btn-row {
      display: grid !important;
      grid-template-columns: 1fr 1fr !important;
      gap: 8px !important;
      width: 100% !important;
    }
  }
  @media (max-width: 500px) { 
    .inv-grid { grid-template-columns: 1fr !important; gap: 12px !important; } 
  }

  /* ===== Referral Tab Mobile ===== */
  @media (max-width: 768px) {
    .referral-card-mobile {
      padding: 16px !important;
      border-radius: 14px !important;
      margin-bottom: 16px !important;
    }
    .referral-card-mobile .ref-header {
      flex-direction: column !important;
      align-items: flex-start !important;
      gap: 10px !important;
    }
    .referral-card-mobile .ref-code-row {
      flex-direction: column !important;
      align-items: flex-start !important;
      gap: 8px !important;
    }
    .referral-card-mobile .ref-code-row span {
      font-size: 20px !important;
    }
    .referral-card-mobile .ref-url-text {
      font-size: 12px !important;
      word-break: break-all !important;
    }
    .referral-card-mobile .ref-btn-row {
      flex-direction: column !important;
      gap: 10px !important;
    }
    .referral-card-mobile .ref-btn-row button {
      width: 100% !important;
      justify-content: center !important;
      font-size: 13px !important;
      padding: 11px 16px !important;
    }
  }

  /* ===== Tree Tab Mobile ===== */
  @media (max-width: 768px) {
    .tree-grid-mobile {
      grid-template-columns: 1fr !important;
      gap: 12px !important;
    }
    .tree-member-card-mobile {
      padding: 14px !important;
      border-radius: 12px !important;
    }
  }
`;
