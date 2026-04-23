'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'

// ─── Types ────────────────────────────────────────────────────────────────────
interface StatCard {
  label: string
  value: string | number
  sub?: string
}

interface NavModule {
  key: string
  label: string
  description: string
  href: string
  icon: React.ReactNode
  stats?: string
  tag?: string
}

// ─── Icons (inline SVG, no external deps) ────────────────────────────────────
const Icon = {
  Sessions: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/>
      <line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  Terms: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  Classes: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  ),
  Subjects: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 016.5 17H20"/>
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/>
    </svg>
  ),
  Students: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 00-3-3.87"/>
      <path d="M16 3.13a4 4 0 010 7.75"/>
    </svg>
  ),
  Enrollments: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 11 12 14 22 4"/>
      <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
    </svg>
  ),
  Assessment: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8" y1="6" x2="21" y2="6"/>
      <line x1="8" y1="12" x2="21" y2="12"/>
      <line x1="8" y1="18" x2="21" y2="18"/>
      <line x1="3" y1="6" x2="3.01" y2="6"/>
      <line x1="3" y1="12" x2="3.01" y2="12"/>
      <line x1="3" y1="18" x2="3.01" y2="18"/>
    </svg>
  ),
  Scores: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10"/>
      <line x1="12" y1="20" x2="12" y2="4"/>
      <line x1="6" y1="20" x2="6" y2="14"/>
    </svg>
  ),
  Results: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="6"/>
      <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/>
    </svg>
  ),
  ChevronRight: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  ),
  Dot: ({ active }: { active?: boolean }) => (
    <span style={{
      display: 'inline-block',
      width: 7,
      height: 7,
      borderRadius: '50%',
      background: active ? '#22c55e' : '#d1d5db',
      flexShrink: 0,
    }} />
  ),
  ArrowRight: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12"/>
      <polyline points="12 5 19 12 12 19"/>
    </svg>
  ),
}

// ─── Workflow steps ───────────────────────────────────────────────────────────
const WORKFLOW = [
  { step: '01', label: 'Session & Terms', desc: 'Define academic year and term periods' },
  { step: '02', label: 'Classes & Subjects', desc: 'Set up class levels and assign subjects' },
  { step: '03', label: 'Students & Enrollment', desc: 'Register students and enroll into classes' },
  { step: '04', label: 'Assessment Setup', desc: 'Configure CA, exam weights and scoring' },
  { step: '05', label: 'Score Entry', desc: 'Teachers enter scores per subject' },
  { step: '06', label: 'Compute & Publish', desc: 'Generate report cards and release results' },
]

// ─── Main component ───────────────────────────────────────────────────────────
export default function AcademicRecordsPage() {
  const params = useParams()
  const orgId = params?.orgId as string

  const [activeSession, setActiveSession] = useState<string | null>('2024/2025')
  const [activeTerm, setActiveTerm] = useState<string | null>('2nd Term')

  const base = `/orgs/${orgId}/academic-records`

  const modules: NavModule[] = [
    {
      key: 'sessions',
      label: 'Sessions',
      description: 'Manage academic years. Set active session for the entire org.',
      href: `${base}/sessions`,
      icon: <Icon.Sessions />,
      stats: '3 sessions',
    },
    {
      key: 'terms',
      label: 'Terms',
      description: 'Define 1st, 2nd, 3rd terms within each session.',
      href: `${base}/terms`,
      icon: <Icon.Terms />,
      stats: '3 terms',
    },
    {
      key: 'classes',
      label: 'Classes',
      description: 'Create class levels, sections, and configure subject assignments.',
      href: `${base}/classes`,
      icon: <Icon.Classes />,
      stats: '12 classes',
    },
    {
      key: 'subjects',
      label: 'Subjects',
      description: 'Manage subject catalog and assign teachers per class.',
      href: `${base}/subjects`,
      icon: <Icon.Subjects />,
      stats: '18 subjects',
    },
    {
      key: 'students',
      label: 'Students',
      description: 'View and manage student profiles, status, and passport photos.',
      href: `${base}/students`,
      icon: <Icon.Students />,
      stats: '342 students',
      tag: 'Active',
    },
    {
      key: 'enrollments',
      label: 'Enrollments',
      description: 'Enroll students into classes. Promote or repeat at session end.',
      href: `${base}/enrollments`,
      icon: <Icon.Enrollments />,
      stats: '342 enrolled',
    },
    {
      key: 'assessment-types',
      label: 'Assessment Types',
      description: 'Configure CA, exam, test weights and max scores for your school.',
      href: `${base}/assessment-types`,
      icon: <Icon.Assessment />,
      stats: '2 types',
    },
    {
      key: 'scores',
      label: 'Score Entry',
      description: 'Enter and manage scores per subject. Bulk entry with score sheets.',
      href: `${base}/scores`,
      icon: <Icon.Scores />,
      stats: 'Entry open',
      tag: 'Live',
    },
    {
      key: 'results',
      label: 'Results & Report Cards',
      description: 'Compute results, add remarks, and publish student report cards.',
      href: `${base}/results`,
      icon: <Icon.Results />,
      stats: '0 published',
    },
  ]

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@300;400;500;600&display=swap');

        .ar-root {
          font-family: 'DM Sans', sans-serif;
          background: #fafaf9;
          min-height: 100vh;
          color: #1a1917;
        }

        /* ── Header ── */
        .ar-header {
          border-bottom: 1px solid #e5e3de;
          background: #fafaf9;
          padding: 0 2rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
          height: 60px;
          position: sticky;
          top: 0;
          z-index: 10;
        }
        .ar-header-left {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .ar-breadcrumb {
          font-size: 13px;
          color: #8a8780;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .ar-breadcrumb span { color: #1a1917; font-weight: 500; }
        .ar-header-badge {
          display: flex;
          align-items: center;
          gap: 6px;
          background: #f0fdf4;
          border: 1px solid #bbf7d0;
          border-radius: 20px;
          padding: 3px 10px;
          font-size: 12px;
          color: #15803d;
          font-weight: 500;
        }

        /* ── Hero ── */
        .ar-hero {
          padding: 3.5rem 2rem 2.5rem;
          border-bottom: 1px solid #e5e3de;
        }
        .ar-hero-eyebrow {
          font-size: 11px;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #8a8780;
          font-weight: 500;
          margin-bottom: 12px;
        }
        .ar-hero-title {
          font-family: 'DM Serif Display', serif;
          font-size: clamp(2rem, 4vw, 3rem);
          font-weight: 400;
          line-height: 1.15;
          color: #1a1917;
          margin: 0 0 14px;
          max-width: 540px;
        }
        .ar-hero-title em {
          font-style: italic;
          color: #7c6f5a;
        }
        .ar-hero-sub {
          font-size: 15px;
          color: #5c5952;
          line-height: 1.6;
          max-width: 480px;
          font-weight: 300;
        }

        /* ── Stats strip ── */
        .ar-stats {
          display: flex;
          gap: 0;
          border-top: 1px solid #e5e3de;
          border-bottom: 1px solid #e5e3de;
          background: #fff;
          overflow-x: auto;
        }
        .ar-stat-item {
          padding: 1.25rem 2rem;
          border-right: 1px solid #e5e3de;
          min-width: 140px;
          flex-shrink: 0;
        }
        .ar-stat-item:last-child { border-right: none; }
        .ar-stat-value {
          font-family: 'DM Serif Display', serif;
          font-size: 1.75rem;
          color: #1a1917;
          line-height: 1;
          margin-bottom: 4px;
        }
        .ar-stat-label {
          font-size: 12px;
          color: #8a8780;
          font-weight: 400;
        }

        /* ── Body layout ── */
        .ar-body {
          display: grid;
          grid-template-columns: 1fr 300px;
          gap: 0;
          align-items: start;
        }
        @media (max-width: 900px) {
          .ar-body { grid-template-columns: 1fr; }
          .ar-sidebar { display: none; }
        }

        /* ── Module grid ── */
        .ar-modules {
          padding: 2rem;
          border-right: 1px solid #e5e3de;
        }
        .ar-section-label {
          font-size: 11px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #8a8780;
          font-weight: 600;
          margin-bottom: 1rem;
        }
        .ar-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 1px;
          background: #e5e3de;
          border: 1px solid #e5e3de;
          border-radius: 10px;
          overflow: hidden;
        }

        .ar-card {
          background: #fff;
          padding: 1.5rem;
          text-decoration: none;
          color: inherit;
          display: flex;
          flex-direction: column;
          gap: 14px;
          transition: background 0.15s ease;
          cursor: pointer;
          position: relative;
        }
        .ar-card:hover { background: #fafaf9; }
        .ar-card:hover .ar-card-arrow { opacity: 1; transform: translateX(0); }

        .ar-card-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
        }
        .ar-card-icon {
          width: 40px;
          height: 40px;
          border-radius: 8px;
          background: #f5f3ef;
          border: 1px solid #e5e3de;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #5c5952;
          flex-shrink: 0;
        }
        .ar-card-tag {
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          padding: 3px 8px;
          border-radius: 20px;
          border: 1px solid;
        }
        .ar-card-tag.live {
          color: #dc2626;
          background: #fef2f2;
          border-color: #fecaca;
        }
        .ar-card-tag.active {
          color: #15803d;
          background: #f0fdf4;
          border-color: #bbf7d0;
        }

        .ar-card-label {
          font-size: 15px;
          font-weight: 600;
          color: #1a1917;
          margin: 0;
        }
        .ar-card-desc {
          font-size: 13px;
          color: #6b6762;
          line-height: 1.5;
          font-weight: 400;
          margin: 0;
          flex: 1;
        }
        .ar-card-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: auto;
        }
        .ar-card-stats {
          font-size: 12px;
          color: #8a8780;
          font-weight: 400;
        }
        .ar-card-arrow {
          color: #8a8780;
          opacity: 0;
          transform: translateX(-4px);
          transition: all 0.15s ease;
          display: flex;
          align-items: center;
        }

        /* ── Sidebar ── */
        .ar-sidebar {
          padding: 2rem 1.5rem;
          display: flex;
          flex-direction: column;
          gap: 2rem;
        }

        .ar-sidebar-section { }
        .ar-sidebar-title {
          font-size: 11px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #8a8780;
          font-weight: 600;
          margin-bottom: 1rem;
        }

        /* ── Active context block ── */
        .ar-context-block {
          background: #fff;
          border: 1px solid #e5e3de;
          border-radius: 10px;
          overflow: hidden;
        }
        .ar-context-row {
          padding: 0.85rem 1rem;
          border-bottom: 1px solid #f0ede8;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .ar-context-row:last-child { border-bottom: none; }
        .ar-context-key {
          font-size: 12px;
          color: #8a8780;
          font-weight: 400;
          white-space: nowrap;
        }
        .ar-context-val {
          font-size: 13px;
          font-weight: 500;
          color: #1a1917;
          text-align: right;
        }
        .ar-context-val.active {
          color: #15803d;
          display: flex;
          align-items: center;
          gap: 5px;
        }

        /* ── Workflow ── */
        .ar-workflow {
          display: flex;
          flex-direction: column;
          gap: 0;
          background: #fff;
          border: 1px solid #e5e3de;
          border-radius: 10px;
          overflow: hidden;
        }
        .ar-workflow-step {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 0.9rem 1rem;
          border-bottom: 1px solid #f0ede8;
          position: relative;
        }
        .ar-workflow-step:last-child { border-bottom: none; }
        .ar-step-num {
          font-size: 10px;
          font-weight: 600;
          color: #b5b2ac;
          font-family: 'DM Serif Display', serif;
          margin-top: 2px;
          min-width: 18px;
        }
        .ar-step-content {}
        .ar-step-label {
          font-size: 13px;
          font-weight: 500;
          color: #1a1917;
          margin-bottom: 1px;
        }
        .ar-step-desc {
          font-size: 11.5px;
          color: #8a8780;
          line-height: 1.4;
        }

        /* ── Quick actions ── */
        .ar-quick {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .ar-quick-btn {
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
        .ar-quick-btn:hover {
          border-color: #c5c0b8;
          background: #fafaf9;
        }
        .ar-quick-btn svg { color: #8a8780; }
      `}</style>

      <div className="ar-root">

        {/* ── Header ── */}
        <header className="ar-header">
          <div className="ar-header-left">
            <nav className="ar-breadcrumb">
              <span style={{ color: '#8a8780' }}>Dashboard</span>
              <Icon.ChevronRight />
              <span>Academic Records</span>
            </nav>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {activeSession && (
              <div className="ar-header-badge">
                <Icon.Dot active />
                {activeSession} · {activeTerm}
              </div>
            )}
          </div>
        </header>

        {/* ── Hero ── */}
        <section className="ar-hero">
          <p className="ar-hero-eyebrow">Academic Records</p>
          <h1 className="ar-hero-title">
            One place for every<br />
            <em>result that matters.</em>
          </h1>
          <p className="ar-hero-sub">
            Manage sessions, classes, student enrollment, score entry,
            and report card publishing — all in a single connected workflow.
          </p>
        </section>

        {/* ── Stats strip ── */}
        <div className="ar-stats">
          {[
            { value: '342', label: 'Active students' },
            { value: '12', label: 'Classes' },
            { value: '18', label: 'Subjects' },
            { value: '2nd', label: 'Current term' },
            { value: '0', label: 'Published results' },
            { value: '3', label: 'Sessions' },
          ].map((s) => (
            <div key={s.label} className="ar-stat-item">
              <div className="ar-stat-value">{s.value}</div>
              <div className="ar-stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* ── Body ── */}
        <div className="ar-body">

          {/* ── Module grid ── */}
          <main className="ar-modules">
            <p className="ar-section-label">Modules</p>
            <div className="ar-grid">
              {modules.map((mod) => (
                <Link key={mod.key} href={mod.href} className="ar-card">
                  <div className="ar-card-top">
                    <div className="ar-card-icon">{mod.icon}</div>
                    {mod.tag && (
                      <span className={`ar-card-tag ${mod.tag.toLowerCase()}`}>
                        {mod.tag}
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="ar-card-label">{mod.label}</p>
                  </div>
                  <p className="ar-card-desc">{mod.description}</p>
                  <div className="ar-card-footer">
                    <span className="ar-card-stats">{mod.stats}</span>
                    <span className="ar-card-arrow"><Icon.ArrowRight /></span>
                  </div>
                </Link>
              ))}
            </div>
          </main>

          {/* ── Sidebar ── */}
          <aside className="ar-sidebar">

            {/* Active context */}
            <div className="ar-sidebar-section">
              <p className="ar-sidebar-title">Active Context</p>
              <div className="ar-context-block">
                <div className="ar-context-row">
                  <span className="ar-context-key">Session</span>
                  <span className="ar-context-val active">
                    <Icon.Dot active />
                    {activeSession ?? '—'}
                  </span>
                </div>
                <div className="ar-context-row">
                  <span className="ar-context-key">Term</span>
                  <span className="ar-context-val">{activeTerm ?? '—'}</span>
                </div>
                <div className="ar-context-row">
                  <span className="ar-context-key">Score entry</span>
                  <span className="ar-context-val" style={{ color: '#dc2626' }}>Open</span>
                </div>
                <div className="ar-context-row">
                  <span className="ar-context-key">Results</span>
                  <span className="ar-context-val">Not published</span>
                </div>
              </div>
            </div>

            {/* Workflow */}
            <div className="ar-sidebar-section">
              <p className="ar-sidebar-title">Term Workflow</p>
              <div className="ar-workflow">
                {WORKFLOW.map((w) => (
                  <div key={w.step} className="ar-workflow-step">
                    <span className="ar-step-num">{w.step}</span>
                    <div className="ar-step-content">
                      <div className="ar-step-label">{w.label}</div>
                      <div className="ar-step-desc">{w.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick actions */}
            <div className="ar-sidebar-section">
              <p className="ar-sidebar-title">Quick Actions</p>
              <div className="ar-quick">
                {[
                  { label: 'Enter scores', href: `${base}/scores` },
                  { label: 'Enroll students', href: `${base}/enrollments` },
                  { label: 'Promote class', href: `${base}/enrollments?action=promote` },
                  { label: 'Publish results', href: `${base}/results` },
                  { label: 'View report cards', href: `${base}/results?view=cards` },
                ].map((a) => (
                  <Link key={a.label} href={a.href} className="ar-quick-btn">
                    {a.label}
                    <Icon.ArrowRight />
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