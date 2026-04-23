'use client'
import { useState, useEffect } from "react";

// ─── Workflow steps ───────────────────────────────────────────────────────────
const STEPS = [
  { step: "01", label: "O'Level Check", desc: "Verifies your subject grades meet minimum course requirements" },
  { step: "02", label: "JAMB Subjects", desc: "Confirms your subject combination matches the course" },
  { step: "03", label: "Cutoff Score", desc: "Compares your JAMB score against school and course cutoffs" },
];

const FEATURES = [
  { icon: "✦", label: "Accurate & Up-to-date", desc: "Cutoffs and requirements updated each admission cycle." },
  { icon: "◈", label: "School-specific Checks", desc: "Checks against your chosen university's actual cutoff score." },
  { icon: "◉", label: "Multiple Profiles", desc: "Save profiles and check eligibility for multiple courses." },
  { icon: "◇", label: "Full Breakdown", desc: "See exactly which requirement failed and why — not just pass or fail." },
];

// ─── Animated Checklist SVG Illustration ─────────────────────────────────────
function ChecklistIllustration() {
  return (
    <div style={{ position: "relative", width: 260, height: 300 }}>
      <style>{`
        @keyframes penDraw {
          0% { transform: translate(0,0) rotate(-25deg); }
          50% { transform: translate(8px, -8px) rotate(-20deg); }
          100% { transform: translate(0,0) rotate(-25deg); }
        }
        @keyframes checkAppear1 {
          0%,30% { stroke-dashoffset: 30; opacity:0; }
          50%,100% { stroke-dashoffset: 0; opacity:1; }
        }
        @keyframes checkAppear2 {
          0%,50% { stroke-dashoffset: 30; opacity:0; }
          70%,100% { stroke-dashoffset: 0; opacity:1; }
        }
        @keyframes checkAppear3 {
          0%,65% { stroke-dashoffset: 30; opacity:0; }
          85%,100% { stroke-dashoffset: 0; opacity:1; }
        }
        @keyframes floatDoc {
          0%,100% { transform: translateY(0px) rotate(-2deg); }
          50% { transform: translateY(-8px) rotate(-2deg); }
        }
        @keyframes glowPulse {
          0%,100% { opacity: 0.25; }
          50% { opacity: 0.5; }
        }
        .doc-float { animation: floatDoc 4s ease-in-out infinite; transform-origin: center; }
        .pen-anim { animation: penDraw 3s ease-in-out infinite; transform-origin: 90% 90%; }
        .check1 { stroke-dasharray: 30; animation: checkAppear1 3s ease-in-out infinite; }
        .check2 { stroke-dasharray: 30; animation: checkAppear2 3s ease-in-out infinite; }
        .check3 { stroke-dasharray: 30; animation: checkAppear3 3s ease-in-out infinite; }
        .glow-ring { animation: glowPulse 2.5s ease-in-out infinite; }
      `}</style>

      {/* Glow backdrop */}
      <div className="glow-ring" style={{
        position: "absolute", top: "50%", left: "50%",
        transform: "translate(-50%,-50%)",
        width: 200, height: 200,
        borderRadius: "50%",
        background: "radial-gradient(circle, rgba(16,185,129,0.18) 0%, transparent 70%)",
        pointerEvents: "none",
      }} />

      {/* Document + pen */}
      <svg width="260" height="300" viewBox="0 0 260 300" fill="none" className="doc-float">

        {/* Shadow */}
        <ellipse cx="115" cy="268" rx="68" ry="10" fill="rgba(0,0,0,0.25)" />

        {/* Paper */}
        <rect x="30" y="30" width="160" height="210" rx="10" fill="#0f172a" stroke="#1e3a5f" strokeWidth="1.5" />
        <rect x="30" y="30" width="160" height="210" rx="10" fill="url(#paperGrad)" />
        <defs>
          <linearGradient id="paperGrad" x1="30" y1="30" x2="190" y2="240" gradientUnits="userSpaceOnUse">
            <stop stopColor="#16213e" />
            <stop offset="1" stopColor="#0a1628" />
          </linearGradient>
        </defs>

        {/* Header bar */}
        <rect x="30" y="30" width="160" height="36" rx="10" fill="#1a2d4e" />
        <rect x="30" y="55" width="160" height="11" fill="#1a2d4e" />
        <text x="50" y="54" fontFamily="DM Serif Display, serif" fontSize="11" fill="#64b5f6" fontStyle="italic">CrossCheck</text>
        <circle cx="164" cy="48" r="5" fill="#10b981" opacity="0.9" />

        {/* Divider */}
        <line x1="50" y1="78" x2="170" y2="78" stroke="#1e3a5f" strokeWidth="1" />

        {/* Row 1 */}
        <rect x="50" y="92" width="16" height="16" rx="4" fill="#0e2444" stroke="#1e4976" strokeWidth="1.2" />
        <polyline className="check1" points="53,100 58,105 65,95" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <rect x="76" y="95" width="72" height="5" rx="2.5" fill="#1e3a5f" />
        <rect x="76" y="104" width="50" height="4" rx="2" fill="#1a3050" />

        {/* Row 2 */}
        <rect x="50" y="124" width="16" height="16" rx="4" fill="#0e2444" stroke="#1e4976" strokeWidth="1.2" />
        <polyline className="check2" points="53,132 58,137 65,127" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <rect x="76" y="127" width="80" height="5" rx="2.5" fill="#1e3a5f" />
        <rect x="76" y="136" width="55" height="4" rx="2" fill="#1a3050" />

        {/* Row 3 */}
        <rect x="50" y="156" width="16" height="16" rx="4" fill="#0e2444" stroke="#1e4976" strokeWidth="1.2" />
        <polyline className="check3" points="53,164 58,169 65,159" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <rect x="76" y="159" width="60" height="5" rx="2.5" fill="#1e3a5f" />
        <rect x="76" y="168" width="45" height="4" rx="2" fill="#1a3050" />

        {/* Score bar */}
        <rect x="50" y="195" width="120" height="20" rx="6" fill="#0e2444" stroke="#1e4976" strokeWidth="1" />
        <rect x="54" y="199" width="72" height="12" rx="4" fill="url(#scoreGrad)" />
        <defs>
          <linearGradient id="scoreGrad" x1="54" y1="0" x2="126" y2="0" gradientUnits="userSpaceOnUse">
            <stop stopColor="#059669" />
            <stop offset="1" stopColor="#10b981" />
          </linearGradient>
        </defs>
        <text x="132" y="208" fontSize="8" fill="#64b5f6" fontFamily="monospace">280</text>

        {/* Pen */}
        <g className="pen-anim">
          <rect x="140" y="185" width="10" height="60" rx="3" transform="rotate(-35 140 185)" fill="#c8a96e" />
          <rect x="137" y="183" width="10" height="14" rx="2" transform="rotate(-35 137 183)" fill="#b8954a" />
          <polygon points="136,240 146,235 141,250" transform="rotate(-35 141 242)" fill="#e8c87a" />
          <polygon points="138,248 144,244 141,255" transform="rotate(-35 141 252)" fill="#2d2d2d" />
        </g>

      </svg>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function CrossCheckLanding() {
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setChecked(true), 800);
    return () => clearTimeout(t);
  }, []);

  const stats = [
    { value: "200+", label: "Universities" },
    { value: "500+", label: "Courses" },
    { value: "10k+", label: "Checks done" },
    { value: "3", label: "Checks per result" },
    { value: "< 2min", label: "Time to check" },
    { value: "100%", label: "Free to use" },
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@300;400;500;600&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        .cc-root {
          font-family: 'DM Sans', sans-serif;
          background: #fafaf9;
          min-height: 100vh;
          color: #1a1917;
        }

        /* ── Header ── */
        .cc-header {
          border-bottom: 1px solid #e5e3de;
          background: #fafaf9;
          padding: 0 2rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
          height: 60px;
          position: sticky;
          top: 0;
          z-index: 20;
        }
        .cc-breadcrumb {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          color: #8a8780;
        }
        .cc-breadcrumb span { color: #1a1917; font-weight: 500; }
        .cc-breadcrumb svg { color: #c5c0b8; }

        .cc-header-badge {
          display: flex;
          align-items: center;
          gap: 6px;
          background: #f0fdf9;
          border: 1px solid #6ee7b7;
          border-radius: 20px;
          padding: 3px 10px;
          font-size: 12px;
          color: #065f46;
          font-weight: 500;
        }
        .cc-dot {
          width: 7px; height: 7px;
          border-radius: 50%;
          display: inline-block;
          flex-shrink: 0;
        }
        .cc-dot.green { background: #10b981; }
        .cc-dot.gray  { background: #d1d5db; }

        /* ── Hero ── */
        .cc-hero {
          position: relative;
          overflow: hidden;
          background: #060e1c;
          border-bottom: 1px solid #1a2d4e;
          padding: 0;
          display: grid;
          grid-template-columns: 1fr 320px;
          min-height: 360px;
          align-items: center;
        }
        @media (max-width: 820px) {
          .cc-hero { grid-template-columns: 1fr; }
          .cc-hero-visual { display: none; }
        }

        /* Starfield */
        .cc-hero::before {
          content: '';
          position: absolute;
          inset: 0;
          background-image:
            radial-gradient(1px 1px at 15% 20%, rgba(255,255,255,0.35) 0%, transparent 100%),
            radial-gradient(1px 1px at 42% 55%, rgba(255,255,255,0.25) 0%, transparent 100%),
            radial-gradient(1.5px 1.5px at 70% 30%, rgba(255,255,255,0.3) 0%, transparent 100%),
            radial-gradient(1px 1px at 88% 70%, rgba(255,255,255,0.2) 0%, transparent 100%),
            radial-gradient(1px 1px at 25% 80%, rgba(255,255,255,0.2) 0%, transparent 100%),
            radial-gradient(1px 1px at 60% 10%, rgba(255,255,255,0.15) 0%, transparent 100%),
            radial-gradient(2px 2px at 5% 50%, rgba(16,185,129,0.4) 0%, transparent 100%),
            radial-gradient(2px 2px at 95% 15%, rgba(59,130,246,0.3) 0%, transparent 100%);
          pointer-events: none;
          z-index: 0;
        }

        /* Gradient fade at bottom */
        .cc-hero::after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 0; right: 0;
          height: 80px;
          background: linear-gradient(to bottom, transparent, #060e1c 90%);
          pointer-events: none;
          z-index: 1;
        }

        /* Left fade from center */
        .cc-hero-fade {
          position: absolute;
          inset: 0;
          background: radial-gradient(ellipse at 30% 50%, rgba(16,185,129,0.07) 0%, transparent 60%),
                      radial-gradient(ellipse at 80% 50%, rgba(6,14,28,0.8) 0%, transparent 60%);
          z-index: 1;
          pointer-events: none;
        }

        .cc-hero-content {
          position: relative;
          z-index: 2;
          padding: 3.5rem 2rem 3.5rem 2.5rem;
        }
        .cc-hero-eyebrow {
          font-size: 11px;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #10b981;
          font-weight: 600;
          margin-bottom: 14px;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .cc-hero-eyebrow::before {
          content: '';
          display: inline-block;
          width: 24px; height: 1px;
          background: #10b981;
        }
        .cc-hero-title {
          font-family: 'DM Serif Display', serif;
          font-size: clamp(2rem, 3.5vw, 2.8rem);
          font-weight: 400;
          line-height: 1.18;
          color: #f0f4ff;
          margin: 0 0 16px;
          max-width: 440px;
        }
        .cc-hero-title em {
          font-style: italic;
          color: #10b981;
        }
        .cc-hero-sub {
          font-size: 15px;
          color: #94a3b8;
          line-height: 1.65;
          max-width: 400px;
          font-weight: 300;
          margin-bottom: 28px;
        }
        .cc-hero-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }
        .cc-btn-primary {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #10b981;
          color: #fff;
          font-family: 'DM Sans', sans-serif;
          font-size: 14px;
          font-weight: 600;
          padding: 10px 20px;
          border-radius: 8px;
          border: none;
          cursor: pointer;
          text-decoration: none;
          transition: background 0.15s, transform 0.1s;
        }
        .cc-btn-primary:hover { background: #059669; transform: translateY(-1px); }
        .cc-btn-ghost {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: transparent;
          color: #94a3b8;
          font-family: 'DM Sans', sans-serif;
          font-size: 14px;
          font-weight: 500;
          padding: 10px 18px;
          border-radius: 8px;
          border: 1px solid #1e3a5f;
          cursor: pointer;
          text-decoration: none;
          transition: border-color 0.15s, color 0.15s;
        }
        .cc-btn-ghost:hover { border-color: #3b82f6; color: #93c5fd; }

        .cc-hero-visual {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 2rem 1rem;
          height: 100%;
        }

        /* ── Stats strip ── */
        .cc-stats {
          display: flex;
          border-bottom: 1px solid #e5e3de;
          background: #fff;
          overflow-x: auto;
        }
        .cc-stat-item {
          padding: 1.25rem 2rem;
          border-right: 1px solid #e5e3de;
          min-width: 130px;
          flex-shrink: 0;
        }
        .cc-stat-item:last-child { border-right: none; }
        .cc-stat-value {
          font-family: 'DM Serif Display', serif;
          font-size: 1.75rem;
          color: #1a1917;
          line-height: 1;
          margin-bottom: 4px;
        }
        .cc-stat-label {
          font-size: 12px;
          color: #8a8780;
          font-weight: 400;
        }

        /* ── Body ── */
        .cc-body {
          display: grid;
          grid-template-columns: 1fr 300px;
          align-items: start;
        }
        @media (max-width: 900px) {
          .cc-body { grid-template-columns: 1fr; }
          .cc-sidebar { display: none; }
        }

        /* ── Main modules ── */
        .cc-main {
          padding: 2rem;
          border-right: 1px solid #e5e3de;
        }
        .cc-section-label {
          font-size: 11px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #8a8780;
          font-weight: 600;
          margin-bottom: 1rem;
        }

        /* ── Feature grid ── */
        .cc-feature-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
          gap: 1px;
          background: #e5e3de;
          border: 1px solid #e5e3de;
          border-radius: 10px;
          overflow: hidden;
          margin-bottom: 2rem;
        }
        .cc-feature-card {
          background: #fff;
          padding: 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 10px;
          transition: background 0.15s;
        }
        .cc-feature-card:hover { background: #f7f5f2; }
        .cc-feature-icon {
          width: 40px; height: 40px;
          border-radius: 8px;
          background: #f0fdf9;
          border: 1px solid #a7f3d0;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
          color: #10b981;
          flex-shrink: 0;
        }
        .cc-feature-label {
          font-size: 14px;
          font-weight: 600;
          color: #1a1917;
        }
        .cc-feature-desc {
          font-size: 13px;
          color: #6b6762;
          line-height: 1.5;
        }

        /* ── CTA block ── */
        .cc-cta-block {
          background: #060e1c;
          border: 1px solid #1a2d4e;
          border-radius: 12px;
          padding: 2rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
        }
        .cc-cta-title {
          font-family: 'DM Serif Display', serif;
          font-size: 1.3rem;
          color: #f0f4ff;
          font-weight: 400;
          margin-bottom: 6px;
        }
        .cc-cta-sub {
          font-size: 13px;
          color: #64748b;
          font-weight: 300;
        }

        /* ── Sidebar ── */
        .cc-sidebar {
          padding: 2rem 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 2rem;
        }
        .cc-sidebar-title {
          font-size: 11px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #8a8780;
          font-weight: 600;
          margin-bottom: 1rem;
        }

        /* ── Context block ── */
        .cc-context-block {
          background: #fff;
          border: 1px solid #e5e3de;
          border-radius: 10px;
          overflow: hidden;
        }
        .cc-context-row {
          padding: 0.85rem 1rem;
          border-bottom: 1px solid #f0ede8;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .cc-context-row:last-child { border-bottom: none; }
        .cc-context-key { font-size: 12px; color: #8a8780; }
        .cc-context-val { font-size: 13px; font-weight: 500; color: #1a1917; }
        .cc-context-val.green { color: #059669; display: flex; align-items: center; gap: 5px; }
        .cc-context-val.muted { color: #8a8780; }

        /* ── Workflow ── */
        .cc-workflow {
          background: #fff;
          border: 1px solid #e5e3de;
          border-radius: 10px;
          overflow: hidden;
        }
        .cc-workflow-step {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 0.9rem 1rem;
          border-bottom: 1px solid #f0ede8;
          transition: background 0.12s;
        }
        .cc-workflow-step:hover { background: #f9f8f6; }
        .cc-workflow-step:last-child { border-bottom: none; }
        .cc-step-num {
          font-size: 10px;
          font-weight: 600;
          color: #b5b2ac;
          font-family: 'DM Serif Display', serif;
          margin-top: 2px;
          min-width: 18px;
        }
        .cc-step-label { font-size: 13px; font-weight: 500; color: #1a1917; margin-bottom: 1px; }
        .cc-step-desc { font-size: 11.5px; color: #8a8780; line-height: 1.4; }

        .cc-step-icon {
          width: 28px; height: 28px;
          border-radius: 6px;
          display: flex; align-items: center; justify-content: center;
          font-size: 13px;
          flex-shrink: 0;
        }
        .cc-step-icon.blue   { background: #eff6ff; color: #2563eb; }
        .cc-step-icon.purple { background: #f5f3ff; color: #7c3aed; }
        .cc-step-icon.green  { background: #f0fdf4; color: #059669; }

        /* ── Quick actions ── */
        .cc-quick { display: flex; flex-direction: column; gap: 6px; }
        .cc-quick-btn {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.7rem 1rem;
          border-radius: 8px;
          border: 1px solid #e5e3de;
          background: #fff;
          font-size: 13px;
          font-weight: 500;
          color: #3a3733;
          text-decoration: none;
          transition: border-color 0.12s, background 0.12s;
          cursor: pointer;
          font-family: 'DM Sans', sans-serif;
        }
        .cc-quick-btn:hover { border-color: #10b981; background: #f0fdf9; color: #065f46; }

        /* ── Eligibility badge (sidebar) ── */
        .cc-elig-card {
          background: #060e1c;
          border: 1px solid #1e3a5f;
          border-radius: 10px;
          padding: 1.25rem;
        }
        .cc-elig-title {
          font-family: 'DM Serif Display', serif;
          font-size: 1rem;
          color: #e2e8f0;
          margin-bottom: 4px;
        }
        .cc-elig-sub {
          font-size: 12px;
          color: #475569;
          line-height: 1.5;
          margin-bottom: 14px;
        }
        .cc-elig-scores {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-bottom: 14px;
        }
        .cc-score-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .cc-score-label { font-size: 11px; color: #64748b; }
        .cc-score-bar-wrap {
          flex: 1;
          margin: 0 10px;
          height: 4px;
          background: #1e3a5f;
          border-radius: 2px;
          overflow: hidden;
        }
        .cc-score-bar { height: 100%; border-radius: 2px; }
        .cc-score-val { font-size: 11px; font-weight: 600; color: #94a3b8; min-width: 30px; text-align: right; }

        @media (max-width: 640px) {
          .cc-header { padding: 0 1rem; }
          .cc-hero-content { padding: 2.5rem 1rem 2rem; }
          .cc-main { padding: 1.5rem 1rem; }
          .cc-stat-item { padding: 1rem 1.25rem; min-width: 110px; }
        }
      `}</style>

      <div className="cc-root">

        {/* ── Header ── */}
        <header className="cc-header">
          <nav className="cc-breadcrumb">
            <span style={{ color: "#8a8780" }}>Dashboard</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            <span>CrossCheck</span>
          </nav>
          <div className="cc-header-badge">
            <span className="cc-dot green" />
            KrossCheck · Powered
          </div>
        </header>

        {/* ── Hero ── */}
        <section className="cc-hero">
          <div className="cc-hero-fade" />
          <div className="cc-hero-content">
            <p className="cc-hero-eyebrow">Eligibility Checker</p>
            <h1 className="cc-hero-title">
              Know if you qualify<br />
              <em>before you apply.</em>
            </h1>
            <p className="cc-hero-sub">
              CrossCheck verifies your O'Level grades, JAMB subject combination,
              and score against real university cutoffs — in seconds.
            </p>
            <div className="cc-hero-actions">
              <a href="/dashboard/crosscheck/check" className="cc-btn-primary">
                Start Eligibility Check
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
              </a>
              <a href="/dashboard/crosscheck/history" className="cc-btn-ghost">
                View My History
              </a>
            </div>
          </div>
          <div className="cc-hero-visual">
            <ChecklistIllustration />
          </div>
        </section>

        {/* ── Stats strip ── */}
        <div className="cc-stats">
          {stats.map((s) => (
            <div key={s.label} className="cc-stat-item">
              <div className="cc-stat-value">{s.value}</div>
              <div className="cc-stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* ── Body ── */}
        <div className="cc-body">

          {/* ── Main ── */}
          <main className="cc-main">

            {/* Features */}
            <p className="cc-section-label">What CrossCheck verifies</p>
            <div className="cc-feature-grid">
              {FEATURES.map((f) => (
                <div key={f.label} className="cc-feature-card">
                  <div className="cc-feature-icon">{f.icon}</div>
                  <p className="cc-feature-label">{f.label}</p>
                  <p className="cc-feature-desc">{f.desc}</p>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="cc-cta-block">
              <div>
                <p className="cc-cta-title">Ready to check your eligibility?</p>
                <p className="cc-cta-sub">Takes less than 2 minutes. No account required for a quick check.</p>
              </div>
              <a href="/dashboard/crosscheck/check" className="cc-btn-primary">
                Get Started
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
              </a>
            </div>

          </main>

          {/* ── Sidebar ── */}
          <aside className="cc-sidebar">

            {/* Check status */}
            <div>
              <p className="cc-sidebar-title">Check Summary</p>
              <div className="cc-context-block">
                {[
                  { key: "O'Level grades", val: "Not checked", green: false },
                  { key: "JAMB subjects", val: "Not checked", green: false },
                  { key: "Cutoff score", val: "Not checked", green: false },
                  { key: "Overall result", val: "Pending", green: false },
                ].map((r) => (
                  <div key={r.key} className="cc-context-row">
                    <span className="cc-context-key">{r.key}</span>
                    <span className={`cc-context-val ${r.green ? "green" : "muted"}`}>
                      {r.green && <span className="cc-dot green" />}
                      {r.val}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Eligibility preview */}
            <div>
              <p className="cc-sidebar-title">Sample Score Breakdown</p>
              <div className="cc-elig-card">
                <p className="cc-elig-title">University of Lagos</p>
                <p className="cc-elig-sub">Medicine & Surgery · 2024/2025</p>
                <div className="cc-elig-scores">
                  {[
                    { label: "O'Level", pct: 80, val: "B3+", color: "#10b981" },
                    { label: "JAMB", pct: 72, val: "289", color: "#3b82f6" },
                    { label: "Cutoff", pct: 65, val: "280", color: "#8b5cf6" },
                  ].map((s) => (
                    <div key={s.label} className="cc-score-row">
                      <span className="cc-score-label">{s.label}</span>
                      <div className="cc-score-bar-wrap">
                        <div className="cc-score-bar" style={{ width: `${s.pct}%`, background: s.color }} />
                      </div>
                      <span className="cc-score-val">{s.val}</span>
                    </div>
                  ))}
                </div>
                <a href="/dashboard/crosscheck/check" className="cc-btn-primary" style={{ width: "100%", justifyContent: "center", fontSize: 13 }}>
                  Run your check
                </a>
              </div>
            </div>

            {/* 3-step workflow */}
            <div>
              <p className="cc-sidebar-title">How It Works</p>
              <div className="cc-workflow">
                {STEPS.map((w, i) => (
                  <div key={w.step} className="cc-workflow-step">
                    <div className={`cc-step-icon ${["blue","purple","green"][i]}`}>
                      {["🎓","🎯","📈"][i]}
                    </div>
                    <div>
                      <div className="cc-step-label">{w.label}</div>
                      <div className="cc-step-desc">{w.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick actions */}
            <div>
              <p className="cc-sidebar-title">Quick Actions</p>
              <div className="cc-quick">
                {[
                  "Start new check",
                  "View check history",
                  "Compare courses",
                  "Browse universities",
                  "Update my profile",
                ].map((label) => (
                  <a key={label} href="#" className="cc-quick-btn">
                    {label}
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                  </a>
                ))}
              </div>
            </div>

          </aside>
        </div>
      </div>
    </>
  );
}