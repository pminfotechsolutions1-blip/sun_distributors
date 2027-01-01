import React from "react";
import sun from "../assets/sun.png";

/**
 * LogoSpinner
 * @param {string}  size    - "sm" | "md" | "lg"  (default "md")
 * @param {string}  label   - Optional text below the spinner
 * @param {boolean} inline  - If true renders inline (for inside buttons)
 */
export default function LogoSpinner({ size = "md", label = "", inline = false }) {
    const dim = size === "sm" ? 20 : size === "lg" ? 64 : 36;
    const ring = dim + (size === "sm" ? 6 : size === "lg" ? 14 : 10);
    const border = size === "sm" ? 2 : size === "lg" ? 4 : 3;

    const wrapStyle = inline
        ? { display: "inline-flex", alignItems: "center", gap: 8, verticalAlign: "middle" }
        : {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            padding: "16px 0",
        };

    return (
        <>
            <style>{`
        @keyframes logo-spin  { from { transform: rotate(0deg);   } to { transform: rotate(360deg);  } }
        @keyframes ring-spin  { from { transform: rotate(0deg);   } to { transform: rotate(-360deg); } }
        @keyframes logo-pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.75; } }

        .ls-ring {
          border-radius: 50%;
          border-style: solid;
          border-color: transparent;
          border-top-color: #c9a84c;
          border-right-color: rgba(201,168,76,0.35);
          animation: ring-spin 0.9s cubic-bezier(0.6,0.2,0.4,0.8) infinite;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .ls-logo {
          border-radius: 50%;
          object-fit: contain;
          animation: logo-spin 1.6s linear infinite, logo-pulse 1.6s ease-in-out infinite;
        }
        .ls-label {
          font-size: 13px;
          font-weight: 700;
          color: #475569;
          letter-spacing: 0.3px;
        }
      `}</style>

            <span style={wrapStyle}>
                <span
                    className="ls-ring"
                    style={{
                        width: ring,
                        height: ring,
                        borderWidth: border,
                    }}
                >
                    <img
                        src={sun}
                        alt="Loading…"
                        className="ls-logo"
                        style={{ width: dim, height: dim }}
                    />
                </span>
                {label && !inline && <span className="ls-label">{label}</span>}
            </span>
        </>
    );
}
