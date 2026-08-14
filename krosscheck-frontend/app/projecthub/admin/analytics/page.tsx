// app/projecthub/admin/analytics/page.tsx
'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
    ArrowLeft,
    Calendar,
    TrendingUp,
    TrendingDown,
    DollarSign,
    Users,
    ShoppingCart,
    FileText,
    Briefcase,
    AlertTriangle,
    Download,
    Filter,
    RefreshCw,
    BarChart3,
    PieChart,
    LineChart,
    Activity,
    Zap,
    Award,
    Clock,
    Eye,
    MousePointer,
    ChevronDown,
    ChevronUp,
    ExternalLink,
    CheckCircle2,
    ShieldCheck,
    Star,
} from 'lucide-react'

import { projecthubService } from '@/lib/services/projecthub.service'
import { useProjectHubAccess } from '@/hooks/useProjectHubAccess'
import { cn } from '@/lib/utils/projecthub'

// Chart.js imports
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
    Filler,
} from 'chart.js'
import { Bar, Line, Doughnut, Scatter } from 'react-chartjs-2'

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    PointElement,
    LineElement,
    Filler
)

// ──────────────────────────────────────────────────────────────
// TYPES
// ──────────────────────────────────────────────────────────────

interface AnalyticsData {
    summary: {
        totalRevenue: number
        platformFees: number
        totalOrders: number
        completedOrders: number
        totalCreators: number
        verifiedCreators: number
        totalProjects: number
        publishedProjects: number
        totalRequests: number
        openRequests: number
        totalBids: number
        activeBids: number
        totalDisputes: number
        openDisputes: number
        averageOrderValue: number
        conversionRate: number
        growthRate: number
    }
    revenue: {
        daily: Array<{ date: string; amount: number; fees: number }>
        weekly: Array<{ week: string; amount: number; fees: number }>
        monthly: Array<{ month: string; amount: number; fees: number }>
        yearly: Array<{ year: string; amount: number; fees: number }>
    }
    categories: {
        projectTypes: Array<{ name: string; count: number; revenue: number }>
        institutionLevels: Array<{ name: string; count: number }>
        techStack: Array<{ name: string; count: number }>
    }
    creators: {
        topEarners: Array<{
            id: string
            name: string
            avatar: string | null
            earnings: number
            orders: number
            rating: number
            isVerified: boolean
        }>
        verificationTrend: Array<{ month: string; verified: number; pending: number }>
        distribution: {
            verified: number
            unverified: number
            pending: number
        }
    }
    orders: {
        statusDistribution: Array<{ status: string; count: number }>
        timeline: Array<{ date: string; created: number; completed: number }>
        averageCompletionTime: number
        peakHours: Array<{ hour: number; orders: number }>
    }
    marketplace: {
        popularProjects: Array<{
            id: string
            title: string
            price: number
            sales: number
            rating: number | null
            views: number
        }>
        topCategories: Array<{ name: string; count: number; revenue: number }>
        priceDistribution: {
            min: number
            max: number
            average: number
            median: number
        }
    }
    disputes: {
        commonReasons: Array<{ reason: string; count: number }>
        resolutionTime: number
        outcomes: Array<{ outcome: string; count: number }>
    }
    growth: {
        monthOverMonth: Array<{
            month: string
            users: number
            orders: number
            revenue: number
        }>
        projectedGrowth: number
    }
}

// ──────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ──────────────────────────────────────────────────────────────

export default function AnalyticsPage() {
    const { isAdmin, loading: accessLoading } = useProjectHubAccess()
    const [data, setData] = useState<AnalyticsData | null>(null)
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [timeframe, setTimeframe] = useState<'7d' | '30d' | '90d' | '1y' | 'all'>('30d')
    const [selectedMetric, setSelectedMetric] = useState<string | null>(null)

    const loadAnalytics = async (refresh = false) => {
        try {
            setError(null)
            if (refresh) setRefreshing(true)
            else setLoading(true)

            // In production, call your API endpoint
            const response = await projecthubService.admin.getAnalytics({ timeframe })
            setData(response)

            // For now, using mock data
            // const mockData = generateMockAnalyticsData()
            // setData(mockData)
        } catch (err) {
            console.error('Failed to load analytics:', err)
            setError('Failed to load analytics data. Please try again.')
        } finally {
            setLoading(false)
            setRefreshing(false)
        }
    }

    useEffect(() => {
        if (!accessLoading && isAdmin) {
            loadAnalytics()
        }
    }, [accessLoading, isAdmin, timeframe])

    if (accessLoading) return <AnalyticsSkeleton />
    if (!isAdmin) return <AccessDenied />

    return (
        <div className="min-h-screen">
            {/* Header */}
            <div className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur-sm">
                <div className="mx-auto">
                    <div className="flex h-16 items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <Link
                                href="/projecthub/admin"
                                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                            >
                                <ArrowLeft className="h-5 w-5" />
                            </Link>
                            <div>
                                <h1 className="text-lg font-bold text-slate-900">Analytics</h1>
                                <p className="text-xs text-slate-500">Deep insights into platform performance</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            {/* Timeframe selector */}
                            <div className="flex rounded-lg border border-slate-200 bg-white p-1">
                                {(['7d', '30d', '90d', '1y', 'all'] as const).map((t) => (
                                    <button
                                        key={t}
                                        onClick={() => setTimeframe(t)}
                                        className={cn(
                                            'rounded-md px-3 py-1 text-xs font-medium transition',
                                            timeframe === t
                                                ? 'bg-slate-900 text-white'
                                                : 'text-slate-600 hover:bg-slate-100'
                                        )}
                                    >
                                        {t === 'all' ? 'All' : t}
                                    </button>
                                ))}
                            </div>
                            <button
                                onClick={() => loadAnalytics(true)}
                                disabled={refreshing}
                                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                            >
                                <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
                            </button>
                            <button className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50">
                                <Download className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="mx-auto space-y-6 py-6">
                {error ? (
                    <ErrorState error={error} onRetry={() => loadAnalytics(true)} />
                ) : loading ? (
                    <AnalyticsSkeleton />
                ) : data ? (
                    <>
                        {/* KPI Summary */}
                        <KpiSummary data={data.summary} />

                        {/* Revenue Charts */}
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                            <RevenueOverview data={data.revenue} />
                            <RevenueBreakdown data={data.revenue.monthly} />
                            <GrowthMetrics data={data.growth} />
                        </div>

                        {/* Creator & Order Analytics */}
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                            <CreatorAnalytics data={data.creators} />
                            <OrderAnalytics data={data.orders} />
                        </div>

                        {/* Marketplace Insights */}
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                            <CategoryAnalytics data={data.categories} />
                            <MarketplaceOverview data={data.marketplace} />
                            <DisputeAnalytics data={data.disputes} />
                        </div>

                        {/* Top Performers */}
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                            <TopEarners data={data.creators.topEarners} />
                            <PopularProjects data={data.marketplace.popularProjects} />
                        </div>

                        {/* Growth Projection */}
                        <GrowthProjection data={data.growth} />

                        {/* Export Section */}
                        <ExportSection />
                    </>
                ) : (
                    <EmptyState />
                )}
            </div>
        </div>
    )
}

// ──────────────────────────────────────────────────────────────
// KPI SUMMARY
// ──────────────────────────────────────────────────────────────

function KpiSummary({ data }: { data: AnalyticsData['summary'] }) {
    const metrics: {
        label: string
        value: string | number
        change: string
        icon: React.ElementType
        color: 'emerald' | 'blue' | 'purple' | 'amber' | 'cyan' | 'indigo'
    }[] = [
        {
            label: 'Total Revenue',
            value: `₦${formatNumber(data.totalRevenue)}`,
            change: `${data.growthRate > 0 ? '+' : ''}${data.growthRate.toFixed(1)}%`,
            icon: DollarSign,
            color: 'emerald',
        },
        {
            label: 'Platform Fees',
            value: `₦${formatNumber(data.platformFees)}`,
            change: `${((data.platformFees / data.totalRevenue) * 100).toFixed(1)}% of revenue`,
            icon: TrendingUp,
            color: 'blue',
        },
        {
            label: 'Orders',
            value: formatNumber(data.totalOrders),
            change: `${data.conversionRate.toFixed(1)}% conversion`,
            icon: ShoppingCart,
            color: 'purple',
        },
        {
            label: 'Avg Order Value',
            value: `₦${formatNumber(data.averageOrderValue)}`,
            change: `${data.completedOrders > 0 ? '+' : ''}${((data.averageOrderValue / 1000) * 100).toFixed(1)}%`,
            icon: Activity,
            color: 'amber',
        },
        {
            label: 'Active Creators',
            value: formatNumber(data.verifiedCreators),
            change: `${((data.verifiedCreators / data.totalCreators) * 100).toFixed(1)}% verified`,
            icon: Users,
            color: 'cyan',
        },
        {
            label: 'Active Projects',
            value: formatNumber(data.publishedProjects),
            change: `${((data.publishedProjects / data.totalProjects) * 100).toFixed(1)}% published`,
            icon: FileText,
            color: 'indigo',
        },
    ]

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {metrics.map((metric, i) => (
                <KpiMetricCard key={i} {...metric} />
            ))}
        </div>
    )
}

function KpiMetricCard({
    label,
    value,
    change,
    icon: Icon,
    color,
}: {
    label: string
    value: string | number
    change: string
    icon: React.ElementType
    color: 'emerald' | 'blue' | 'purple' | 'amber' | 'cyan' | 'indigo'
}) {
    const colors = {
        emerald: 'bg-emerald-50 text-emerald-600',
        blue: 'bg-blue-50 text-blue-600',
        purple: 'bg-purple-50 text-purple-600',
        amber: 'bg-amber-50 text-amber-600',
        cyan: 'bg-cyan-50 text-cyan-600',
        indigo: 'bg-indigo-50 text-indigo-600',
    }

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 transition hover:shadow-sm">
            <div className="flex items-center justify-between">
                <div className={cn('flex h-8 w-8 items-center justify-center rounded-lg', colors[color])}>
                    <Icon className="h-4 w-4" />
                </div>
                <span className="text-xs font-medium text-emerald-600">{change}</span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
            <p className="text-xs font-medium text-slate-500">{label}</p>
        </div>
    )
}

// ──────────────────────────────────────────────────────────────
// REVENUE CHARTS
// ──────────────────────────────────────────────────────────────

function RevenueOverview({ data }: { data: AnalyticsData['revenue'] }) {
    const chartData = {
        labels: data.monthly.map(d => d.month),
        datasets: [
            {
                label: 'Revenue',
                data: data.monthly.map(d => d.amount),
                borderColor: 'rgb(16, 185, 129)',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                fill: true,
                tension: 0.4,
            },
            {
                label: 'Platform Fees',
                data: data.monthly.map(d => d.fees),
                borderColor: 'rgb(59, 130, 246)',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                fill: true,
                tension: 0.4,
            },
        ],
    }

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'top' as const,
                labels: { font: { size: 12 } },
            },
            tooltip: {
                callbacks: {
                    label: (context: any) => {
                        let label = context.dataset.label || ''
                        if (label) label += ': '
                        if (context.parsed.y !== null) {
                            label += `₦${formatNumber(context.parsed.y)}`
                        }
                        return label
                    },
                },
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
        <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
                <div>
                    <h3 className="font-bold text-slate-900">Revenue Trend</h3>
                    <p className="text-xs text-slate-500">Monthly revenue and platform fees</p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                    <span className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        Revenue
                    </span>
                    <span className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-blue-500" />
                        Fees
                    </span>
                </div>
            </div>
            <div className="h-72">
                <Line data={chartData} options={options} />
            </div>
        </div>
    )
}

function RevenueBreakdown({ data }: { data: AnalyticsData['revenue']['monthly'] }) {
    const latest = data[data.length - 1]
    const previous = data[data.length - 2]
    const growth = previous ? ((latest.amount - previous.amount) / previous.amount) * 100 : 0

    const chartData = {
        labels: data.map(d => d.month),
        datasets: [
            {
                label: 'Revenue',
                data: data.map(d => d.amount),
                backgroundColor: 'rgba(16, 185, 129, 0.8)',
                borderColor: 'rgb(16, 185, 129)',
                borderWidth: 1,
            },
        ],
    }

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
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
        <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-4">
                <h3 className="font-bold text-slate-900">Revenue Breakdown</h3>
                <div className="mt-2 flex items-center gap-4">
                    <div>
                        <p className="text-xs text-slate-500">Latest Month</p>
                        <p className="text-lg font-bold text-slate-900">₦{formatNumber(latest?.amount || 0)}</p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-500">Growth</p>
                        <p className={cn('text-sm font-bold', growth >= 0 ? 'text-emerald-600' : 'text-red-600')}>
                            {growth >= 0 ? '+' : ''}{growth.toFixed(1)}%
                        </p>
                    </div>
                </div>
            </div>
            <div className="h-48">
                <Bar data={chartData} options={options} />
            </div>
        </div>
    )
}

// ──────────────────────────────────────────────────────────────
// GROWTH METRICS
// ──────────────────────────────────────────────────────────────

function GrowthMetrics({ data }: { data: AnalyticsData['growth'] }) {
    const latest = data.monthOverMonth[data.monthOverMonth.length - 1]
    const previous = data.monthOverMonth[data.monthOverMonth.length - 2]

    const metrics = [
        {
            label: 'User Growth',
            value: `${latest?.users || 0}`,
            change: previous ? ((latest.users - previous.users) / previous.users * 100).toFixed(1) : '0',
            icon: Users,
        },
        {
            label: 'Order Growth',
            value: `${latest?.orders || 0}`,
            change: previous ? ((latest.orders - previous.orders) / previous.orders * 100).toFixed(1) : '0',
            icon: ShoppingCart,
        },
        {
            label: 'Revenue Growth',
            value: `₦${formatNumber(latest?.revenue || 0)}`,
            change: previous ? ((latest.revenue - previous.revenue) / previous.revenue * 100).toFixed(1) : '0',
            icon: DollarSign,
        },
        {
            label: 'Projected Growth',
            value: `${data.projectedGrowth.toFixed(1)}%`,
            change: 'Next month forecast',
            icon: TrendingUp,
        },
    ]

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-bold text-slate-900">Growth Metrics</h3>
            <div className="mt-4 space-y-4">
                {metrics.map((metric, i) => (
                    <div key={i} className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0">
                        <div className="flex items-center gap-3">
                            <div className="rounded-lg bg-slate-100 p-2 text-slate-600">
                                <metric.icon className="h-4 w-4" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-slate-900">{metric.value}</p>
                                <p className="text-xs text-slate-500">{metric.label}</p>
                            </div>
                        </div>
                        <span className={cn(
                            'text-sm font-semibold',
                            parseFloat(metric.change) >= 0 ? 'text-emerald-600' : 'text-red-600'
                        )}>
                            {parseFloat(metric.change) >= 0 ? '+' : ''}{metric.change}%
                        </span>
                    </div>
                ))}
            </div>
        </div>
    )
}

// ──────────────────────────────────────────────────────────────
// CREATOR ANALYTICS
// ──────────────────────────────────────────────────────────────

function CreatorAnalytics({ data }: { data: AnalyticsData['creators'] }) {
    const pieData = {
        labels: ['Verified', 'Unverified', 'Pending'],
        datasets: [
            {
                data: [
                    data.distribution.verified,
                    data.distribution.unverified,
                    data.distribution.pending,
                ],
                backgroundColor: [
                    'rgba(16, 185, 129, 0.8)',
                    'rgba(148, 163, 184, 0.8)',
                    'rgba(245, 158, 11, 0.8)',
                ],
                borderColor: [
                    'rgb(16, 185, 129)',
                    'rgb(148, 163, 184)',
                    'rgb(245, 158, 11)',
                ],
                borderWidth: 2,
            },
        ],
    }

    const lineData = {
        labels: data.verificationTrend.map(d => d.month),
        datasets: [
            {
                label: 'Verified',
                data: data.verificationTrend.map(d => d.verified),
                borderColor: 'rgb(16, 185, 129)',
                backgroundColor: 'rgba(16, 185, 129, 0.2)',
                fill: true,
                tension: 0.4,
            },
            {
                label: 'Pending',
                data: data.verificationTrend.map(d => d.pending),
                borderColor: 'rgb(245, 158, 11)',
                backgroundColor: 'rgba(245, 158, 11, 0.2)',
                fill: true,
                tension: 0.4,
            },
        ],
    }

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-bold text-slate-900">Creator Analytics</h3>
            <div className="mt-4 grid grid-cols-2 gap-4">
                <div>
                    <h4 className="text-xs font-medium text-slate-500">Verification Status</h4>
                    <div className="mt-2 h-40">
                        <Doughnut data={pieData} options={{ responsive: true, maintainAspectRatio: false }} />
                    </div>
                </div>
                <div>
                    <h4 className="text-xs font-medium text-slate-500">Verification Trend</h4>
                    <div className="mt-2 h-40">
                        <Line data={lineData} options={{ 
                            responsive: true, 
                            maintainAspectRatio: false,
                            plugins: { legend: { position: 'bottom' } }
                        }} />
                    </div>
                </div>
            </div>
        </div>
    )
}

// ──────────────────────────────────────────────────────────────
// ORDER ANALYTICS
// ──────────────────────────────────────────────────────────────

function OrderAnalytics({ data }: { data: AnalyticsData['orders'] }) {
    const statusData = {
        labels: data.statusDistribution.map(d => d.status),
        datasets: [
            {
                data: data.statusDistribution.map(d => d.count),
                backgroundColor: [
                    'rgba(59, 130, 246, 0.8)',
                    'rgba(16, 185, 129, 0.8)',
                    'rgba(245, 158, 11, 0.8)',
                    'rgba(139, 92, 246, 0.8)',
                    'rgba(239, 68, 68, 0.8)',
                ],
                borderColor: [
                    'rgb(59, 130, 246)',
                    'rgb(16, 185, 129)',
                    'rgb(245, 158, 11)',
                    'rgb(139, 92, 246)',
                    'rgb(239, 68, 68)',
                ],
                borderWidth: 2,
            },
        ],
    }

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-bold text-slate-900">Order Analytics</h3>
            <div className="mt-4 grid grid-cols-2 gap-4">
                <div>
                    <h4 className="text-xs font-medium text-slate-500">Status Distribution</h4>
                    <div className="mt-2 h-40">
                        <Doughnut data={statusData} options={{ responsive: true, maintainAspectRatio: false }} />
                    </div>
                </div>
                <div className="space-y-3">
                    <div className="rounded-lg bg-slate-50 p-3">
                        <p className="text-xs text-slate-500">Avg. Completion Time</p>
                        <p className="text-lg font-bold text-slate-900">{data.averageCompletionTime} days</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                        <p className="text-xs text-slate-500">Peak Order Hour</p>
                        <p className="text-lg font-bold text-slate-900">
                            {data.peakHours.reduce((max, h) => h.orders > max.orders ? h : max).hour}:00
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}

// ──────────────────────────────────────────────────────────────
// CATEGORY ANALYTICS
// ──────────────────────────────────────────────────────────────

function CategoryAnalytics({ data }: { data: AnalyticsData['categories'] }) {
    const topCategories = data.projectTypes.slice(0, 5)

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-bold text-slate-900">Top Categories</h3>
            <div className="mt-4 space-y-3">
                {topCategories.map((cat, i) => (
                    <div key={i} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                            <span className="font-medium text-slate-700">{cat.name}</span>
                            <span className="text-slate-500">{cat.count} projects</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600"
                                style={{ width: `${(cat.count / data.projectTypes[0].count) * 100}%` }}
                            />
                        </div>
                        <p className="text-xs text-slate-400">₦{formatNumber(cat.revenue)} revenue</p>
                    </div>
                ))}
            </div>
        </div>
    )
}

// ──────────────────────────────────────────────────────────────
// MARKETPLACE OVERVIEW
// ──────────────────────────────────────────────────────────────

function MarketplaceOverview({ data }: { data: AnalyticsData['marketplace'] }) {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-bold text-slate-900">Marketplace Overview</h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Price Range</p>
                    <p className="text-sm font-bold text-slate-900">
                        ₦{formatNumber(data.priceDistribution.min)} - ₦{formatNumber(data.priceDistribution.max)}
                    </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Average Price</p>
                    <p className="text-sm font-bold text-slate-900">₦{formatNumber(data.priceDistribution.average)}</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Median Price</p>
                    <p className="text-sm font-bold text-slate-900">₦{formatNumber(data.priceDistribution.median)}</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Total Views</p>
                    <p className="text-sm font-bold text-slate-900">
                        {formatNumber(data.popularProjects.reduce((sum, p) => sum + p.views, 0))}
                    </p>
                </div>
            </div>
        </div>
    )
}

// ──────────────────────────────────────────────────────────────
// DISPUTE ANALYTICS
// ──────────────────────────────────────────────────────────────

function DisputeAnalytics({ data }: { data: AnalyticsData['disputes'] }) {
    const topReasons = data.commonReasons.slice(0, 3)

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-bold text-slate-900">Dispute Analytics</h3>
            <div className="mt-4 space-y-3">
                <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Avg. Resolution Time</p>
                    <p className="text-lg font-bold text-slate-900">{data.resolutionTime} days</p>
                </div>
                <div className="space-y-2">
                    <p className="text-xs font-medium text-slate-500">Common Reasons</p>
                    {topReasons.map((reason, i) => (
                        <div key={i} className="flex items-center justify-between text-sm">
                            <span className="text-slate-700">{reason.reason}</span>
                            <span className="text-slate-500">{reason.count} cases</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

// ──────────────────────────────────────────────────────────────
// TOP EARNERS
// ──────────────────────────────────────────────────────────────

function TopEarners({ data }: { data: AnalyticsData['creators']['topEarners'] }) {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
                <h3 className="font-bold text-slate-900">Top Earners</h3>
                <Award className="h-5 w-5 text-amber-500" />
            </div>
            <div className="space-y-3">
                {data.slice(0, 5).map((creator, i) => (
                    <div key={creator.id} className="flex items-center gap-3 rounded-lg p-2 hover:bg-slate-50">
                        <span className="w-6 text-sm font-bold text-slate-400">#{i + 1}</span>
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
                            {creator.avatar ? (
                                <img src={creator.avatar} alt={creator.name} className="h-8 w-8 rounded-full" />
                            ) : (
                                creator.name.charAt(0).toUpperCase()
                            )}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">{creator.name}</p>
                            <p className="text-xs text-slate-400">{creator.orders} orders · ⭐ {creator.rating.toFixed(1)}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-sm font-bold text-emerald-600">₦{formatNumber(creator.earnings)}</p>
                            {creator.isVerified && (
                                <CheckCircle2 className="ml-auto h-3 w-3 text-emerald-500" />
                            )}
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

function PopularProjects({ data }: { data: AnalyticsData['marketplace']['popularProjects'] }) {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
                <h3 className="font-bold text-slate-900">Popular Projects</h3>
                <Zap className="h-5 w-5 text-amber-500" />
            </div>
            <div className="space-y-3">
                {data.slice(0, 5).map((project) => (
                    <div key={project.id} className="flex items-center gap-3 rounded-lg p-2 hover:bg-slate-50">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                            <FileText className="h-5 w-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">{project.title}</p>
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                                <span>{project.sales} sales</span>
                                <span>·</span>
                                <span>{project.views} views</span>
                                {project.rating && (
                                    <>
                                        <span>·</span>
                                        <span className="flex items-center gap-0.5">
                                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                            {project.rating.toFixed(1)}
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>
                        <p className="text-sm font-bold text-slate-900">₦{formatNumber(project.price)}</p>
                    </div>
                ))}
            </div>
        </div>
    )
}

// ──────────────────────────────────────────────────────────────
// GROWTH PROJECTION
// ──────────────────────────────────────────────────────────────

function GrowthProjection({ data }: { data: AnalyticsData['growth'] }) {
    const chartData = {
        labels: [...data.monthOverMonth.map(d => d.month), 'Projected'],
        datasets: [
            {
                label: 'Actual',
                data: [...data.monthOverMonth.map(d => d.revenue), null],
                borderColor: 'rgb(16, 185, 129)',
                backgroundColor: 'rgba(16, 185, 129, 0.2)',
                fill: true,
                tension: 0.4,
            },
            {
                label: 'Projected',
                data: [...Array(data.monthOverMonth.length - 1).fill(null), data.monthOverMonth[data.monthOverMonth.length - 1].revenue * (1 + data.projectedGrowth / 100)],
                borderColor: 'rgb(59, 130, 246)',
                borderDash: [5, 5],
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                fill: true,
                tension: 0.4,
            },
        ],
    }

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
                <div>
                    <h3 className="font-bold text-slate-900">Growth Projection</h3>
                    <p className="text-xs text-slate-500">Revenue forecast for next month</p>
                </div>
                <div className="rounded-lg bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-600">
                    +{data.projectedGrowth.toFixed(1)}% projected
                </div>
            </div>
            <div className="h-48">
                <Line data={chartData} options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'bottom' },
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                callback: (value: any) => `₦${formatNumber(value)}`,
                            },
                        },
                    },
                }} />
            </div>
        </div>
    )
}

// ──────────────────────────────────────────────────────────────
// EXPORT SECTION
// ──────────────────────────────────────────────────────────────

function ExportSection() {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-bold text-slate-900">Export Reports</h3>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <ExportButton 
                    title="Revenue Report" 
                    description="Detailed revenue breakdown"
                    icon={DollarSign}
                    color="emerald"
                />
                <ExportButton 
                    title="Creator Report" 
                    description="Creator performance data"
                    icon={Users}
                    color="blue"
                />
                <ExportButton 
                    title="Marketplace Report" 
                    description="Project and order analytics"
                    icon={BarChart3}
                    color="purple"
                />
            </div>
        </div>
    )
}

function ExportButton({
    title,
    description,
    icon: Icon,
    color,
}: {
    title: string
    description: string
    icon: React.ElementType
    color: 'emerald' | 'blue' | 'purple'
}) {
    const colors = {
        emerald: 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100',
        blue: 'bg-blue-50 text-blue-600 hover:bg-blue-100',
        purple: 'bg-purple-50 text-purple-600 hover:bg-purple-100',
    }

    return (
        <button className={cn(
            'flex items-center gap-3 rounded-lg p-4 transition group',
            colors[color]
        )}>
            <Icon className="h-5 w-5" />
            <div className="text-left">
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs opacity-70">{description}</p>
            </div>
            <Download className="ml-auto h-4 w-4 opacity-50 transition group-hover:opacity-100" />
        </button>
    )
}

// ──────────────────────────────────────────────────────────────
// MOCK DATA GENERATOR (for development)
// ──────────────────────────────────────────────────────────────

function generateMockAnalyticsData(): AnalyticsData {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const currentMonth = new Date().getMonth()
    
    const generateMonthlyData = (count: number) => {
        return Array.from({ length: count }, (_, i) => {
            const monthIndex = (currentMonth - count + i + 12) % 12
            return {
                month: months[monthIndex],
                amount: 500000 + Math.random() * 1500000,
                fees: 100000 + Math.random() * 300000,
            }
        })
    }

    return {
        summary: {
            totalRevenue: 12500000,
            platformFees: 2500000,
            totalOrders: 156,
            completedOrders: 98,
            totalCreators: 45,
            verifiedCreators: 28,
            totalProjects: 67,
            publishedProjects: 42,
            totalRequests: 34,
            openRequests: 12,
            totalBids: 89,
            activeBids: 23,
            totalDisputes: 8,
            openDisputes: 3,
            averageOrderValue: 82000,
            conversionRate: 62.8,
            growthRate: 15.3,
        },
        revenue: {
            daily: [],
            weekly: [],
            monthly: generateMonthlyData(12),
            yearly: [],
        },
        categories: {
            projectTypes: [
                { name: 'Academic', count: 28, revenue: 4200000 },
                { name: 'Practical', count: 22, revenue: 3500000 },
                { name: 'Hybrid', count: 17, revenue: 2800000 },
            ],
            institutionLevels: [
                { name: 'Undergraduate', count: 35 },
                { name: 'Graduate', count: 22 },
                { name: 'Professional', count: 10 },
            ],
            techStack: [
                { name: 'Python', count: 25 },
                { name: 'JavaScript', count: 20 },
                { name: 'React', count: 18 },
                { name: 'Node.js', count: 15 },
                { name: 'Django', count: 12 },
            ],
        },
        creators: {
            topEarners: [
                { id: '1', name: 'John Doe', avatar: null, earnings: 450000, orders: 12, rating: 4.8, isVerified: true },
                { id: '2', name: 'Jane Smith', avatar: null, earnings: 380000, orders: 9, rating: 4.9, isVerified: true },
                { id: '3', name: 'Bob Johnson', avatar: null, earnings: 320000, orders: 8, rating: 4.7, isVerified: true },
                { id: '4', name: 'Alice Brown', avatar: null, earnings: 280000, orders: 7, rating: 4.6, isVerified: false },
                { id: '5', name: 'Charlie Wilson', avatar: null, earnings: 250000, orders: 6, rating: 4.5, isVerified: true },
            ],
            verificationTrend: Array.from({ length: 6 }, (_, i) => ({
                month: months[(currentMonth - 5 + i + 12) % 12],
                verified: 15 + i * 3 + Math.floor(Math.random() * 5),
                pending: 10 - i + Math.floor(Math.random() * 3),
            })),
            distribution: {
                verified: 28,
                unverified: 12,
                pending: 5,
            },
        },
        orders: {
            statusDistribution: [
                { status: 'Completed', count: 98 },
                { status: 'In Progress', count: 32 },
                { status: 'Pending', count: 16 },
                { status: 'Disputed', count: 8 },
                { status: 'Cancelled', count: 2 },
            ],
            timeline: [],
            averageCompletionTime: 5.2,
            peakHours: [
                { hour: 9, orders: 12 },
                { hour: 10, orders: 18 },
                { hour: 11, orders: 15 },
                { hour: 14, orders: 20 },
                { hour: 15, orders: 16 },
                { hour: 16, orders: 14 },
            ],
        },
        marketplace: {
            popularProjects: [
                { id: '1', title: 'AI Research Assistant', price: 150000, sales: 45, rating: 4.9, views: 2340 },
                { id: '2', title: 'E-commerce Platform', price: 250000, sales: 32, rating: 4.8, views: 1890 },
                { id: '3', title: 'Data Analytics Dashboard', price: 120000, sales: 28, rating: 4.7, views: 1560 },
                { id: '4', title: 'Mobile App Template', price: 80000, sales: 25, rating: 4.6, views: 1420 },
                { id: '5', title: 'ML Model Framework', price: 200000, sales: 20, rating: 4.9, views: 1280 },
            ],
            topCategories: [
                { name: 'Web Development', count: 30, revenue: 4500000 },
                { name: 'Data Science', count: 20, revenue: 3200000 },
                { name: 'Mobile Apps', count: 12, revenue: 1800000 },
            ],
            priceDistribution: {
                min: 20000,
                max: 500000,
                average: 82000,
                median: 75000,
            },
        },
        disputes: {
            commonReasons: [
                { reason: 'Quality issues', count: 12 },
                { reason: 'Late delivery', count: 8 },
                { reason: 'Miscommunication', count: 5 },
                { reason: 'Scope creep', count: 3 },
                { reason: 'Other', count: 2 },
            ],
            resolutionTime: 3.5,
            outcomes: [
                { outcome: 'Refund Buyer', count: 8 },
                { outcome: 'Release Creator', count: 6 },
                { outcome: 'Partial', count: 4 },
                { outcome: 'No Action', count: 2 },
            ],
        },
        growth: {
            monthOverMonth: Array.from({ length: 6 }, (_, i) => ({
                month: months[(currentMonth - 5 + i + 12) % 12],
                users: 50 + i * 8 + Math.floor(Math.random() * 5),
                orders: 20 + i * 4 + Math.floor(Math.random() * 3),
                revenue: 800000 + i * 150000 + Math.random() * 100000,
            })),
            projectedGrowth: 12.5,
        },
    }
}

// ──────────────────────────────────────────────────────────────
// HELPERS
// ──────────────────────────────────────────────────────────────

function formatNumber(num: number): string {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
    return num.toFixed(0)
}

// ──────────────────────────────────────────────────────────────
// SKELETONS & ERROR STATES
// ──────────────────────────────────────────────────────────────

function AnalyticsSkeleton() {
    return (
        <div className="space-y-6 animate-pulse">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-28 rounded-xl bg-white border border-slate-200" />
                ))}
            </div>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="col-span-2 h-80 rounded-xl bg-white border border-slate-200" />
                <div className="h-80 rounded-xl bg-white border border-slate-200" />
            </div>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="h-72 rounded-xl bg-white border border-slate-200" />
                <div className="h-72 rounded-xl bg-white border border-slate-200" />
            </div>
        </div>
    )
}

function ErrorState({ error, onRetry }: { error: string; onRetry: () => void }) {
    return (
        <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50 p-12">
            <AlertTriangle className="h-12 w-12 text-red-500" />
            <h3 className="mt-4 text-lg font-semibold text-red-700">Failed to load analytics</h3>
            <p className="mt-2 text-sm text-red-600">{error}</p>
            <button
                onClick={onRetry}
                className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
                Try Again
            </button>
        </div>
    )
}

function EmptyState() {
    return (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-12">
            <BarChart3 className="h-12 w-12 text-slate-400" />
            <h3 className="mt-4 text-lg font-semibold text-slate-900">No analytics data</h3>
            <p className="mt-2 text-sm text-slate-500">Start using ProjectHub to see analytics here.</p>
        </div>
    )
}

function AccessDenied() {
    return (
        <div className="flex min-h-[60vh] items-center justify-center">
            <div className="text-center">
                <ShieldCheck className="mx-auto h-14 w-14 text-red-600" />
                <h1 className="mt-5 text-xl font-bold text-slate-900">Admin Access Required</h1>
                <p className="mt-2 text-sm text-slate-500">You don't have permission to view analytics.</p>
                <Link href="/projecthub" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">
                    Return to ProjectHub <ArrowLeft className="h-4 w-4" />
                </Link>
            </div>
        </div>
    )
}