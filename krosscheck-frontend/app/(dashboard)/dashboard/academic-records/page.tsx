'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { academicRecordsService } from '@/lib/services/academic-records.service'
import {
    Calendar,
    Clock,
    Home,
    BookOpen,
    Users,
    ClipboardList,
    BarChart2,
    Award,
    CheckSquare,
    ChevronRight,
    ArrowRight,
    Dot,
} from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────────
interface NavModule {
    key: string
    label: string
    description: string
    href: string
    icon: React.ReactNode
    stats?: string
    tag?: 'Live' | 'Active'
}

interface StatsData {
    students: number
    classes: number
    subjects: number
    currentTerm: string
    publishedResults: number
    sessions: number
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
    const { org: activeOrg } = useAuth()

    const [activeSession, setActiveSession] = useState<string | null>(null)
    const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
    const [activeTerm, setActiveTerm] = useState<string | null>(null)
    const [stats, setStats] = useState<StatsData>({
        students: 0,
        classes: 0,
        subjects: 0,
        currentTerm: '—',
        publishedResults: 0,
        sessions: 0,
    })
    const [loadingContext, setLoadingContext] = useState(true)
    const [scoreEntryOpen, setScoreEntryOpen] = useState(false)
    const [resultsPublished, setResultsPublished] = useState(false)

    const base = `/dashboard/academic-records`

    // ─── Load real data ──────────────────────────────────────────────────────────
    useEffect(() => {
        const orgId = activeOrg?.id
        if (!orgId) {
            console.log('No active organization')
            return
        }

        const loadContext = async () => {
            setLoadingContext(true)
            try {
                // Load in parallel
                const [sessionsData, classesData, subjectsData, studentsData] =
                    await Promise.allSettled([
                        academicRecordsService.sessions.list(orgId, { take: 50 }),
                        academicRecordsService.classes.list(orgId, { isActive: true, take: 100 }),
                        academicRecordsService.subjects.list(orgId, { isActive: true, take: 100 }),
                        academicRecordsService.students.list(orgId, { status: 'ACTIVE', take: 1 }),
                    ])

                // Sessions — find active one
                let sessionCount = 0
                let activeSessionName: string | null = null
                let foundSessionId: string | null = null
                let activeTermName: string | null = null

                if (sessionsData.status === 'fulfilled') {
                    const sessions = sessionsData.value
                    sessionCount = sessions.total
                    const active = sessions.items.find((s) => s.isActive)
                    if (active) {
                        activeSessionName = active.name
                        foundSessionId = active.id
                        setActiveSessionId(active.id)

                        // Load terms for active session
                        try {
                            const termsData = await academicRecordsService.terms.list(
                                orgId,
                                active.id,
                                { take: 10 },
                            )
                            const activeTerm = termsData.items.find((t) => t.isActive)
                            if (activeTerm) activeTermName = activeTerm.name

                            setScoreEntryOpen(!!activeTerm)
                        } catch {
                            // terms failed — non-fatal
                        }
                    }
                }

                setActiveSession(activeSessionName)
                setActiveTerm(activeTermName)

                // Stats
                const classCount =
                    classesData.status === 'fulfilled' ? classesData.value.total : 0
                const subjectCount =
                    subjectsData.status === 'fulfilled' ? subjectsData.value.total : 0
                const studentCount =
                    studentsData.status === 'fulfilled' ? studentsData.value.total : 0

                // Load published results count if we have an active term
                let publishedCount = 0
                if (foundSessionId && activeTermName) {
                    try {
                        const resultsData = await academicRecordsService.results.list(orgId, {
                            isPublished: true,
                            take: 1,
                        })
                        publishedCount = resultsData.total
                        setResultsPublished(publishedCount > 0)
                    } catch {
                        // non-fatal
                    }
                }

                setStats({
                    students: studentCount,
                    classes: classCount,
                    subjects: subjectCount,
                    currentTerm: activeTermName ?? '—',
                    publishedResults: publishedCount,
                    sessions: sessionCount,
                })
            } catch (err) {
                console.error('Failed to load academic records context:', err)
            } finally {
                setLoadingContext(false)
            }
        }

        loadContext()
    }, [activeOrg?.id]) // ✅ Depend on activeOrg.id


    // If no active organization, show message
    if (!activeOrg?.id) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <h2 className="text-xl font-semibold text-gray-900">No Organization Selected</h2>
                    <p className="text-gray-600 mt-2">Please select or create an organization to continue.</p>
                </div>
            </div>
        )
    }


    // ─── Modules ─────────────────────────────────────────────────────────────────
    const modules: NavModule[] = [
        {
            key: 'sessions',
            label: 'Sessions',
            description: 'Manage academic years. Set active session for the entire org.',
            href: `${base}/sessions`,
            icon: <Calendar size={18} />,
            stats: loadingContext
                ? '...'
                : `${stats.sessions} session${stats.sessions !== 1 ? 's' : ''}`,
        },
        {
            key: 'terms',
            label: 'Terms',
            description: 'Define 1st, 2nd, 3rd terms or semesters within each session.',
            href: activeSessionId
                ? `${base}/sessions/${activeSessionId}/terms`
                : `${base}/sessions`,
            icon: <Clock size={18} />,
            stats: activeTerm ? `Active: ${activeTerm}` : 'No active term',
        },
        {
            key: 'classes',
            label: 'Classes',
            description: 'Create class levels, sections, and configure subject assignments.',
            href: `${base}/classes`,
            icon: <Home size={18} />,
            stats: loadingContext
                ? '...'
                : `${stats.classes} class${stats.classes !== 1 ? 'es' : ''}`,
        },
        {
            key: 'subjects',
            label: 'Subjects',
            description: 'Manage subject catalog and assign teachers per class.',
            href: `${base}/subjects`,
            icon: <BookOpen size={18} />,
            stats: loadingContext
                ? '...'
                : `${stats.subjects} subject${stats.subjects !== 1 ? 's' : ''}`,
        },
        {
            key: 'students',
            label: 'Students',
            description: 'View and manage student profiles, status, and passport photos.',
            href: `${base}/students`,
            icon: <Users size={18} />,
            stats: loadingContext
                ? '...'
                : `${stats.students} active`,
            tag: 'Active',
        },
        {
            key: 'enrollments',
            label: 'Enrollments',
            description: 'Enroll students into classes. Promote or repeat at session end.',
            href: `${base}/enrollments`,
            icon: <CheckSquare size={18} />,
            stats: loadingContext ? '...' : `${stats.students} enrolled`,
        },
        {
            key: 'assessment-types',
            label: 'Assessment Types',
            description: 'Configure CA, exam, test weights and max scores for your school.',
            href: `${base}/assessment-types`,
            icon: <ClipboardList size={18} />,
            stats: 'CA · Exam · Test',
        },
        {
            key: 'scores',
            label: 'Score Entry',
            description: 'Enter and manage scores per subject. Bulk entry with score sheets.',
            href: `${base}/scores`,
            icon: <BarChart2 size={18} />,
            stats: loadingContext ? '...' : scoreEntryOpen ? 'Entry open' : 'Entry closed',
            tag: scoreEntryOpen ? 'Live' : undefined,
        },
        {
            key: 'results',
            label: 'Results & Report Cards',
            description: 'Compute results, add remarks, and publish student report cards.',
            href: `${base}/results`,
            icon: <Award size={18} />,
            stats: loadingContext
                ? '...'
                : `${stats.publishedResults} published`,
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
        .ar-breadcrumb {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          color: #8a8780;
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
        .ar-header-badge-neutral {
          display: flex;
          align-items: center;
          gap: 6px;
          background: #f5f3ef;
          border: 1px solid #e5e3de;
          border-radius: 20px;
          padding: 3px 10px;
          font-size: 12px;
          color: #8a8780;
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
          color: #2563eb;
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
          border-bottom: 1px solid #e5e3de;
          background: #fff;
          overflow-x: auto;
        }
        .ar-stat-item {
          padding: 1.25rem 2rem;
          border-right: 1px solid #e5e3de;
          min-width: 130px;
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
        .ar-stat-value.loading {
          background: #f0ede8;
          border-radius: 4px;
          color: transparent;
          animation: pulse 1.5s ease-in-out infinite;
          width: 48px;
          height: 28px;
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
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
          align-items: start;
        }
        @media (max-width: 900px) {
          .ar-body { grid-template-columns: 1fr; }
          .ar-sidebar { display: none; }
        }

        /* ── Modules ── */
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
          gap: 12px;
          transition: background 0.15s;
          position: relative;
        }
        .ar-card:hover { background: #f7f5f2; }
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
          background: #eff6ff;
          border: 1px solid #dbeafe;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #2563eb;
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
          flex: 1;
          margin: 0;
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
        }
        .ar-card-arrow {
          color: #2563eb;
          opacity: 0;
          transform: translateX(-4px);
          transition: all 0.15s;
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
        .ar-sidebar-title {
          font-size: 11px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #8a8780;
          font-weight: 600;
          margin-bottom: 1rem;
        }

        /* ── Context block ── */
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
        .ar-context-key { font-size: 12px; color: #8a8780; }
        .ar-context-val { font-size: 13px; font-weight: 500; color: #1a1917; }
        .ar-context-val.green { color: #15803d; display: flex; align-items: center; gap: 5px; }
        .ar-context-val.red { color: #dc2626; }
        .ar-context-val.muted { color: #8a8780; }
        .ar-dot {
          width: 7px; height: 7px;
          border-radius: 50%;
          display: inline-block;
          flex-shrink: 0;
        }
        .ar-dot.green { background: #22c55e; }
        .ar-dot.gray { background: #d1d5db; }
        .ar-dot.red { background: #ef4444; }

        /* ── Workflow ── */
        .ar-workflow {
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
        .ar-step-label { font-size: 13px; font-weight: 500; color: #1a1917; margin-bottom: 1px; }
        .ar-step-desc { font-size: 11.5px; color: #8a8780; line-height: 1.4; }

        /* ── Quick actions ── */
        .ar-quick { display: flex; flex-direction: column; gap: 6px; }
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
          font-family: 'DM Sans', sans-serif;
        }
        .ar-quick-btn:hover { border-color: #2563eb; background: #eff6ff; color: #2563eb; }
        .ar-quick-btn:hover svg { color: #2563eb; }
        .ar-quick-btn svg { color: #8a8780; transition: color 0.12s; }

        @media (max-width: 640px) {
          .ar-header { padding: 0 1rem; }
          .ar-hero { padding: 2rem 1rem 1.5rem; }
          .ar-modules { padding: 1.5rem 1rem; }
          .ar-stat-item { padding: 1rem 1.25rem; min-width: 110px; }
        }
      `}</style>

            <div className="ar-root">

                {/* ── Header ── */}
                <header className="ar-header">
                    <nav className="ar-breadcrumb">
                        <span style={{ color: '#8a8780' }}>{activeOrg?.name ?? 'Dashboard'}</span>
                        <ChevronRight size={14} strokeWidth={2} color="#c5c0b8" />
                        <span>Academic Records</span>
                    </nav>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {loadingContext ? (
                            <div className="ar-header-badge-neutral">
                                <span className="ar-dot gray" />
                                Loading...
                            </div>
                        ) : activeSession ? (
                            <div className="ar-header-badge">
                                <span className="ar-dot green" />
                                {activeSession}{activeTerm ? ` · ${activeTerm}` : ''}
                            </div>
                        ) : (
                            <div className="ar-header-badge-neutral">
                                <span className="ar-dot gray" />
                                No active session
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
                        {
                            value: loadingContext ? '' : stats.students.toLocaleString(),
                            label: 'Active students',
                        },
                        {
                            value: loadingContext ? '' : String(stats.classes),
                            label: 'Classes',
                        },
                        {
                            value: loadingContext ? '' : String(stats.subjects),
                            label: 'Subjects',
                        },
                        {
                            value: loadingContext ? '' : stats.currentTerm,
                            label: 'Current term',
                        },
                        {
                            value: loadingContext ? '' : String(stats.publishedResults),
                            label: 'Published results',
                        },
                        {
                            value: loadingContext ? '' : String(stats.sessions),
                            label: 'Sessions',
                        },
                    ].map((s) => (
                        <div key={s.label} className="ar-stat-item">
                            <div className={`ar-stat-value${loadingContext ? ' loading' : ''}`}>
                                {s.value}
                            </div>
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
                                    <p className="ar-card-label">{mod.label}</p>
                                    <p className="ar-card-desc">{mod.description}</p>
                                    <div className="ar-card-footer">
                                        <span className="ar-card-stats">{mod.stats}</span>
                                        <span className="ar-card-arrow">
                                            <ArrowRight size={14} />
                                        </span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </main>

                    {/* ── Sidebar ── */}
                    <aside className="ar-sidebar">

                        {/* Active context */}
                        <div>
                            <p className="ar-sidebar-title">Active Context</p>
                            <div className="ar-context-block">
                                <div className="ar-context-row">
                                    <span className="ar-context-key">Session</span>
                                    {loadingContext ? (
                                        <span className="ar-context-val muted">—</span>
                                    ) : activeSession ? (
                                        <span className="ar-context-val green">
                                            <span className="ar-dot green" />
                                            {activeSession}
                                        </span>
                                    ) : (
                                        <span className="ar-context-val muted">Not set</span>
                                    )}
                                </div>
                                <div className="ar-context-row">
                                    <span className="ar-context-key">Term</span>
                                    <span className={`ar-context-val ${activeTerm ? '' : 'muted'}`}>
                                        {loadingContext ? '—' : activeTerm ?? 'Not set'}
                                    </span>
                                </div>
                                <div className="ar-context-row">
                                    <span className="ar-context-key">Score entry</span>
                                    {loadingContext ? (
                                        <span className="ar-context-val muted">—</span>
                                    ) : scoreEntryOpen ? (
                                        <span className="ar-context-val red">Open</span>
                                    ) : (
                                        <span className="ar-context-val muted">Closed</span>
                                    )}
                                </div>
                                <div className="ar-context-row">
                                    <span className="ar-context-key">Results</span>
                                    {loadingContext ? (
                                        <span className="ar-context-val muted">—</span>
                                    ) : resultsPublished ? (
                                        <span className="ar-context-val green">
                                            <span className="ar-dot green" />
                                            {stats.publishedResults} published
                                        </span>
                                    ) : (
                                        <span className="ar-context-val muted">Not published</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Workflow */}
                        <div>
                            <p className="ar-sidebar-title">Term Workflow</p>
                            <div className="ar-workflow">
                                {WORKFLOW.map((w) => (
                                    <div key={w.step} className="ar-workflow-step">
                                        <span className="ar-step-num">{w.step}</span>
                                        <div>
                                            <div className="ar-step-label">{w.label}</div>
                                            <div className="ar-step-desc">{w.desc}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Quick actions */}
                        <div>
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
                                        <ArrowRight size={13} />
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