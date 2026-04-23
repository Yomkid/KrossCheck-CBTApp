'use client'
import { useState, useEffect } from "react";

// ─── Mock summary data shape (matches /crosscheck/summary endpoint) ───────────
// Replace with: crosscheckService.summary.get()
const MOCK_SUMMARY = {
  overview: {
    totalSchools: 214,
    activeSchools: 198,
    totalCourses: 512,
    activeCourses: 487,
    totalSubjects: 43,
    totalProfiles: 3841,
    totalChecks: 11204,
    eligibleChecks: 5430,
    partialChecks: 2210,
    notEligibleChecks: 3564,
    completionRate: 68,
    recentChecks7Days: 342,
  },
  topPerforming: {
    courses: [
      { id: "1", name: "Medicine & Surgery", category: "Health Sciences", checkCount: 1820 },
      { id: "2", name: "Law", category: "Law", checkCount: 1340 },
      { id: "3", name: "Computer Science", category: "Sciences", checkCount: 1102 },
      { id: "4", name: "Engineering", category: "Engineering", checkCount: 980 },
      { id: "5", name: "Accounting", category: "Management Sciences", checkCount: 760 },
    ],
  },
};

const STEPS = [
  {
    num: "01", icon: "🎓",
    color: "#eff6ff", border: "#dbeafe", accent: "#2563eb",
    label: "O'Level Check",
    desc: "Verifies your subject grades meet minimum course requirements",
  },
  {
    num: "02", icon: "🎯",
    color: "#f0f9ff", border: "#bae6fd", accent: "#0284c7",
    label: "JAMB Subjects",
    desc: "Confirms your subject combination matches the course",
  },
  {
    num: "03", icon: "📊",
    color: "#eef2ff", border: "#c7d2fe", accent: "#4f46e5",
    label: "Cutoff Score",
    desc: "Compares your JAMB score against your school's actual cutoff",
  },
];

// ─── Animated mock eligibility UI ────────────────────────────────────────────
function MockEligibilityUI() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => (n + 1) % 4), 1400);
    return () => clearTimeout(t);
  }, []);

  const gates = [
    { label: "O'Level", done: tick >= 1, color: "#2563eb" },
    { label: "JAMB Subjects", done: tick >= 2, color: "#0284c7" },
    { label: "Cutoff Score", done: tick >= 3, color: "#4f46e5" },
  ];

  return (
    <div style={{
      width: 300, background: "#fff", borderRadius: 14,
      border: "1px solid #e2e8f0",
      boxShadow: "0 24px 64px rgba(37,99,235,0.13), 0 4px 16px rgba(0,0,0,0.06)",
      overflow: "hidden", fontFamily: "'DM Sans', sans-serif",
    }}>
      <div style={{ background: "#1e3a8a", padding: "14px 18px", display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#60a5fa" }} />
        <span style={{ fontSize: 12, color: "#bfdbfe", fontWeight: 500 }}>CrossCheck · Eligibility Result</span>
        <div style={{ marginLeft: "auto", display: "flex", gap: 5 }}>
          {["#ef4444","#f59e0b","#22c55e"].map((c, i) => (
            <div key={i} style={{ width: 8, height: 8, borderRadius: "50%", background: c, opacity: 0.7 }} />
          ))}
        </div>
      </div>
      <div style={{ padding: "14px 18px 10px", borderBottom: "1px solid #f1f5f9" }}>
        <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 4 }}>Checking eligibility for</div>
        <div style={{ fontSize: 14, fontWeight: 600, color: "#0f172a" }}>Medicine & Surgery</div>
        <div style={{ fontSize: 11, color: "#64748b" }}>University of Lagos · 2024/25</div>
      </div>
      <div style={{ padding: "12px 18px", display: "flex", flexDirection: "column", gap: 8 }}>
        {gates.map((g) => (
          <div key={g.label} style={{
            display: "flex", alignItems: "center", gap: 10,
            padding: "8px 12px", borderRadius: 8,
            background: g.done ? "#eff6ff" : "#f8fafc",
            border: `1px solid ${g.done ? "#bfdbfe" : "#e2e8f0"}`,
            transition: "all 0.4s ease",
          }}>
            <div style={{
              width: 22, height: 22, borderRadius: "50%",
              background: g.done ? g.color : "#e2e8f0",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "background 0.4s", flexShrink: 0,
            }}>
              {g.done ? (
                <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                  <polyline points="2,6 5,9 10,3" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              ) : (
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#cbd5e1" }} />
              )}
            </div>
            <span style={{ fontSize: 12, fontWeight: 500, color: g.done ? "#1e3a8a" : "#94a3b8", flex: 1 }}>
              {g.label}
            </span>
            <span style={{ fontSize: 10, fontWeight: 600, color: g.done ? g.color : "#cbd5e1" }}>
              {g.done ? "PASS" : "—"}
            </span>
          </div>
        ))}
      </div>
      <div style={{
        margin: "0 18px 16px", padding: "10px 14px", borderRadius: 8,
        background: tick === 3 ? "#eff6ff" : "#f8fafc",
        border: `1px solid ${tick === 3 ? "#bfdbfe" : "#e2e8f0"}`,
        transition: "all 0.4s",
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div>
          <div style={{ fontSize: 10, color: "#94a3b8", marginBottom: 2 }}>Overall Result</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: tick === 3 ? "#1d4ed8" : "#94a3b8", transition: "color 0.4s" }}>
            {tick === 3 ? "✓ Eligible" : "Checking..."}
          </div>
        </div>
        <div style={{
          width: 36, height: 36, borderRadius: "50%",
          background: tick === 3 ? "#2563eb" : "#e2e8f0",
          display: "flex", alignItems: "center", justifyContent: "center",
          transition: "background 0.4s",
        }}>
          {tick === 3 ? (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <polyline points="3,8 6.5,11.5 13,4.5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          ) : (
            <div style={{
              width: 14, height: 14, borderRadius: "50%",
              border: "2px solid #cbd5e1", borderTopColor: "#2563eb",
              animation: "ccSpin 0.8s linear infinite",
            }} />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main ────────────────────────────────────────────────────────────────────
export default function CrossCheckLanding() {
  const summary = MOCK_SUMMARY;

  const eligibilityRate = summary.overview.totalChecks > 0
    ? Math.round((summary.overview.eligibleChecks / summary.overview.totalChecks) * 100)
    : 0;

  const stats = [
    { value: summary.overview.totalChecks.toLocaleString(), label: "Checks performed", blue: true },
    { value: `${eligibilityRate}%`, label: "Eligibility rate", blue: true },
    { value: summary.overview.activeSchools.toString(), label: "Universities" },
    { value: summary.overview.activeCourses.toString(), label: "Courses" },
    { value: summary.overview.totalSubjects.toString(), label: "Subjects tracked" },
    { value: summary.overview.recentChecks7Days.toString(), label: "Checks this week" },
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        @keyframes ccSpin { to { transform: rotate(360deg); } }

        .cc-root {
          font-family: 'DM Sans', sans-serif;
          background: #fafaf9; min-height: 100vh; color: #1a1917;
        }

        /* Header */
        .cc-header {
          border-bottom: 1px solid #e5e3de; background: #fafaf9;
          padding: 0 2rem;
          display: flex; align-items: center; justify-content: space-between;
          height: 60px; position: sticky; top: 0; z-index: 20;
        }
        .cc-breadcrumb { display: flex; align-items: center; gap: 6px; font-size: 13px; color: #8a8780; }
        .cc-breadcrumb .active { color: #1a1917; font-weight: 500; }
        .cc-badge {
          display: flex; align-items: center; gap: 6px;
          background: #eff6ff; border: 1px solid #bfdbfe;
          border-radius: 20px; padding: 3px 10px;
          font-size: 12px; color: #1d4ed8; font-weight: 500;
        }
        .cc-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
        .cc-dot.blue  { background: #3b82f6; }
        .cc-dot.green { background: #22c55e; }
        .cc-dot.amber { background: #f59e0b; }
        .cc-dot.gray  { background: #d1d5db; }
        .cc-dot.red   { background: #ef4444; }

        /* Hero */
        .cc-hero {
          position: relative; background: #f0f6ff;
          border-bottom: 1px solid #dbeafe;
          display: grid; grid-template-columns: 1fr auto;
          min-height: 340px; align-items: center; overflow: hidden;
        }
        @media (max-width: 820px) {
          .cc-hero { grid-template-columns: 1fr; }
          .cc-hero-visual { display: none; }
        }
        .cc-hero::before {
          content: '';
          position: absolute; inset: 0;
          background-image:
            linear-gradient(rgba(37,99,235,0.045) 1px, transparent 1px),
            linear-gradient(90deg, rgba(37,99,235,0.045) 1px, transparent 1px);
          background-size: 40px 40px;
          pointer-events: none; z-index: 0;
        }
        .cc-hero::after {
          content: '';
          position: absolute; top: -80px; right: 260px;
          width: 520px; height: 520px; border-radius: 50%;
          background: radial-gradient(circle, rgba(37,99,235,0.07) 0%, transparent 65%);
          pointer-events: none; z-index: 0;
        }
        .cc-hero-content { position: relative; z-index: 1; padding: 3.5rem 2rem 3.5rem 2.5rem; }
        .cc-hero-eyebrow {
          font-size: 11px; letter-spacing: 0.12em;
          text-transform: uppercase; color: #2563eb; font-weight: 600;
          margin-bottom: 14px; display: flex; align-items: center; gap: 8px;
        }
        .cc-hero-eyebrow::before { content:''; display:inline-block; width:24px; height:1px; background:#2563eb; }
        .cc-hero-title {
          font-family: 'DM Serif Display', serif;
          font-size: clamp(1.9rem, 3.2vw, 2.7rem);
          font-weight: 400; line-height: 1.18; color: #0f172a;
          margin: 0 0 16px; max-width: 440px;
        }
        .cc-hero-title em { font-style: italic; color: #2563eb; }
        .cc-hero-sub {
          font-size: 15px; color: #475569; line-height: 1.65;
          max-width: 400px; font-weight: 300; margin-bottom: 28px;
        }
        .cc-hero-actions { display: flex; gap: 10px; flex-wrap: wrap; }
        .cc-hero-visual { position: relative; z-index: 1; padding: 2.5rem 3rem 2.5rem 1rem; display: flex; align-items: center; justify-content: center; }

        /* Buttons */
        .cc-btn-primary {
          display: inline-flex; align-items: center; gap: 8px;
          background: #2563eb; color: #fff;
          font-family: 'DM Sans', sans-serif; font-size: 14px; font-weight: 600;
          padding: 10px 20px; border-radius: 8px; border: none; cursor: pointer;
          text-decoration: none; white-space: nowrap;
          transition: background 0.15s, transform 0.1s;
        }
        .cc-btn-primary:hover { background: #1d4ed8; transform: translateY(-1px); }
        .cc-btn-outline {
          display: inline-flex; align-items: center; gap: 8px;
          background: #fff; color: #1e3a8a;
          font-family: 'DM Sans', sans-serif; font-size: 14px; font-weight: 500;
          padding: 10px 18px; border-radius: 8px; border: 1px solid #bfdbfe;
          cursor: pointer; text-decoration: none; white-space: nowrap;
          transition: border-color 0.15s, background 0.15s;
        }
        .cc-btn-outline:hover { border-color: #2563eb; background: #eff6ff; }

        /* Stats strip */
        .cc-stats {
          display: flex; border-bottom: 1px solid #e5e3de;
          background: #fff; overflow-x: auto;
        }
        .cc-stat-item {
          padding: 1.25rem 2rem; border-right: 1px solid #e5e3de;
          min-width: 130px; flex-shrink: 0;
        }
        .cc-stat-item:last-child { border-right: none; }
        .cc-stat-value {
          font-family: 'DM Serif Display', serif; font-size: 1.75rem;
          color: #1a1917; line-height: 1; margin-bottom: 4px;
        }
        .cc-stat-value.blue { color: #2563eb; }
        .cc-stat-label { font-size: 12px; color: #8a8780; font-weight: 400; }

        /* Body layout */
        .cc-body { display: grid; grid-template-columns: 1fr 300px; align-items: start; }
        @media (max-width: 900px) {
          .cc-body { grid-template-columns: 1fr; }
          .cc-sidebar { display: none; }
        }

        /* Main */
        .cc-main { padding: 2rem; border-right: 1px solid #e5e3de; }
        .cc-section-label {
          font-size: 11px; letter-spacing: 0.08em;
          text-transform: uppercase; color: #8a8780; font-weight: 600; margin-bottom: 1rem;
        }

        /* Steps grid */
        .cc-steps-grid {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
          gap: 1px; background: #e5e3de;
          border: 1px solid #e5e3de; border-radius: 10px; overflow: hidden;
          margin-bottom: 2rem;
        }
        .cc-step-card {
          background: #fff; padding: 1.5rem;
          display: flex; flex-direction: column; gap: 12px;
          transition: background 0.15s;
        }
        .cc-step-card:hover { background: #f7f8fc; }
        .cc-step-icon-wrap {
          width: 40px; height: 40px; border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          font-size: 17px; flex-shrink: 0; border: 1px solid;
        }
        .cc-step-num-badge {
          font-size: 10px; font-weight: 700; letter-spacing: 0.06em;
          padding: 2px 7px; border-radius: 20px;
          background: #eff6ff; color: #2563eb; border: 1px solid #bfdbfe;
          align-self: flex-start;
        }
        .cc-step-label { font-size: 14px; font-weight: 600; color: #0f172a; }
        .cc-step-desc { font-size: 13px; color: #64748b; line-height: 1.5; flex: 1; }

        /* Top courses */
        .cc-courses-block {
          background: #fff; border: 1px solid #e5e3de;
          border-radius: 10px; overflow: hidden; margin-bottom: 2rem;
        }
        .cc-courses-header {
          padding: 1rem 1.25rem; border-bottom: 1px solid #f0ede8;
          display: flex; align-items: center; justify-content: space-between;
        }
        .cc-courses-header-label { font-size: 13px; font-weight: 600; color: #1a1917; }
        .cc-course-row {
          display: flex; align-items: center;
          padding: 0.75rem 1.25rem; border-bottom: 1px solid #f9f8f6;
          gap: 12px; transition: background 0.12s;
        }
        .cc-course-row:last-child { border-bottom: none; }
        .cc-course-row:hover { background: #f9f8f6; }
        .cc-course-rank { font-family: 'DM Serif Display', serif; font-size: 18px; color: #dbeafe; min-width: 24px; }
        .cc-course-name { font-size: 13px; font-weight: 500; color: #1a1917; flex: 1; }
        .cc-course-cat  { font-size: 11px; color: #94a3b8; }
        .cc-course-count {
          font-size: 12px; font-weight: 600; color: #2563eb;
          background: #eff6ff; border: 1px solid #bfdbfe;
          border-radius: 20px; padding: 2px 8px;
        }

        /* CTA */
        .cc-cta-block {
          background: #1e3a8a; border-radius: 12px; padding: 2rem 2.5rem;
          display: flex; align-items: center; justify-content: space-between;
          gap: 16px; flex-wrap: wrap;
        }
        .cc-cta-title {
          font-family: 'DM Serif Display', serif; font-size: 1.3rem;
          color: #fff; font-weight: 400; margin-bottom: 5px;
        }
        .cc-cta-sub { font-size: 13px; color: #93c5fd; font-weight: 300; }
        .cc-btn-cta {
          display: inline-flex; align-items: center; gap: 8px;
          background: #fff; color: #1e3a8a;
          font-family: 'DM Sans', sans-serif; font-size: 14px; font-weight: 600;
          padding: 10px 20px; border-radius: 8px; border: none; cursor: pointer;
          text-decoration: none; white-space: nowrap; transition: background 0.15s;
        }
        .cc-btn-cta:hover { background: #eff6ff; }

        /* Sidebar */
        .cc-sidebar { padding: 2rem 1.5rem; display: flex; flex-direction: column; gap: 2rem; }
        .cc-sidebar-title {
          font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase;
          color: #8a8780; font-weight: 600; margin-bottom: 1rem;
        }

        /* Context block */
        .cc-context-block { background: #fff; border: 1px solid #e5e3de; border-radius: 10px; overflow: hidden; }
        .cc-context-row {
          padding: 0.85rem 1rem; border-bottom: 1px solid #f0ede8;
          display: flex; align-items: center; justify-content: space-between; gap: 8px;
        }
        .cc-context-row:last-child { border-bottom: none; }
        .cc-context-key { font-size: 12px; color: #8a8780; }
        .cc-context-val { font-size: 13px; font-weight: 500; color: #1a1917; }
        .cc-context-val.blue  { color: #2563eb; display: flex; align-items: center; gap: 5px; }
        .cc-context-val.green { color: #059669; display: flex; align-items: center; gap: 5px; }
        .cc-context-val.muted { color: #8a8780; }

        /* Breakdown */
        .cc-breakdown-block { background: #fff; border: 1px solid #e5e3de; border-radius: 10px; overflow: hidden; }
        .cc-breakdown-header { padding: 0.85rem 1rem; border-bottom: 1px solid #f0ede8; font-size: 12px; font-weight: 600; color: #1a1917; }
        .cc-breakdown-row { padding: 0.75rem 1rem; border-bottom: 1px solid #f9f8f6; display: flex; flex-direction: column; gap: 5px; }
        .cc-breakdown-row:last-child { border-bottom: none; }
        .cc-breakdown-top { display: flex; align-items: center; justify-content: space-between; }
        .cc-breakdown-label { font-size: 12px; color: #64748b; }
        .cc-breakdown-val   { font-size: 12px; font-weight: 600; }
        .cc-bar-wrap { height: 4px; background: #f1f5f9; border-radius: 2px; overflow: hidden; }
        .cc-bar { height: 100%; border-radius: 2px; }

        /* Workflow */
        .cc-workflow { background: #fff; border: 1px solid #e5e3de; border-radius: 10px; overflow: hidden; }
        .cc-wf-step {
          display: flex; align-items: flex-start; gap: 12px;
          padding: 0.9rem 1rem; border-bottom: 1px solid #f0ede8; transition: background 0.12s;
        }
        .cc-wf-step:last-child { border-bottom: none; }
        .cc-wf-step:hover { background: #f9f8f6; }
        .cc-wf-num { font-size: 10px; font-weight: 600; color: #b5b2ac; font-family: 'DM Serif Display', serif; margin-top: 2px; min-width: 18px; }
        .cc-wf-label { font-size: 13px; font-weight: 500; color: #1a1917; margin-bottom: 1px; }
        .cc-wf-desc  { font-size: 11.5px; color: #8a8780; line-height: 1.4; }

        /* Quick actions */
        .cc-quick { display: flex; flex-direction: column; gap: 6px; }
        .cc-quick-btn {
          display: flex; align-items: center; justify-content: space-between;
          padding: 0.7rem 1rem; border-radius: 8px; border: 1px solid #e5e3de;
          background: #fff; font-size: 13px; font-weight: 500; color: #3a3733;
          text-decoration: none; cursor: pointer;
          font-family: 'DM Sans', sans-serif; transition: border-color 0.12s, background 0.12s, color 0.12s;
        }
        .cc-quick-btn:hover { border-color: #2563eb; background: #eff6ff; color: #1d4ed8; }

        @media (max-width: 640px) {
          .cc-header { padding: 0 1rem; }
          .cc-hero-content { padding: 2.5rem 1rem 2rem; }
          .cc-main { padding: 1.5rem 1rem; }
          .cc-stat-item { padding: 1rem 1.25rem; min-width: 110px; }
        }
      `}</style>

      <div className="cc-root">

        {/* Header */}
        {/* <header className="cc-header">
          <nav className="cc-breadcrumb">
            <span>Dashboard</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#c5c0b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            <span className="active">CrossCheck</span>
          </nav>
          <div className="cc-badge">
            <span className="cc-dot blue" />
            KrossCheck · Active
          </div>
        </header> */}

        {/* Hero */}
        <section className="cc-hero">
          <div className="cc-hero-content">
            <p className="cc-hero-eyebrow">Eligibility Checker</p>
            <h1 className="cc-hero-title">
              Crosscheck to know if you qualify<em> before you apply.</em>
            </h1>
            <p className="cc-hero-sub">
              CrossCheck verifies your O'Level grades, JAMB subject combination,
              and score against real university cutoffs — in under 2 minutes.
            </p>
            <div className="cc-hero-actions">
              <a href="/dashboard/crosscheck/check" className="cc-btn-primary">
                Start Eligibility Check
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
              </a>
              <a href="/dashboard/crosscheck/history" className="cc-btn-outline">
                View My History
              </a>
            </div>
          </div>

          {/* Hero visual */}
          <div className="cc-hero-visual">
            {/*
              ── SWAP IN YOUR SCREENSHOT ────────────────────────────────
              Replace <MockEligibilityUI /> with:

              <img
                src="/screenshots/eligibility-check.png"
                alt="CrossCheck eligibility result"
                style={{
                  width: 300, borderRadius: 14,
                  boxShadow: "0 24px 64px rgba(37,99,235,0.13), 0 4px 16px rgba(0,0,0,0.06)"
                }}
              />
              ────────────────────────────────────────────────────────────
            */}
            <img
                src="/assets/img/eligibility-check.png"
                alt="CrossCheck eligibility result"
                style={{
                  width: 300, borderRadius: 14,
                  boxShadow: "0 24px 64px rgba(37,99,235,0.13), 0 4px 16px rgba(0,0,0,0.06)"
                }}
              />
            {/* <MockEligibilityUI /> */}
          </div>
        </section>

        {/* Stats strip */}
        <div className="cc-stats">
          {stats.map((s) => (
            <div key={s.label} className="cc-stat-item">
              <div className={`cc-stat-value${s.blue ? " blue" : ""}`}>{s.value}</div>
              <div className="cc-stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Body */}
        <div className="cc-body">

          <main className="cc-main">

            {/* 3-step verification */}
            <p className="cc-section-label">How CrossCheck Works</p>
            <div className="cc-steps-grid">
              {STEPS.map((s) => (
                <div key={s.label} className="cc-step-card">
                  <div className="cc-step-icon-wrap" style={{ background: s.color, borderColor: s.border }}>
                    {s.icon}
                  </div>
                  <span className="cc-step-num-badge">STEP {s.num}</span>
                  <p className="cc-step-label">{s.label}</p>
                  <p className="cc-step-desc">{s.desc}</p>
                </div>
              ))}
            </div>

            {/* Most checked courses */}
            <p className="cc-section-label">Most Checked Courses</p>
            <div className="cc-courses-block">
              <div className="cc-courses-header">
                <span className="cc-courses-header-label">Top courses students check eligibility for</span>
                <a href="/dashboard/crosscheck/check" style={{ fontSize: 12, color: "#2563eb", textDecoration: "none", fontWeight: 500 }}>
                  Check yours →
                </a>
              </div>
              {summary.topPerforming.courses.map((c, i) => (
                <div key={c.id} className="cc-course-row">
                  <span className="cc-course-rank">{String(i + 1).padStart(2, "0")}</span>
                  <div style={{ flex: 1 }}>
                    <div className="cc-course-name">{c.name}</div>
                    <div className="cc-course-cat">{c.category}</div>
                  </div>
                  <span className="cc-course-count">{c.checkCount.toLocaleString()} checks</span>
                </div>
              ))}
            </div>

            {/* Spacer */}
            <div style={{ height: "2rem" }} />

            {/* CTA */}
            <div className="cc-cta-block">
              <div>
                <p className="cc-cta-title">Ready to check your eligibility?</p>
                <p className="cc-cta-sub">Takes less than 2 minutes. See exactly where you stand.</p>
              </div>
              <a href="/dashboard/crosscheck/check" className="cc-btn-cta">
                Get Started
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
              </a>
            </div>

          </main>

          {/* Sidebar */}
          <aside className="cc-sidebar">

            {/* System snapshot */}
            <div>
              <p className="cc-sidebar-title">System Snapshot</p>
              <div className="cc-context-block">
                {[
                  { key: "Active admission year", val: "2024/2025", cls: "blue", dot: "blue" },
                  { key: "Universities", val: `${summary.overview.activeSchools} active`, cls: "", dot: null },
                  { key: "Courses available", val: `${summary.overview.activeCourses}`, cls: "", dot: null },
                  { key: "Profiles created", val: summary.overview.totalProfiles.toLocaleString(), cls: "", dot: null },
                  { key: "Checks this week", val: `${summary.overview.recentChecks7Days}`, cls: "green", dot: "green" },
                ].map((r) => (
                  <div key={r.key} className="cc-context-row">
                    <span className="cc-context-key">{r.key}</span>
                    <span className={`cc-context-val ${r.cls || ""}`}>
                      {r.dot && <span className={`cc-dot ${r.dot}`} />}
                      {r.val}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Eligibility breakdown */}
            <div>
              <p className="cc-sidebar-title">Eligibility Breakdown</p>
              <div className="cc-breakdown-block">
                <div className="cc-breakdown-header">
                  Based on {summary.overview.totalChecks.toLocaleString()} checks
                </div>
                {[
                  {
                    label: "Eligible",
                    color: "#2563eb",
                    pct: Math.round((summary.overview.eligibleChecks / summary.overview.totalChecks) * 100),
                  },
                  {
                    label: "Partial",
                    color: "#f59e0b",
                    pct: Math.round((summary.overview.partialChecks / summary.overview.totalChecks) * 100),
                  },
                  {
                    label: "Not eligible",
                    color: "#cbd5e1",
                    pct: Math.round((summary.overview.notEligibleChecks / summary.overview.totalChecks) * 100),
                  },
                ].map((r) => (
                  <div key={r.label} className="cc-breakdown-row">
                    <div className="cc-breakdown-top">
                      <span className="cc-breakdown-label">{r.label}</span>
                      <span className="cc-breakdown-val" style={{ color: r.color === "#cbd5e1" ? "#94a3b8" : r.color }}>
                        {r.pct}%
                      </span>
                    </div>
                    <div className="cc-bar-wrap">
                      <div className="cc-bar" style={{ width: `${r.pct}%`, background: r.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* How to use */}
            <div>
              <p className="cc-sidebar-title">Getting Started</p>
              <div className="cc-workflow">
                {[
                  { num: "01", label: "Create a profile", desc: "Enter your O'Level results and JAMB details" },
                  { num: "02", label: "Choose a course", desc: "Pick the course and university you're applying to" },
                  { num: "03", label: "Run the check", desc: "See your eligibility across all 3 gates instantly" },
                  { num: "04", label: "Review breakdown", desc: "Understand exactly where you passed or failed" },
                ].map((w) => (
                  <div key={w.num} className="cc-wf-step">
                    <span className="cc-wf-num">{w.num}</span>
                    <div>
                      <div className="cc-wf-label">{w.label}</div>
                      <div className="cc-wf-desc">{w.desc}</div>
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
                  { label: "Start new check", href: "/dashboard/crosscheck/check" },
                  { label: "View check history", href: "/dashboard/crosscheck/history" },
                  { label: "Manage profiles", href: "/dashboard/crosscheck/profiles" },
                  { label: "Browse courses", href: "/dashboard/crosscheck/courses" },
                  { label: "Browse universities", href: "/dashboard/crosscheck/schools" },
                ].map((a) => (
                  <a key={a.label} href={a.href} className="cc-quick-btn">
                    {a.label}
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