import React, { useState, useEffect } from "react";

export default function OfflineDetector() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [checking, setChecking] = useState(false);
  const [checkMessage, setCheckMessage] = useState("");

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      setCheckMessage("");
    };

    const handleOffline = () => {
      setIsOffline(true);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleRetry = async () => {
    setChecking(true);
    setCheckMessage("");
    
    // Quick ping attempt to verify connectivity
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      
      await fetch("https://www.google.com/favicon.ico", {
        mode: "no-cors",
        cache: "no-store",
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      setIsOffline(false);
    } catch {
      if (navigator.onLine) {
        // Fallback test
        setIsOffline(false);
      } else {
        setIsOffline(true);
        setCheckMessage("Still offline. Please check your network cables or Wi-Fi.");
      }
    } finally {
      setChecking(false);
    }
  };

  if (!isOffline) return null;

  return (
    <div style={styles.overlay}>
      <style>{cssAnimations}</style>
      <div style={styles.container}>
        {/* Animated Offline Icon */}
        <div style={styles.iconCircle}>
          
          
        </div>

        {/* Header Text */}
        <h1 style={styles.title}>No Internet Connection</h1>
        <p style={styles.subtitle}>
          You are currently offline. Please check your network connection, Wi-Fi, or mobile data to continue using the application.
        </p>

        {/* Retry Button */}
        <button 
          type="button" 
          style={styles.retryBtn} 
          onClick={handleRetry} 
          disabled={checking}
        >
          {checking ? (
            <>
              <span style={styles.spinner} /> Checking Connection...
            </>
          ) : (
            <>Retry Connection</>
          )}
        </button>

        {checkMessage && <div style={styles.alertMsg}>{checkMessage}</div>}

        {/* Network Troubleshooting Tips */}
        <div style={styles.tipsBox}>
          <div style={styles.tipsTitle}>Troubleshooting Tips:</div>
          <ul style={styles.tipsList}>
            <li>Check if your Wi-Fi or Mobile Data is turned on</li>
            <li>Verify router cables or mobile signal strength</li>
            <li>Ensure Airplane mode is disabled</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999999,
    background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
    color: "#ffffff",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "24px 16px",
    fontFamily: "Segoe UI, Inter, system-ui, -apple-system, Roboto, sans-serif",
    boxSizing: "border-box",
  },
  container: {
    maxWidth: 480,
    width: "100%",
    background: "rgba(255, 255, 255, 0.05)",
    backdropFilter: "blur(16px)",
    WebkitBackdropFilter: "blur(16px)",
    border: "1px solid rgba(255, 255, 255, 0.12)",
    borderRadius: 24,
    padding: "40px 28px",
    textAlign: "center",
    boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
    animation: "fadeInUp 0.4s ease-out forwards",
  },
  iconCircle: {
    position: "relative",
    width: 90,
    height: 90,
    borderRadius: "50%",
    background: "radial-gradient(circle, rgba(239, 68, 68, 0.2) 0%, rgba(239, 68, 68, 0.05) 70%)",
    border: "2px solid rgba(239, 68, 68, 0.4)",
    display: "grid",
    placeItems: "center",
    margin: "0 auto 24px",
    animation: "pulseRed 2s infinite ease-in-out",
  },
  wifiIcon: {
    fontSize: 40,
    filter: "grayscale(60%)",
  },
  crossBadge: {
    position: "absolute",
    bottom: -4,
    right: -4,
    background: "#ef4444",
    color: "#ffffff",
    fontSize: 14,
    fontWeight: 900,
    width: 28,
    height: 28,
    borderRadius: "50%",
    display: "grid",
    placeItems: "center",
    border: "3px solid #0f172a",
    boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
  },
  title: {
    fontSize: 24,
    fontWeight: 900,
    margin: "0 0 12px 0",
    letterSpacing: "-0.5px",
    color: "#ffffff",
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 1.6,
    color: "#94a3b8",
    margin: "0 0 28px 0",
    fontWeight: 500,
  },
  retryBtn: {
    width: "100%",
    padding: "14px 20px",
    borderRadius: 14,
    border: "none",
    background: "linear-gradient(135deg, #c9a84c 0%, #eab308 100%)",
    color: "#0f172a",
    fontSize: 15,
    fontWeight: 900,
    cursor: "pointer",
    boxShadow: "0 4px 20px rgba(234, 179, 8, 0.3)",
    transition: "transform 0.2s ease, boxShadow 0.2s ease",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  spinner: {
    width: 16,
    height: 16,
    borderRadius: "50%",
    border: "2px solid rgba(15, 23, 42, 0.3)",
    borderTopColor: "#0f172a",
    animation: "spin 0.8s linear infinite",
  },
  alertMsg: {
    marginTop: 16,
    padding: "10px 14px",
    borderRadius: 10,
    background: "rgba(239, 68, 68, 0.15)",
    border: "1px solid rgba(239, 68, 68, 0.3)",
    color: "#fca5a5",
    fontSize: 13,
    fontWeight: 600,
  },
  tipsBox: {
    marginTop: 28,
    paddingTop: 20,
    borderTop: "1px solid rgba(255, 255, 255, 0.1)",
    textAlign: "left",
  },
  tipsTitle: {
    fontSize: 13,
    fontWeight: 800,
    color: "#cbd5e1",
    marginBottom: 10,
  },
  tipsList: {
    margin: 0,
    paddingLeft: 20,
    fontSize: 12,
    color: "#94a3b8",
    lineHeight: 1.7,
  },
};

const cssAnimations = `
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  @keyframes pulseRed {
    0%, 100% { transform: scale(1); boxShadow: 0 0 0 0 rgba(239, 68, 68, 0.4); }
    50% { transform: scale(1.04); boxShadow: 0 0 20px 6px rgba(239, 68, 68, 0.2); }
  }
  @keyframes fadeInUp {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }
`;
