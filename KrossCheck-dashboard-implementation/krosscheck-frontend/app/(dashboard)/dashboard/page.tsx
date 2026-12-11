'use client';

// app/(dashboard)/page.tsx
//
// HIERARCHY
// 1. ElegantHeroBanner  greeting + wallet + promo carousel   identity + status shortcut
// 2. MetricsPanel       performance numbers at a glance      status
// 3. QuickAccess        fast navigation shortcuts            action
// 4. SectorsGrid        content explorer                     discovery
//    + sidebar: QuestionOfTheDay, DidYouKnow, Notifications
// 5. RecentResultsList  past exam results                    history
// 6. ActivityFeed       full activity log                    detail

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext'
import {
    dashboardService,
    DashboardPayload,
} from '@/lib/services/dashboard.service';

import ElegantHeroBanner from '@/components/dashboard/widgets/ElegantHeroBanner';
import { MetricsPanel } from '@/components/dashboard/widgets/MetricsPanel';
import { QuickAccess } from '@/components/dashboard/widgets/QuickAccess';
import { SectorsGrid } from '@/components/dashboard/widgets/SectorsGrid';
import { QuestionOfTheDay } from '@/components/dashboard/widgets/QuestionOfTheDay';
import { DidYouKnow } from '@/components/dashboard/widgets/DidYouKnow';
import { NotificationsPanel } from '@/components/dashboard/widgets/NotificationsPanel';
import { RecentResultsList } from '@/components/dashboard/widgets/RecentResultsList';
import { ActivityFeed } from '@/components/dashboard/widgets/ActivityFeed';
import { DashboardSkeleton } from '@/components/dashboard/widgets/DashboardSkeleton';
import { ReferralPromoCard } from '@/components/referral/ReferAndEarnPromoCard';
import { roleDashboardService, RoleDashboardOverview } from '@/lib/services/role-dashboard.service';
import Link from 'next/link';
import { ArrowUpRight, Users, Building2, FileText, BarChart3, BookOpen, Wallet, GraduationCap, UserCog, ClipboardList } from 'lucide-react';

function readLocal(key: string): any {
    try {
        const v = localStorage.getItem(key);
        return v ? JSON.parse(v) : null;
    } catch { return null; }
}


const workspaceCards: Record<string, { title: string; href: string; icon: React.ElementType; fields: Array<[string, string]> }> = {
    members: { title: 'People and organisations', href: '/dashboard/users', icon: Users, fields: [['totalUsers', 'Users'], ['totalOrganizations', 'Organisations'], ['activeOrganizations', 'Active organisations'], ['activeMemberships', 'Active memberships'], ['total', 'Members'], ['active', 'Active members'], ['pendingInvitations', 'Pending invitations']] },
    examinations: { title: 'Examinations', href: '/dashboard/exams', icon: ClipboardList, fields: [['totalExams', 'Exams'], ['publishedExams', 'Published'], ['totalAttempts', 'Attempts'], ['completedResults', 'Completed results']] },
    analytics: { title: 'Performance analytics', href: '/dashboard/exam-base', icon: BarChart3, fields: [['totalAttempts', 'Attempts'], ['completedResults', 'Completed'], ['passedResults', 'Passed'], ['passRate', 'Pass rate']] },
    questions: { title: 'Question bank', href: '/dashboard/questions', icon: FileText, fields: [['total', 'Questions'], ['active', 'Active questions']] },
    academic: { title: 'Academic management', href: '/dashboard/academic-records', icon: GraduationCap, fields: [['sessions', 'Sessions'], ['classes', 'Classes'], ['subjects', 'Subjects']] },
    courses: { title: 'Courses and learning', href: '/dashboard/courses', icon: BookOpen, fields: [['total', 'Courses'], ['published', 'Published'], ['students', 'Students']] },
    subscriptions: { title: 'Subscriptions', href: '/dashboard/billing/subscriptions', icon: Wallet, fields: [['total', 'Subscriptions'], ['active', 'Active'], ['pastDue', 'Past due']] },
    finance: { title: 'Finance and billing', href: '/dashboard/transactions', icon: Wallet, fields: [['invoices', 'Invoices'], ['paidInvoices', 'Paid invoices'], ['completedPayments', 'Completed payments'], ['totalInvoices', 'Total invoices']] },
    agents: { title: 'Agent operations', href: '/dashboard/agent/admin', icon: UserCog, fields: [['total', 'Agents'], ['pending', 'Pending'], ['approved', 'Approved']] },
    projecthub: { title: 'ProjectHub operations', href: '/projecthub/admin/analytics', icon: Building2, fields: [['projects', 'Projects'], ['creators', 'Creators'], ['pendingVerifications', 'Pending verifications'], ['openDisputes', 'Open disputes']] },
    feedback: { title: 'User feedback', href: '/dashboard/feedback', icon: FileText, fields: [['total', 'Feedback items'], ['newItems', 'New'], ['unresolved', 'Unresolved']] },
    pastQuestions: { title: 'Past-question review', href: '/dashboard/admin/past-questions', icon: ClipboardList, fields: [['total', 'Submissions'], ['pending', 'Pending review'], ['approved', 'Approved']] },
}

function WorkspaceOverview({ overview }: { overview: RoleDashboardOverview }) {
    const widgetEntries = Object.entries(overview.widgets).filter(([key]) => workspaceCards[key])
    return (
        <section className="space-y-4" aria-label="Workspace overview">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {overview.scope === 'PLATFORM' ? 'System platform' : 'Organisation workspace'}
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-slate-900">
                        {overview.scope === 'PLATFORM' ? 'Platform overview' : overview.organization?.name ?? 'Workspace overview'}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        {overview.role?.name ? `${overview.role.name} dashboard` : 'Your permitted workspace metrics'}
                    </p>
                </div>
                <Link href="/dashboard/management" className="inline-flex items-center gap-1 text-sm font-medium text-slate-700 hover:text-slate-950">
                    Open management <ArrowUpRight className="h-4 w-4" />
                </Link>
            </div>
            {widgetEntries.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {widgetEntries.map(([key, values]) => {
                        const config = workspaceCards[key]
                        const Icon = config.icon
                        const fields = config.fields.filter(([field]) => values[field] !== undefined)
                        return (
                            <article key={key} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2.5">
                                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700"><Icon className="h-4 w-4" /></span>
                                        <h3 className="font-semibold text-slate-900">{config.title}</h3>
                                    </div>
                                    <Link href={config.href} aria-label={`Open ${config.title}`} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"><ArrowUpRight className="h-4 w-4" /></Link>
                                </div>
                                <div className="mt-4 grid grid-cols-2 gap-3">
                                    {fields.map(([field, label]) => (
                                        <div key={field}>
                                            <p className="text-xl font-bold tabular-nums text-slate-900">
                                                {field === 'passRate' ? `${Number(values[field]).toFixed(1)}%` : Number(values[field]).toLocaleString()}
                                            </p>
                                            <p className="text-xs text-slate-500">{label}</p>
                                        </div>
                                    ))}
                                </div>
                            </article>
                        )
                    })}
                </div>
            ) : (
                <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">Your current permissions do not expose management metrics in this workspace.</p>
            )}
            {overview.recentActivity.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <h3 className="font-semibold text-slate-900">Recent workspace activity</h3>
                    <ul className="mt-3 divide-y divide-slate-100">
                        {overview.recentActivity.slice(0, 5).map((item) => (
                            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                                <span className="text-slate-700"><strong className="font-medium">{item.actor}</strong> · {item.action} {item.entityType}</span>
                                <time className="text-xs text-slate-400" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </section>
    )
}

export default function DashboardPage() {
    const { user, org, memberships } = useAuth();

    const [data, setData] = useState<DashboardPayload | null>(null);
    const [loading, setLoading] = useState(true);
    const [workspace, setWorkspace] = useState<RoleDashboardOverview | null>(null);
    const load = useCallback(async () => {
        if (!user?.id) return;
        setLoading(true);
        const resolved = dashboardService.resolveIdentity(memberships ?? [], org?.id ?? null);
        const [payload, workspacePayload] = await Promise.all([dashboardService.load({
            userId: user.id,
            orgId: org?.id ?? null,
            rawWallet: (user as any).wallet ?? readLocal('auth_me_wallet'),
            rawMetrics: null, // Management metrics come only from the permission-scoped backend overview.
            identity: resolved,
        }), roleDashboardService.getOverview().catch(() => null)]);
        setData(payload);
        setWorkspace(workspacePayload);
        setLoading(false);
    }, [user?.id, org?.id, memberships]);

    useEffect(() => { load(); }, [load]);

    if (loading || !user) return <DashboardSkeleton />;

    // Format wallet balance for the banner — null hides the pill
    const walletBalance = data?.wallet
        ? dashboardService.formatBalance(data.wallet.balance, data.wallet.currency)
        : null;

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto space-y-4">

                {/* 1 ── Identity + promo + wallet shortcut ─────────────── */}
                <ElegantHeroBanner
                    greeting={dashboardService.getGreeting()}
                    firstName={user.firstName || user.email}
                    walletBalance={walletBalance}
                    walletHref="/dashboard/wallet"
                />

                {workspace && workspace.visibleWidgets.length > 0 && (
                    <WorkspaceOverview overview={workspace} />
                )}
                {(workspace?.personal?.agent || workspace?.personal?.creator) && (
                    <div className="grid gap-3 sm:grid-cols-2">
                        {workspace.personal.agent && (
                            <article className="rounded-xl border border-slate-200 bg-white p-4">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Agent dashboard</p>
                                <div className="mt-3 grid grid-cols-2 gap-3">
                                    <div><p className="text-xl font-bold text-slate-900">{workspace.personal.agent.totalSales.toLocaleString()}</p><p className="text-xs text-slate-500">Total sales</p></div>
                                    <div><p className="text-xl font-bold text-slate-900">{workspace.personal.agent.totalCommission.toLocaleString()}</p><p className="text-xs text-slate-500">Commission</p></div>
                                </div>
                                <p className="mt-3 text-xs text-slate-500">Agent status: {workspace.personal.agent.status} · KYC: {workspace.personal.agent.kycStatus}</p>
                                <Link href="/dashboard/agent/analytics" className="mt-3 inline-flex text-sm font-medium text-slate-700 hover:text-slate-950">View agent analytics <ArrowUpRight className="ml-1 h-4 w-4" /></Link>
                            </article>
                        )}
                        {workspace.personal.creator && (
                            <article className="rounded-xl border border-slate-200 bg-white p-4">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">ProjectHub creator dashboard</p>
                                <div className="mt-3 grid grid-cols-2 gap-3">
                                    <div><p className="text-xl font-bold text-slate-900">{workspace.personal.creator.completedOrders.toLocaleString()}</p><p className="text-xs text-slate-500">Completed orders</p></div>
                                    <div><p className="text-xl font-bold text-slate-900">{workspace.personal.creator.averageRating.toFixed(1)}</p><p className="text-xs text-slate-500">Average rating</p></div>
                                </div>
                                <p className="mt-3 text-xs text-slate-500">Verification: {workspace.personal.creator.isVerified ? 'Verified' : 'Not verified'}</p>
                                <Link href="/projecthub/creator" className="mt-3 inline-flex text-sm font-medium text-slate-700 hover:text-slate-950">Open creator dashboard <ArrowUpRight className="ml-1 h-4 w-4" /></Link>
                            </article>
                        )}
                    </div>
                )}

                {/* 2 ── Performance metrics ─────────────────────────────── */}
                {workspace && workspace.visibleWidgets.length > 0 && (
                    <h2 className="pt-2 text-sm font-semibold uppercase tracking-wide text-slate-500">My learning</h2>
                )}
                <MetricsPanel
                    adminMetrics={data?.adminMetrics ?? null}
                    personalMetrics={data?.personalMetrics ?? null}
                    wallet={data?.wallet ?? null}
                    formatBalance={dashboardService.formatBalance}
                />

                {/* 3 ── Fast shortcuts ──────────────────────────────────── */}
                <QuickAccess />
                <ReferralPromoCard />

                {/* 4 ── Content explorer + ambient sidebar ─────────────── */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
                    <div className="xl:col-span-2 space-y-4">
                        <SectorsGrid sectors={data?.sectors ?? []} />
                        <RecentResultsList
                            results={data?.recentResults ?? []}
                            error={data?.errors?.recentResults}
                        />
                        <ActivityFeed
                            activities={data?.recentActivity ?? []}
                            error={data?.errors?.recentActivity}
                        />
                    </div>

                    {/* Sidebar stays visible while user scrolls the grid */}
                    <div className="flex flex-col gap-4 xl:sticky xl:top-6">
                        <QuestionOfTheDay />
                        <DidYouKnow />
                        <NotificationsPanel
                            notifications={data?.notifications ?? []}
                            error={data?.errors?.notifications}
                            onMarkRead={async (id) => {
                                await dashboardService.markNotificationRead(id);
                                load();
                            }}
                        />
                    </div>
                </div>

            </div>
        </div>
    );
}