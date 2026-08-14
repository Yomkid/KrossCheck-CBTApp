// app/projecthub/admin/page.tsx
'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import {
    AlertTriangle,
    ArrowRight,
    CheckCircle2,
    Clock3,
    FileCheck2,
    Settings,
    ShieldCheck,
    Users,
    Wallet,
    Activity,
    RefreshCw,
    ChevronRight,
    TrendingUp,
    TrendingDown,
    DollarSign,
    ShoppingCart,
    Briefcase,
    FileText,
    Award,
    BarChart3,
    PieChart,
    Calendar,
    UserCheck,
    UserX,
    BookOpen,
    CheckSquare,
    XCircle,
    Clock,
    Star,
    Zap,
    Eye,
    MessageSquare,
} from 'lucide-react'

import { projecthubService } from '@/lib/services/projecthub.service'
import type {
    HubCreatorVerification,
    HubDispute,
    HubSettingsData,
    HubOrder,
} from '@/lib/services/projecthub.service'

import { cn } from '@/lib/utils/projecthub'
import { useProjectHubAccess } from '@/hooks/useProjectHubAccess'

// Chart.js components (install: npm install chart.js react-chartjs-2)
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    PointElement,
    LineElement,
} from 'chart.js'
import { Bar, Line, Doughnut } from 'react-chartjs-2'

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    PointElement,
    LineElement
)

interface DashboardStats {
    stats: {
        creators: {
            total: number;
            verified: number;
            pendingVerification: number;
            verificationRate: number;
        };
        projects: {
            total: number;
            published: number;
            draftRate: number;
        };
        requests: {
            total: number;
            open: number;
            fulfillmentRate: number;
        };
        orders: {
            total: number;
            completed: number;
            completionRate: number;
        };
        revenue: {
            total: number;
            platformFees: number;
            averageOrderValue: number;
        };
        disputes: {
            open: number;
            resolutionRate: number;
        };
        bids: {
            total: number;
            active: number;
            conversionRate: number;
        };
    };
    monthlyRevenue: Array<{
        month: string;
        total: number;
        fees: number;
    }>;
    recentActivity: {
        recentOrders: HubOrder[];
        recentVerifications: HubCreatorVerification[];
        recentDisputes: HubDispute[];
    };
    topCreators: Array<{
        id: string;
        name: string;
        avatar: string | null;
        earnings: number;
        completedOrders: number;
        rating: number;
        isVerified: boolean;
    }>;
    popularProjects: Array<{
        id: string;
        title: string;
        price: number;
        sales: number;
        rating: number | null;
        creator: string;
    }>;
    feeDistribution: {
        average: number;
        min: number;
        max: number;
    };
}

export default function ProjectHubAdminPage() {
    const { loading: accessLoading, isAdmin } = useProjectHubAccess()
    
    const [stats, setStats] = useState<DashboardStats | null>(null)
    const [settings, setSettings] = useState<HubSettingsData | null>(null)
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const loadDashboard = async (refresh = false) => {
        try {
            setError(null)
            if (refresh) setRefreshing(true)
            else setLoading(true)

            const [statsData, settingsData] = await Promise.all([
                projecthubService.admin.getDashboardStats(),
                projecthubService.settings.get(),
            ])

            setStats(statsData)
            setSettings(settingsData)
        } catch (err) {
            console.error('Failed to load admin dashboard:', err)
            setError('Failed to load dashboard data. Please try again.')
        } finally {
            setLoading(false)
            setRefreshing(false)
        }
    }

    useEffect(() => {
        if (!accessLoading && isAdmin) {
            loadDashboard()
        }
    }, [accessLoading, isAdmin])

    if (accessLoading) return <AdminLoading />
    if (!isAdmin) return <AccessDenied />

    return (
        <div className="space-y-8 pb-8">
            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                        ProjectHub Analytics
                    </h1>
                    <p className="mt-1.5 text-sm text-slate-500">
                        Comprehensive overview of marketplace performance, creator activity, and platform revenue.
                    </p>
                </div>
                <button
                    onClick={() => loadDashboard(true)}
                    disabled={refreshing}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                    <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
                    {refreshing ? 'Refreshing...' : 'Refresh Data'}
                </button>
            </div>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
                    <AlertTriangle className="inline h-5 w-5 mr-2" />
                    {error}
                </div>
            )}

            {loading ? (
                <DashboardSkeleton />
            ) : stats ? (
                <>
                    {/* KPI Cards */}
                    <KpiCards stats={stats.stats} />

                    {/* Charts Row */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <RevenueChart data={stats.monthlyRevenue} />
                        <ActivityChart stats={stats.stats} />
                    </div>

                    {/* More Stats */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                        <CreatorStats stats={stats.stats.creators} />
                        <ProjectStats stats={stats.stats.projects} />
                        <OrderStats stats={stats.stats.orders} />
                    </div>

                    {/* Top Creators & Popular Projects */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <TopCreators creators={stats.topCreators} />
                        <PopularProjects projects={stats.popularProjects} />
                    </div>

                    {/* Recent Activity */}
                    <RecentActivity activity={stats.recentActivity} />

                    {/* Quick Actions */}
                    <QuickActions 
                        pendingVerifications={stats.stats.creators.pendingVerification}
                        openDisputes={stats.stats.disputes.open}
                        settings={settings}
                    />
                </>
            ) : (
                <EmptyState />
            )}
        </div>
    )
}

// ──────────────────────────────────────────────────────────────
// KPI CARDS
// ──────────────────────────────────────────────────────────────

function KpiCards({ stats }: { stats: DashboardStats['stats'] }) {
    const cards: Array<{
        label: string
        value: string | number
        change: string
        trend: 'up' | 'down'
        icon: React.ElementType
        color: 'emerald' | 'blue' | 'purple' | 'amber' | 'cyan' | 'red'
        description: string
    }> = [
        {
            label: 'Total Revenue',
            value: `₦${formatNumber(stats.revenue.total)}`,
            change: '+12.5%',
            trend: 'up',
            icon: DollarSign,
            color: 'emerald',
            description: `${formatNumber(stats.revenue.platformFees)} in platform fees`,
        },
        {
            label: 'Total Orders',
            value: formatNumber(stats.orders.total),
            change: `${stats.orders.completionRate}% completed`,
            trend: stats.orders.completionRate > 70 ? 'up' : 'down',
            icon: ShoppingCart,
            color: 'blue',
            description: `${formatNumber(stats.orders.completed)} completed orders`,
        },
        {
            label: 'Verified Creators',
            value: formatNumber(stats.creators.verified),
            change: `${stats.creators.verificationRate}% verification rate`,
            trend: stats.creators.verificationRate > 50 ? 'up' : 'down',
            icon: Users,
            color: 'purple',
            description: `${formatNumber(stats.creators.pendingVerification)} pending`,
        },
        {
            label: 'Open Requests',
            value: formatNumber(stats.requests.open),
            change: `${stats.requests.fulfillmentRate}% fulfilled`,
            trend: stats.requests.fulfillmentRate > 50 ? 'up' : 'down',
            icon: Briefcase,
            color: 'amber',
            description: `${formatNumber(stats.requests.total)} total requests`,
        },
        {
            label: 'Active Bids',
            value: formatNumber(stats.bids.active),
            change: `${stats.bids.conversionRate}% conversion`,
            trend: stats.bids.conversionRate > 30 ? 'up' : 'down',
            icon: FileCheck2,
            color: 'cyan',
            description: `${formatNumber(stats.bids.total)} total bids`,
        },
        {
            label: 'Open Disputes',
            value: formatNumber(stats.disputes.open),
            change: `${stats.disputes.resolutionRate}% of orders`,
            trend: stats.disputes.resolutionRate < 5 ? 'up' : 'down',
            icon: AlertTriangle,
            color: 'red',
            description: 'Requires attention',
        },
    ]

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            {cards.map((card, i) => (
                <KpiCard key={i} {...card} />
            ))}
        </div>
    )
}

function KpiCard({
    label,
    value,
    change,
    trend,
    icon: Icon,
    color,
    description,
}: {
    label: string
    value: string | number
    change: string
    trend: 'up' | 'down'
    icon: React.ElementType
    color: 'emerald' | 'blue' | 'purple' | 'amber' | 'cyan' | 'red'
    description: string
}) {
    const colors = {
        emerald: 'bg-emerald-50 text-emerald-600',
        blue: 'bg-blue-50 text-blue-600',
        purple: 'bg-purple-50 text-purple-600',
        amber: 'bg-amber-50 text-amber-600',
        cyan: 'bg-cyan-50 text-cyan-600',
        red: 'bg-red-50 text-red-600',
    }

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:shadow-sm">
            <div className="flex items-start justify-between">
                <div className={cn('flex h-10 w-10 items-center justify-center rounded-xl', colors[color])}>
                    <Icon className="h-5 w-5" />
                </div>
                <span className={cn(
                    'inline-flex items-center gap-1 text-xs font-semibold',
                    trend === 'up' ? 'text-emerald-600' : 'text-red-600'
                )}>
                    {trend === 'up' ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    {change}
                </span>
            </div>
            <div className="mt-4">
                <p className="text-xs font-medium text-slate-500">{label}</p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
                <p className="mt-1 text-xs text-slate-400">{description}</p>
            </div>
        </div>
    )
}

// ──────────────────────────────────────────────────────────────
// CHARTS
// ──────────────────────────────────────────────────────────────

function RevenueChart({ data }: { data: DashboardStats['monthlyRevenue'] }) {
    const chartData = {
        labels: data.map(d => new Date(d.month).toLocaleDateString('en-NG', { month: 'short', year: 'numeric' })),
        datasets: [
            {
                label: 'Total Revenue',
                data: data.map(d => d.total),
                backgroundColor: 'rgba(16, 185, 129, 0.5)',
                borderColor: 'rgb(16, 185, 129)',
                borderWidth: 2,
            },
            {
                label: 'Platform Fees',
                data: data.map(d => d.fees),
                backgroundColor: 'rgba(59, 130, 246, 0.5)',
                borderColor: 'rgb(59, 130, 246)',
                borderWidth: 2,
            },
        ],
    }

    const options = {
        responsive: true,
        plugins: {
            legend: {
                position: 'top' as const,
            },
            title: {
                display: true,
                text: 'Monthly Revenue & Platform Fees',
            },
        },
        scales: {
            y: {
                beginAtZero: true,
                ticks: {
                    callback: (value: any) => `₦${formatNumber(value)}`,
                },
            },
        },
    }

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="text-sm font-bold text-slate-900">Revenue Trend</h3>
            <div className="mt-4 h-64">
                <Bar data={chartData} options={options} />
            </div>
        </div>
    )
}

function ActivityChart({ stats }: { stats: DashboardStats['stats'] }) {
    const data = {
        labels: ['Creators', 'Projects', 'Requests', 'Orders', 'Bids'],
        datasets: [
            {
                label: 'Total',
                data: [
                    stats.creators.total,
                    stats.projects.total,
                    stats.requests.total,
                    stats.orders.total,
                    stats.bids.total,
                ],
                backgroundColor: [
                    'rgba(139, 92, 246, 0.5)',
                    'rgba(59, 130, 246, 0.5)',
                    'rgba(245, 158, 11, 0.5)',
                    'rgba(16, 185, 129, 0.5)',
                    'rgba(6, 182, 212, 0.5)',
                ],
                borderColor: [
                    'rgb(139, 92, 246)',
                    'rgb(59, 130, 246)',
                    'rgb(245, 158, 11)',
                    'rgb(16, 185, 129)',
                    'rgb(6, 182, 212)',
                ],
                borderWidth: 2,
            },
        ],
    }

    const options = {
        responsive: true,
        plugins: {
            legend: {
                display: false,
            },
            title: {
                display: true,
                text: 'Platform Activity Overview',
            },
        },
        scales: {
            y: {
                beginAtZero: true,
            },
        },
    }

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="text-sm font-bold text-slate-900">Activity Overview</h3>
            <div className="mt-4 h-64">
                <Bar data={data} options={options} />
            </div>
        </div>
    )
}

// ──────────────────────────────────────────────────────────────
// STATS CARDS
// ──────────────────────────────────────────────────────────────

function CreatorStats({ stats }: { stats: DashboardStats['stats']['creators'] }) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-purple-600" />
                <h3 className="font-bold text-slate-900">Creator Stats</h3>
            </div>
            <div className="mt-4 space-y-3">
                <StatRow label="Total Creators" value={formatNumber(stats.total)} />
                <StatRow label="Verified" value={formatNumber(stats.verified)} />
                <StatRow label="Pending Verification" value={formatNumber(stats.pendingVerification)} />
                <StatRow label="Verification Rate" value={`${stats.verificationRate}%`} />
            </div>
        </div>
    )
}

function ProjectStats({ stats }: { stats: DashboardStats['stats']['projects'] }) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-600" />
                <h3 className="font-bold text-slate-900">Project Stats</h3>
            </div>
            <div className="mt-4 space-y-3">
                <StatRow label="Total Projects" value={formatNumber(stats.total)} />
                <StatRow label="Published" value={formatNumber(stats.published)} />
                <StatRow label="Draft Rate" value={`${stats.draftRate}%`} />
            </div>
        </div>
    )
}

function OrderStats({ stats }: { stats: DashboardStats['stats']['orders'] }) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-emerald-600" />
                <h3 className="font-bold text-slate-900">Order Stats</h3>
            </div>
            <div className="mt-4 space-y-3">
                <StatRow label="Total Orders" value={formatNumber(stats.total)} />
                <StatRow label="Completed" value={formatNumber(stats.completed)} />
                <StatRow label="Completion Rate" value={`${stats.completionRate}%`} />
            </div>
        </div>
    )
}

function StatRow({ label, value }: { label: string; value: string | number }) {
    return (
        <div className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0">
            <span className="text-sm text-slate-500">{label}</span>
            <span className="text-sm font-semibold text-slate-900">{value}</span>
        </div>
    )
}

// ──────────────────────────────────────────────────────────────
// TOP CREATORS
// ──────────────────────────────────────────────────────────────

function TopCreators({ creators }: { creators: DashboardStats['topCreators'] }) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-amber-600" />
                    <h3 className="font-bold text-slate-900">Top Creators</h3>
                </div>
                <span className="text-xs text-slate-400">By earnings</span>
            </div>
            <div className="mt-4 space-y-3">
                {creators.slice(0, 5).map((creator, i) => (
                    <div key={creator.id} className="flex items-center gap-3 rounded-lg p-2 hover:bg-slate-50">
                        <span className="text-sm font-bold text-slate-400">#{i + 1}</span>
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
                            {creator.avatar ? (
                                <img src={creator.avatar} alt={creator.name} className="h-8 w-8 rounded-full" />
                            ) : (
                                creator.name.charAt(0).toUpperCase()
                            )}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">{creator.name}</p>
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                                <span>{creator.completedOrders} orders</span>
                                {creator.isVerified && (
                                    <span className="flex items-center gap-1 text-emerald-600">
                                        <CheckCircle2 className="h-3 w-3" /> Verified
                                    </span>
                                )}
                            </div>
                        </div>
                        <div className="text-right">
                            <p className="text-sm font-bold text-emerald-600">₦{formatNumber(creator.earnings)}</p>
                            <div className="flex items-center gap-1 text-xs text-slate-400">
                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                {creator.rating.toFixed(1)}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

// ──────────────────────────────────────────────────────────────
// POPULAR PROJECTS
// ──────────────────────────────────────────────────────────────

function PopularProjects({ projects }: { projects: DashboardStats['popularProjects'] }) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-amber-600" />
                <h3 className="font-bold text-slate-900">Popular Projects</h3>
            </div>
            <div className="mt-4 space-y-3">
                {projects.map((project) => (
                    <div key={project.id} className="flex items-center gap-3 rounded-lg p-2 hover:bg-slate-50">
                        <BookOpen className="h-8 w-8 text-blue-600" />
                        <div className="flex-1 min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">{project.title}</p>
                            <p className="text-xs text-slate-400">by {project.creator}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-sm font-bold text-slate-900">₦{formatNumber(project.price)}</p>
                            <div className="flex items-center gap-1 text-xs text-slate-400">
                                <ShoppingCart className="h-3 w-3" />
                                {project.sales} sales
                                {project.rating && (
                                    <>
                                        <Star className="h-3 w-3 fill-amber-400 text-amber-400 ml-1" />
                                        {project.rating.toFixed(1)}
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

// ──────────────────────────────────────────────────────────────
// RECENT ACTIVITY
// ──────────────────────────────────────────────────────────────

function RecentActivity({ activity }: { activity: DashboardStats['recentActivity'] }) {
    const allActivity = [
        ...activity.recentOrders.map(o => ({
            id: o.id,
            type: 'order' as const,
            title: o.project?.title || o.request?.title || 'Order',
            status: o.status,
            date: o.createdAt,
            icon: ShoppingCart,
            color: 'blue',
        })),
        ...activity.recentVerifications.map(v => ({
            id: v.id,
            type: 'verification' as const,
            title: `Verification ${v.status}`,
            status: v.status,
            date: v.createdAt,
            icon: ShieldCheck,
            color: 'purple',
        })),
        ...activity.recentDisputes.map(d => ({
            id: d.id,
            type: 'dispute' as const,
            title: d.reason,
            status: d.status,
            date: d.createdAt,
            icon: AlertTriangle,
            color: 'red',
        })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 10)

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-slate-600" />
                <h3 className="font-bold text-slate-900">Recent Activity</h3>
            </div>
            <div className="mt-4 space-y-3">
                {allActivity.map((item) => (
                    <div key={item.id} className="flex items-center gap-3 rounded-lg p-2 hover:bg-slate-50">
                        <div className={cn(
                            'flex h-8 w-8 items-center justify-center rounded-lg',
                            item.color === 'blue' && 'bg-blue-50 text-blue-600',
                            item.color === 'purple' && 'bg-purple-50 text-purple-600',
                            item.color === 'red' && 'bg-red-50 text-red-600',
                        )}>
                            <item.icon className="h-4 w-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="truncate text-sm text-slate-900">{item.title}</p>
                            <p className="text-xs text-slate-400">
                                {new Date(item.date).toLocaleDateString('en-NG', {
                                    day: 'numeric',
                                    month: 'short',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                })}
                            </p>
                        </div>
                        <StatusBadge status={item.status} />
                    </div>
                ))}
            </div>
        </div>
    )
}

// ──────────────────────────────────────────────────────────────
// QUICK ACTIONS
// ──────────────────────────────────────────────────────────────

function QuickActions({ 
    pendingVerifications, 
    openDisputes, 
    settings 
}: { 
    pendingVerifications: number
    openDisputes: number
    settings: HubSettingsData | null
}) {
    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="font-bold text-slate-900">Quick Actions</h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <QuickAction
                    href="/projecthub/admin/verifications"
                    icon={FileCheck2}
                    title="Review Verifications"
                    count={pendingVerifications}
                    color="blue"
                />
                <QuickAction
                    href="/projecthub/admin/disputes"
                    icon={AlertTriangle}
                    title="Resolve Disputes"
                    count={openDisputes}
                    color="amber"
                />
                <QuickAction
                    href="/projecthub/admin/settings"
                    icon={Settings}
                    title="Platform Settings"
                    count={settings ? 0 : 1}
                    color="slate"
                />
                <QuickAction
                    href="/projecthub/admin/analytics"
                    icon={BarChart3}
                    title="Full Analytics"
                    count={0}
                    color="purple"
                />
            </div>
        </div>
    )
}

function QuickAction({
    href,
    icon: Icon,
    title,
    count,
    color,
}: {
    href: string
    icon: React.ElementType
    title: string
    count: number
    color: 'blue' | 'amber' | 'slate' | 'purple'
}) {
    const colors = {
        blue: 'bg-blue-50 text-blue-600 hover:bg-blue-100',
        amber: 'bg-amber-50 text-amber-600 hover:bg-amber-100',
        slate: 'bg-slate-50 text-slate-600 hover:bg-slate-100',
        purple: 'bg-purple-50 text-purple-600 hover:bg-purple-100',
    }

    return (
        <Link
            href={href}
            className={cn(
                'flex items-center gap-3 rounded-xl p-4 transition group',
                colors[color]
            )}
        >
            <Icon className="h-5 w-5" />
            <div className="flex-1">
                <p className="text-sm font-semibold">{title}</p>
                {count > 0 && (
                    <span className="text-xs opacity-70">{count} items need attention</span>
                )}
            </div>
            <ArrowRight className="h-4 w-4 opacity-50 transition group-hover:translate-x-0.5" />
        </Link>
    )
}

// ──────────────────────────────────────────────────────────────
// STATUS BADGE
// ──────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
    const normalized = status.toUpperCase()
    const styles: Record<string, string> = {
        PENDING: 'bg-amber-50 text-amber-700',
        OPEN: 'bg-amber-50 text-amber-700',
        UNDER_REVIEW: 'bg-blue-50 text-blue-700',
        APPROVED: 'bg-emerald-50 text-emerald-700',
        REJECTED: 'bg-red-50 text-red-700',
        RESOLVED: 'bg-emerald-50 text-emerald-700',
        CLOSED: 'bg-slate-100 text-slate-600',
        IN_PROGRESS: 'bg-blue-50 text-blue-700',
        COMPLETED: 'bg-emerald-50 text-emerald-700',
        SUBMITTED: 'bg-purple-50 text-purple-700',
        REVISION: 'bg-amber-50 text-amber-700',
    }

    return (
        <span className={cn(
            'rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide',
            styles[normalized] || 'bg-slate-100 text-slate-600'
        )}>
            {normalized.replaceAll('_', ' ')}
        </span>
    )
}

// ──────────────────────────────────────────────────────────────
// HELPERS
// ──────────────────────────────────────────────────────────────

function formatNumber(num: number): string {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
    return num.toString()
}

// ──────────────────────────────────────────────────────────────
// SKELETONS
// ──────────────────────────────────────────────────────────────

function DashboardSkeleton() {
    return (
        <div className="space-y-6 animate-pulse">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
                {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-40 rounded-2xl border border-slate-200 bg-white" />
                ))}
            </div>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="h-80 rounded-2xl border border-slate-200 bg-white" />
                <div className="h-80 rounded-2xl border border-slate-200 bg-white" />
            </div>
        </div>
    )
}

function AdminLoading() {
    return (
        <div className="space-y-6 animate-pulse">
            <div className="h-12 w-64 rounded bg-slate-200" />
            <DashboardSkeleton />
        </div>
    )
}

function AccessDenied() {
    return (
        <div className="flex min-h-[60vh] items-center justify-center">
            <div className="text-center">
                <ShieldCheck className="mx-auto h-14 w-14 text-red-600" />
                <h1 className="mt-5 text-xl font-bold text-slate-900">Admin Access Required</h1>
                <p className="mt-2 text-sm text-slate-500">You don't have permission to view this page.</p>
                <Link href="/projecthub" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">
                    Return to ProjectHub <ArrowRight className="h-4 w-4" />
                </Link>
            </div>
        </div>
    )
}

function EmptyState() {
    return (
        <div className="flex min-h-[60vh] items-center justify-center">
            <div className="text-center">
                <BarChart3 className="mx-auto h-14 w-14 text-slate-400" />
                <h3 className="mt-4 text-lg font-semibold text-slate-900">No Data Available</h3>
                <p className="mt-2 text-sm text-slate-500">Start using ProjectHub to see analytics here.</p>
            </div>
        </div>
    )
}