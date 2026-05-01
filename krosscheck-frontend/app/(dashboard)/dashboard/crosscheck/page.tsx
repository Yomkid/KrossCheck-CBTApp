'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { crosscheckService } from '@/lib/services/crosscheck.service'
import type { CrosscheckStatus } from '@/lib/services/crosscheck.service'
import {
  GraduationCap,
  Target,
  BarChart3,
  ArrowRight,
  Users,
  BookOpen,
  CheckCircle,
  AlertCircle,
  Clock,
  Building,
  Award,
  ShieldCheck,
  Zap,
  FileCheck,
  TrendingUp,
  Calendar,
  ChevronRight
} from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────────
interface SummaryData {
  overview: {
    totalSchools: number
    activeSchools: number
    totalCourses: number
    activeCourses: number
    totalSubjects: number
    activeSubjects: number
    totalProfiles: number
    totalChecks: number
    eligibleChecks: number
    partialChecks: number
    notEligibleChecks: number
    completionRate: number
    recentChecks7Days: number
  }
  topPerforming: {
    courses: { id: string; name: string; category: string; checkCount: number }[]
    schools: { id: string; name: string; checkCount: number }[]
  }
}

// ─── Static config ────────────────────────────────────────────────────────────
const STEPS = [
  {
    num: '01', icon: GraduationCap,
    color: '#eff6ff', border: '#dbeafe',
    label: "O'Level Check",
    desc: 'Verifies your subject grades meet minimum course requirements',
  },
  {
    num: '02', icon: Target,
    color: '#f0f9ff', border: '#bae6fd',
    label: 'JAMB Subjects',
    desc: 'Confirms your subject combination matches the course',
  },
  {
    num: '03', icon: BarChart3,
    color: '#eef2ff', border: '#c7d2fe',
    label: 'Cutoff Score',
    desc: "Compares your JAMB score against your school's actual cutoff",
  },
]

// ─── Skeleton shimmer ─────────────────────────────────────────────────────────
function Shimmer({ w = 60, h = 18, r = 4 }: { w?: number | string; h?: number; r?: number }) {
  return (
    <div style={{
      width: w, height: h, borderRadius: r,
      background: 'linear-gradient(90deg, #e8ecf0 25%, #f4f6f8 50%, #e8ecf0 75%)',
      backgroundSize: '200% 100%',
      animation: 'ccShimmer 1.4s ease-in-out infinite',
      display: 'inline-block',
    }} />
  )
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function CrossCheckLanding() {
  const [summary, setSummary] = useState<SummaryData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    crosscheckService.summary
      .get()
      .then((data: SummaryData) => {
        setSummary(data)
      })
      .catch(() => {
        setError(true)
      })
      .finally(() => {
        setLoading(false)
      })
  }, [])

  // ── Derived stats ────────────────────────────────────────────────────────────
  const totalChecks = summary?.overview.totalChecks ?? 0
  const eligibleChecks = summary?.overview.eligibleChecks ?? 0
  const partialChecks = summary?.overview.partialChecks ?? 0
  const notEligChecks = summary?.overview.notEligibleChecks ?? 0

  const eligibilityRate = totalChecks > 0
    ? Math.round((eligibleChecks / totalChecks) * 100)
    : 0

  const stats = [
    { label: 'Checks performed', value: totalChecks.toLocaleString(), blue: true },
    { label: 'Eligibility rate', value: `${eligibilityRate}%`, blue: true },
    { label: 'institutions', value: summary?.overview.activeSchools.toString() ?? '—' },
    { label: 'Courses', value: summary?.overview.activeCourses.toString() ?? '—' },
    { label: 'Subjects tracked', value: summary?.overview.totalSubjects.toString() ?? '—' },
    { label: 'Checks this week', value: summary?.overview.recentChecks7Days.toString() ?? '—' },
  ]

  const breakdown = [
    { label: 'Eligible', color: '#2563eb', count: eligibleChecks },
    { label: 'Partial', color: '#f59e0b', count: partialChecks },
    { label: 'Not eligible', color: '#cbd5e1', count: notEligChecks },
  ].map((r) => ({
    ...r,
    pct: totalChecks > 0 ? Math.round((r.count / totalChecks) * 100) : 0,
  }))

  const topCourses = summary?.topPerforming.courses ?? []

  const snapshotRows = [
    { key: 'Active admission year', val: '2024/2025', cls: 'blue', dot: 'blue' },
    { key: 'institutions', val: summary ? `${summary.overview.activeSchools} active` : null },
    { key: 'Courses available', val: summary?.overview.activeCourses?.toString() ?? null },
    { key: 'Profiles created', val: summary?.overview.totalProfiles?.toLocaleString() ?? null },
    { key: 'Checks this week', val: summary?.overview.recentChecks7Days?.toString() ?? null, cls: 'green', dot: 'green' },
  ]

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        @keyframes ccShimmer {
          0%   { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }

        .cc-root {
          font-family: 'DM Sans', sans-serif;
          background: #fafaf9; min-height: 100vh; color: #1a1917;
        }

        /* ── Hero ── */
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
          font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase;
          color: #2563eb; font-weight: 600; margin-bottom: 14px;
          display: flex; align-items: center; gap: 8px;
        }
        .cc-hero-eyebrow::before { content:''; display:inline-block; width:24px; height:1px; background:#2563eb; }
        .cc-hero-title {
          font-family: 'DM Serif Display', serif;
          font-size: clamp(1.9rem, 3.2vw, 2.7rem);
          font-weight: 400; line-height: 1.18; color: #0f172a;
          margin: 0 0 16px; max-width: 460px;
        }
        .cc-hero-title em { font-style: italic; color: #2563eb; }
        .cc-hero-sub {
          font-size: 15px; color: #475569; line-height: 1.65;
          max-width: 400px; font-weight: 300; margin-bottom: 28px;
        }
        .cc-hero-actions { display: flex; gap: 10px; flex-wrap: wrap; }
        .cc-hero-visual {
          position: relative; z-index: 1;
          padding: 2.5rem 3rem 2.5rem 1rem;
          display: flex; align-items: center; justify-content: center;
        }

        /* ── Buttons ── */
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

        /* ── Stats strip ── */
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

        /* ── Body ── */
        .cc-body { display: grid; grid-template-columns: 1fr 300px; align-items: start; }
        @media (max-width: 900px) {
          .cc-body { grid-template-columns: 1fr; }
          .cc-sidebar { display: none; }
        }

        /* ── Main ── */
        .cc-main { padding: 2rem; border-right: 1px solid #e5e3de; }
        .cc-section-label {
          font-size: 11px; letter-spacing: 0.08em;
          text-transform: uppercase; color: #8a8780; font-weight: 600; margin-bottom: 1rem;
        }

        /* ── Steps grid ── */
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

        /* ── Top courses ── */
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
        /* skeleton rows */
        .cc-course-skel { padding: 0.85rem 1.25rem; border-bottom: 1px solid #f9f8f6; display: flex; gap: 12px; align-items: center; }
        .cc-course-skel:last-child { border-bottom: none; }

        /* ── CTA ── */
        .cc-cta-block {
          background: #1e3a8a; border-radius: 12px; padding: 2rem 2.5rem;
          display: flex; align-items: center; justify-content: space-between;
          gap: 16px; flex-wrap: wrap;
          margin-bottom: 2rem;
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

        /* ── About Section ── */
        .cc-about-section {
          background: #fff;
          border: 1px solid #e5e3de;
          border-radius: 16px;
          overflow: hidden;
          margin-bottom: 2rem;
        }
        .cc-about-header {
          background: #f8fafc;
          padding: 1.5rem 2rem;
          border-bottom: 1px solid #e5e3de;
        }
        .cc-about-title {
          font-family: 'DM Serif Display', serif;
          font-size: 1.5rem;
          color: #0f172a;
          font-weight: 400;
          margin-bottom: 8px;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .cc-about-sub {
          font-size: 14px;
          color: #64748b;
        }
        .cc-about-content {
          padding: 1.5rem 2rem;
        }
        .cc-about-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 1.5rem;
          margin-bottom: 1.5rem;
        }
        .cc-about-card {
          background: #fafaf9;
          border-radius: 10px;
          padding: 1.25rem;
          transition: all 0.2s;
        }
        .cc-about-card:hover {
          background: #f0f6ff;
          transform: translateY(-2px);
        }
        .cc-about-card-icon {
          margin-bottom: 1rem;
        }
        .cc-about-card-title {
          font-size: 1rem;
          font-weight: 600;
          color: #0f172a;
          margin-bottom: 8px;
        }
        .cc-about-card-desc {
          font-size: 13px;
          color: #64748b;
          line-height: 1.5;
        }
        .cc-about-stats {
          display: flex;
          gap: 2rem;
          padding-top: 1rem;
          border-top: 1px solid #e5e3de;
          margin-top: 0.5rem;
        }
        .cc-about-stat {
          flex: 1;
        }
        .cc-about-stat-value {
          font-family: 'DM Serif Display', serif;
          font-size: 1.5rem;
          color: #2563eb;
          font-weight: 600;
        }
        .cc-about-stat-label {
          font-size: 11px;
          color: #8a8780;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        /* ── Sidebar ── */
        .cc-sidebar { padding: 2rem 1.5rem; display: flex; flex-direction: column; gap: 2rem; }
        .cc-sidebar-title {
          font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase;
          color: #8a8780; font-weight: 600; margin-bottom: 1rem;
        }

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

        .cc-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
        .cc-dot.blue  { background: #3b82f6; }
        .cc-dot.green { background: #22c55e; }
        .cc-dot.amber { background: #f59e0b; }

        /* ── Breakdown ── */
        .cc-breakdown-block { background: #fff; border: 1px solid #e5e3de; border-radius: 10px; overflow: hidden; }
        .cc-breakdown-header { padding: 0.85rem 1rem; border-bottom: 1px solid #f0ede8; font-size: 12px; font-weight: 600; color: #1a1917; }
        .cc-breakdown-row { padding: 0.75rem 1rem; border-bottom: 1px solid #f9f8f6; display: flex; flex-direction: column; gap: 5px; }
        .cc-breakdown-row:last-child { border-bottom: none; }
        .cc-breakdown-top { display: flex; align-items: center; justify-content: space-between; }
        .cc-breakdown-label { font-size: 12px; color: #64748b; }
        .cc-bar-wrap { height: 4px; background: #f1f5f9; border-radius: 2px; overflow: hidden; }
        .cc-bar { height: 100%; border-radius: 2px; transition: width 0.8s ease; }

        /* ── Workflow ── */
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

        /* ── Quick actions ── */
        .cc-quick { display: flex; flex-direction: column; gap: 6px; }
        .cc-quick-btn {
          display: flex; align-items: center; justify-content: space-between;
          padding: 0.7rem 1rem; border-radius: 8px; border: 1px solid #e5e3de;
          background: #fff; font-size: 13px; font-weight: 500; color: #3a3733;
          text-decoration: none; cursor: pointer;
          font-family: 'DM Sans', sans-serif;
          transition: border-color 0.12s, background 0.12s, color 0.12s;
        }
        .cc-quick-btn:hover { border-color: #2563eb; background: #eff6ff; color: #1d4ed8; }

        /* ── Error banner ── */
        .cc-error {
          background: #fef2f2; border: 1px solid #fecaca;
          border-radius: 8px; padding: 10px 14px; margin-bottom: 1.5rem;
          font-size: 13px; color: #dc2626;
        }

        @media (max-width: 640px) {
          .cc-hero-content { padding: 2.5rem 1rem 2rem; }
          .cc-main { padding: 1.5rem 1rem; }
          .cc-stat-item { padding: 1rem 1.25rem; min-width: 110px; }
          .cc-about-grid { grid-template-columns: 1fr; }
          .cc-about-stats { flex-direction: column; gap: 1rem; }
        }
      `}</style>

      <div className="cc-root">

        {/* ── Hero ── */}
        <section className="cc-hero">
          <div className="cc-hero-content">
            <p className="cc-hero-eyebrow">Eligibility Checker</p>
            <h1 className="cc-hero-title">
              Know if you qualify
              <em> before you apply.</em>
            </h1>
            <p className="cc-hero-sub">
              CrossCheck verifies your O'Level grades, JAMB subject combination,
              and score against real institution cutoffs — in under 2 minutes.
            </p>
            <div className="cc-hero-actions">
              <Link href="/dashboard/crosscheck/check" className="cc-btn-primary">
                Start Eligibility Check
                <ArrowRight size={14} />
              </Link>
              <Link href="/dashboard/crosscheck/history" className="cc-btn-outline">
                View My History
              </Link>
            </div>
          </div>

          <div className="cc-hero-visual">
            <img
              src="/assets/img/eligibility-check.png"
              alt="CrossCheck eligibility result"
              style={{
                width: 400, borderRadius: 14,
                boxShadow: '0 24px 64px rgba(37,99,235,0.13), 0 4px 16px rgba(0,0,0,0.06)',
              }}
            />
          </div>
        </section>

        {/* ── Stats strip ── */}
        <div className="cc-stats">
          {stats.map((s) => (
            <div key={s.label} className="cc-stat-item">
              <div className={`cc-stat-value${s.blue ? ' blue' : ''}`}>
                {loading ? <Shimmer w={52} h={28} /> : s.value}
              </div>
              <div className="cc-stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* ── Body ── */}
        <div className="cc-body">

          {/* ── Main ── */}
          <main className="cc-main">

            {error && (
              <div className="cc-error">
                Failed to load summary data. Stats may be unavailable.
              </div>
            )}

            {/* How it works */}
            <p className="cc-section-label">How CrossCheck Works</p>
            <div className="cc-steps-grid">
              {STEPS.map((s) => {
                const IconComponent = s.icon
                return (
                  <div key={s.label} className="cc-step-card">
                    <div className="cc-step-icon-wrap" style={{ background: s.color, borderColor: s.border }}>
                      <IconComponent size={18} strokeWidth={1.5} />
                    </div>
                    <span className="cc-step-num-badge">STEP {s.num}</span>
                    <p className="cc-step-label">{s.label}</p>
                    <p className="cc-step-desc">{s.desc}</p>
                  </div>
                )
              })}
            </div>

            {/* Most checked courses */}
            <p className="cc-section-label">Most Checked Courses</p>
            <div className="cc-courses-block">
              <div className="cc-courses-header">
                <span className="cc-courses-header-label">Top courses students check eligibility for</span>
                <Link href="/dashboard/crosscheck/check" style={{ fontSize: 12, color: '#2563eb', textDecoration: 'none', fontWeight: 500 }}>
                  Check yours →
                </Link>
              </div>

              {loading ? (
                // Skeleton rows
                Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="cc-course-skel">
                    <Shimmer w={22} h={22} r={4} />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <Shimmer w="60%" h={13} />
                      <Shimmer w="35%" h={10} />
                    </div>
                    <Shimmer w={72} h={22} r={20} />
                  </div>
                ))
              ) : topCourses.length > 0 ? (
                topCourses.map((c, i) => (
                  <div key={c.id} className="cc-course-row">
                    <span className="cc-course-rank">{String(i + 1).padStart(2, '0')}</span>
                    <div style={{ flex: 1 }}>
                      <div className="cc-course-name">{c.name}</div>
                      <div className="cc-course-cat">{c.category}</div>
                    </div>
                    <span className="cc-course-count">{c.checkCount.toLocaleString()} checks</span>
                  </div>
                ))
              ) : (
                <div style={{ padding: '1.5rem', textAlign: 'center', fontSize: 13, color: '#94a3b8' }}>
                  No data yet
                </div>
              )}
            </div>

            {/* CTA */}
            <div className="cc-cta-block">
              <div>
                <p className="cc-cta-title">Ready to check your eligibility?</p>
                <p className="cc-cta-sub">Takes less than 2 minutes. See exactly where you stand.</p>
              </div>
              <Link href="/dashboard/crosscheck/check" className="cc-btn-cta">
                Get Started
                <ArrowRight size={13} />
              </Link>
            </div>

            {/* About Section */}
            {/* <div className="cc-about-section">
              <div className="cc-about-header">
                <div className="cc-about-title">
                  <FileCheck size={24} strokeWidth={1.5} />
                  About KrossCheck Engine [CrossCheck]
                </div>
                <div className="cc-about-sub">
                  Intelligent eligibility checking, powered by KrossCheck
                </div>
              </div>

              <div className="cc-about-content">
                <p>
                  KrossCheck is an intelligent education platform helping students in Nigeria make smarter academic decisions, with a vision to scale across Africa.
                </p>

                <p>
                  The KrossCheck Engine [CrossCheck] is a core feature of the platform built to eliminate the uncertainty students face during admission. It analyzes your JAMB score, subject combination, and preferred course or institution to determine your eligibility instantly.
                </p>

                <p>
                  Instead of relying on assumptions or outdated information, CrossCheck gives you clear, data-driven insight into where you stand—so you can make informed decisions before applying.
                </p>

                <p>
                  This is more than just a checker. It is a decision tool designed to guide students, reduce mistakes, and improve their chances of securing admission.
                </p>

                <p>
                  Follow updates: <strong>@krosscheckapp</strong>
                </p>
              </div>
            </div> */}
            {/* About Section */}
            {/* About Section */}
            <div className="bg-stone-50 rounded-lg p-6">
              <div className="mb-5">
                <div className="flex items-center gap-2 text-base font-semibold text-stone-900 mb-1">
                  <FileCheck size={20} strokeWidth={1.5} />
                  What is KrossCheck Engine [CrossCheck]?
                </div>
                <p className="text-xs text-stone-500">
                  Intelligent eligibility checking, powered by KrossCheck <br />Know if you qualify before you apply.
                </p>
              </div>

              <div className="space-y-3">

                <p className="text-[13px] leading-relaxed text-stone-700 mb-1">
                  KrossCheck is an intelligent education platform helping students in Nigeria make smarter academic decisions, with a vision to scale across Africa.
                </p>

                <p className="text-[13px] leading-relaxed text-stone-700 mb-1">
                  The KrossCheck Engine [CrossCheck] is a core feature of the platform built to eliminate the uncertainty students face during admission. It analyzes your JAMB score, subject combination, and preferred course or institution to determine your eligibility instantly.
                </p>

                <p className="text-[13px] leading-relaxed text-stone-700 mb-1">
                  Instead of relying on assumptions or outdated information, CrossCheck gives you clear, data-driven insight into where you stand, so you can make informed decisions before applying.
                </p>

                <p className="text-[13px] leading-relaxed text-stone-700 mb-1">
                  This is more than just a checker. It is a decision tool designed to guide students, reduce mistakes, and improve their chances of securing admission.
                </p>


                {/* <p className="text-[13px] leading-relaxed text-stone-700">
                  Every year, thousands of students apply for courses they don't qualify for.
                  CrossCheck is here to change that.
                </p>

                <p className="text-[13px] leading-relaxed text-stone-700">
                  Just enter your JAMB score, O'Level results, and your chosen course.
                  CrossCheck tells you if you meet the requirements, fast and simple.
                </p>

                <p className="text-[13px] leading-relaxed text-stone-700">
                  It checks your grades, subjects, and school cutoffs for that year.
                  No guesswork. No outdated info. Just a clear yes or no.
                </p>

                <p className="text-[13px] leading-relaxed text-stone-700">
                  Students deserve to know where they stand before applying. That's why we built this.
                </p> */}

                <div className="pt-2 mt-2 border-t border-stone-200">
                  <p className="text-[12px] text-stone-500">
                    Follow us on{' '}
                    <a
                      href="https://x.com/krosscheckapp"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-stone-700 font-medium hover:text-blue-600 transition-colors"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="14"
                        height="14"
                        fill="currentColor"
                      >
                        <path d="M18.244 2H21l-6.5 7.43L22 22h-6.828l-5.35-7.007L3.5 22H1l7.03-8.03L2 2h6.828l4.84 6.35L18.244 2Zm-2.396 18h1.885L7.05 4H5.06l10.788 16Z" />
                      </svg>
                      @krosscheckapp
                    </a>
                  </p>
                </div>
              </div>
            </div>

          </main>

          {/* ── Sidebar ── */}
          <aside className="cc-sidebar">

            {/* System snapshot */}
            <div>
              <p className="cc-sidebar-title">System Snapshot</p>
              <div className="cc-context-block">
                {snapshotRows.map((r) => (
                  <div key={r.key} className="cc-context-row">
                    <span className="cc-context-key">{r.key}</span>
                    {loading ? (
                      <Shimmer w={70} h={13} />
                    ) : (
                      <span className={`cc-context-val ${r.cls ?? ''}`}>
                        {r.dot && <span className={`cc-dot ${r.dot}`} />}
                        {r.val ?? '—'}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Eligibility breakdown */}
            <div>
              <p className="cc-sidebar-title">Eligibility Breakdown</p>
              <div className="cc-breakdown-block">
                <div className="cc-breakdown-header">
                  {loading
                    ? 'Loading...'
                    : `Based on ${totalChecks.toLocaleString()} checks`}
                </div>
                {breakdown.map((r) => (
                  <div key={r.label} className="cc-breakdown-row">
                    <div className="cc-breakdown-top">
                      <span className="cc-breakdown-label">{r.label}</span>
                      {loading ? (
                        <Shimmer w={30} h={12} />
                      ) : (
                        <span style={{ fontSize: 12, fontWeight: 600, color: r.color === '#cbd5e1' ? '#94a3b8' : r.color }}>
                          {r.pct}%
                        </span>
                      )}
                    </div>
                    <div className="cc-bar-wrap">
                      <div
                        className="cc-bar"
                        style={{
                          width: loading ? '0%' : `${r.pct}%`,
                          background: r.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Getting started */}
            <div>
              <p className="cc-sidebar-title">Getting Started</p>
              <div className="cc-workflow">
                {[
                  { num: '01', label: 'Create a profile', desc: "Enter your O'Level results and JAMB details" },
                  { num: '02', label: 'Choose a course', desc: "Pick the course and institution you're applying to" },
                  { num: '03', label: 'Run the check', desc: 'See your eligibility across all 3 gates instantly' },
                  { num: '04', label: 'Review breakdown', desc: 'Understand exactly where you passed or failed' },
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
                  { label: 'Start new check', href: '/dashboard/crosscheck/check' },
                  { label: 'View check history', href: '/dashboard/crosscheck/history' },
                  { label: 'Manage profiles', href: '/dashboard/crosscheck/profiles' },
                  { label: 'Browse courses', href: '/dashboard/crosscheck/courses' },
                  { label: 'Browse institutions', href: '/dashboard/crosscheck/schools' },
                ].map((a) => (
                  <Link key={a.label} href={a.href} className="cc-quick-btn">
                    {a.label}
                    <ChevronRight size={13} />
                  </Link>
                ))}
              </div>
            </div>

          </aside>
        </div>
      </div>
    </>
  )
}