import React, { useCallback, useEffect, useState } from "react";
import firmRegistration from "../assets/image.jpeg";
import panFront from "../assets/image1.jpeg";
import panBack from "../assets/image2.jpeg";

const DOCS = [
  {
    src: firmRegistration,
    title: "Firm Registration Certificate",
    sub: "Govt. of Andhra Pradesh · Registrar of Firms, Visakhapatnam",
    tag: "REGISTRATION",
    file: "SUN_Distributors_Firm_Registration.jpeg",
  },
  {
    src: panFront,
    title: "Company PAN Card (Front)",
    sub: "Income Tax Department · Govt. of India",
    tag: "PAN",
    file: "SUN_Distributors_PAN_Front.jpeg",
  },
  {
    src: panBack,
    title: "Company PAN Card (Back)",
    sub: "Income Tax Department · Govt. of India",
    tag: "PAN",
    file: "SUN_Distributors_PAN_Back.jpeg",
  },
];

/* Company documents gallery — click a card to open the full-size viewer */
export default function Documents() {
  const [open, setOpen] = useState(null); // index of the document being viewed

  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((d) => setOpen((i) => (i === null ? i : (i + d + DOCS.length) % DOCS.length)), []);

  // Keyboard: Esc closes, arrows switch documents; lock page scroll while viewer is open
  useEffect(() => {
    if (open === null) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, close, step]);

  const doc = open === null ? null : DOCS[open];

  return (
    <div style={s.outer} className="docs-page">
      <style>{`
        .docs-card { transition: transform .2s ease, box-shadow .2s ease !important; }
        .docs-card:hover { transform: translateY(-4px); box-shadow: 0 16px 36px rgba(15,23,42,.14) !important; }
        .docs-card:hover .docs-zoom { opacity: 1 !important; }
        @media (max-width: 640px) {
          .docs-page .docs-hero { padding: 18px 16px !important; }
          .docs-page .docs-hero-title { font-size: 20px !important; }
          .docs-page .docs-grid { grid-template-columns: 1fr !important; gap: 14px !important; }
          .docs-page .docs-thumb { height: 210px !important; }
          .docs-viewer-nav { width: 40px !important; height: 40px !important; font-size: 18px !important; }
        }
      `}</style>

      <div style={s.page}>
        <div style={s.hero} className="docs-hero no-wrap">
          
          <div>
            <div style={s.heroTitle} className="docs-hero-title">Company Documents</div>
            <div style={s.heroSub}>SUN Distributors — verified registration & tax documents</div>
          </div>
        </div>

        <div style={s.grid} className="docs-grid">
          {DOCS.map((d, i) => (
            <div
              key={d.file}
              className="docs-card"
              style={s.card}
              onClick={() => setOpen(i)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && setOpen(i)}
            >
              <div style={s.thumbWrap} className="docs-thumb">
                <img src={d.src} alt={d.title} style={s.thumb} />
                <div style={s.zoom} className="docs-zoom">Tap to view</div>
              </div>
              <div style={s.cardBody}>
                <span style={s.tag}>{d.tag}</span>
                <div style={s.cardTitle}>{d.title}</div>
                <div style={s.cardSub}>{d.sub}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {doc && (
        <div style={s.overlay} onClick={close}>
          <div style={s.viewerTop} onClick={(e) => e.stopPropagation()}>
            <div style={{ minWidth: 0 }}>
              <div style={s.viewerTitle}>{doc.title}</div>
              <div style={s.viewerCount}>{open + 1} / {DOCS.length}</div>
            </div>
            <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
              <a href={doc.src} download={doc.file} style={s.viewerBtn}>Download</a>
              <button type="button" style={s.viewerBtn} onClick={close} aria-label="Close">✕</button>
            </div>
          </div>

          <img src={doc.src} alt={doc.title} style={s.viewerImg} onClick={(e) => e.stopPropagation()} />

          <button
            type="button"
            className="docs-viewer-nav"
            style={{ ...s.nav, left: 12 }}
            onClick={(e) => { e.stopPropagation(); step(-1); }}
            aria-label="Previous document"
          >‹</button>
          <button
            type="button"
            className="docs-viewer-nav"
            style={{ ...s.nav, right: 12 }}
            onClick={(e) => { e.stopPropagation(); step(1); }}
            aria-label="Next document"
          >›</button>
        </div>
      )}
    </div>
  );
}

const s = {
  outer: { background: "#f4f6f8", minHeight: "100vh", fontFamily: "Segoe UI, Inter, system-ui, -apple-system, Arial", color: "#0f172a" },
  page: { maxWidth: 1200, margin: "0 auto", padding: "20px 16px 110px" },
  hero: {
    display: "flex", alignItems: "center", gap: 14, padding: "22px 24px", borderRadius: 18, marginBottom: 20, color: "#fff",
    background: "linear-gradient(135deg, #002b54 0%, #004b93 55%, #0284c7 100%)", boxShadow: "0 10px 26px rgba(0,75,147,.25)",
  },
  heroIcon: { width: 52, height: 52, borderRadius: 14, background: "rgba(255,255,255,.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, flexShrink: 0 },
  heroTitle: { fontSize: 24, fontWeight: 900 },
  heroSub: { fontSize: 13, opacity: 0.9, marginTop: 2 },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 18 },
  card: { background: "#fff", borderRadius: 16, border: "1px solid #e2e8f0", overflow: "hidden", cursor: "pointer", boxShadow: "0 6px 18px rgba(15,23,42,.06)" },
  thumbWrap: { position: "relative", height: 230, background: "#eef2f7", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  thumb: { maxWidth: "100%", maxHeight: "100%", objectFit: "contain", display: "block" },
  zoom: {
    position: "absolute", bottom: 10, right: 10, padding: "6px 12px", borderRadius: 999, fontSize: 12, fontWeight: 800,
    background: "rgba(15,23,42,.75)", color: "#fff", opacity: 0.85, transition: "opacity .2s ease",
  },
  cardBody: { padding: "14px 16px 16px" },
  tag: { display: "inline-block", fontSize: 10.5, fontWeight: 900, letterSpacing: 0.6, padding: "3px 9px", borderRadius: 999, background: "#e0f2fe", color: "#0369a1" },
  cardTitle: { fontSize: 16, fontWeight: 900, marginTop: 8 },
  cardSub: { fontSize: 12.5, color: "#64748b", marginTop: 3 },
  overlay: {
    position: "fixed", inset: 0, zIndex: 3000, background: "rgba(2,6,23,.92)",
    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "70px 12px 20px",
  },
  viewerTop: {
    position: "absolute", top: 0, left: 0, right: 0, display: "flex", justifyContent: "space-between", alignItems: "center",
    gap: 10, padding: "12px 14px", color: "#fff", background: "linear-gradient(180deg, rgba(0,0,0,.6), transparent)",
  },
  viewerTitle: { fontWeight: 800, fontSize: 15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  viewerCount: { fontSize: 12, opacity: 0.75 },
  viewerBtn: {
    padding: "8px 14px", borderRadius: 10, border: "1px solid rgba(255,255,255,.25)", background: "rgba(255,255,255,.12)",
    color: "#fff", fontWeight: 800, fontSize: 13, cursor: "pointer", textDecoration: "none", whiteSpace: "nowrap",
  },
  viewerImg: { maxWidth: "100%", maxHeight: "100%", objectFit: "contain", borderRadius: 8, boxShadow: "0 20px 60px rgba(0,0,0,.5)" },
  nav: {
    // top via calc (not transform) so the global button:active press animation doesn't make it jump
    position: "absolute", top: "calc(50% - 24px)", width: 48, height: 48, borderRadius: "50%",
    border: "none", background: "rgba(255,255,255,.18)", color: "#fff", fontSize: 26, fontWeight: 700, cursor: "pointer",
  },
};
