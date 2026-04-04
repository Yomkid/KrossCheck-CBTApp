'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course } from '@/lib/services/courses.service'
import {
  analyticsService, CourseAnalytics, DateRange, AnalyticsFilter,
} from '@/lib/services/course-analytics.service'
import { enrollmentsService } from '@/lib/services/enrollments.service'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  ArrowLeft, RefreshCw, Users, TrendingUp, CheckCircle,
  Star, DollarSign, BarChart2, Award, Clock, ChevronRight,
  Download, AlertCircle,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'

// ── Helpers ────────────────────────────────────────────────────────────────

function formatCurrency(value: number) {
  return `₦${Number(value ?? 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function formatPercent(value: number) {
  return `${Number(value ?? 0).toFixed(1)}%`
}

// ── Stat Card ──────────────────────────────────────────────────────────────

function StatCard({
  icon, label, value, sub, trend, color = 'bg-blue-50 text-blue-600',
}: {
  icon: React.ReactNode
  label: string
  value: string | number
  sub?: string
  trend?: { value: number; label: string }
  color?: string
}) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${color}`}>
            {icon}
          </div>
          {trend && (
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
              trend.value >= 0
                ? 'bg-green-50 text-green-700'
                : 'bg-red-50 text-red-700'
            }`}>
              {trend.value >= 0 ? '+' : ''}{trend.value}% {trend.label}
            </span>
          )}
        </div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-xs text-gray-500 mt-1">{label}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </CardContent>
    </Card>
  )
}

// ── Progress Ring ──────────────────────────────────────────────────────────

function ProgressRing({ value, size = 80, stroke = 8, color = '#3b82f6' }: {
  value: number
  size?: number
  stroke?: number
  color?: string
}) {
  const r   = (size - stroke) / 2
  const c   = 2 * Math.PI * r
  const pct = Math.min(100, Math.max(0, value))
  const offset = c - (pct / 100) * c

  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke="#f3f4f6" strokeWidth={stroke}
      />
      <circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={c} strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.6s ease' }}
      />
    </svg>
  )
}

// ── Revenue Bar ────────────────────────────────────────────────────────────

function RevenueBar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = max > 0 ? (value / max) * 100 : 0
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-gray-600 truncate max-w-[120px]">{label}</span>
        <span className="font-medium text-gray-800 shrink-0 ml-2">{formatCurrency(value)}</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-blue-500 rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function CourseStatisticsPage() {
  const { courseId } = useParams<{ courseId: string }>()
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()

  const [course, setCourse]       = useState<Course | null>(null)
  const [analytics, setAnalytics] = useState<CourseAnalytics | null>(null)
  const [enrollStats, setEnrollStats] = useState<any>(null)
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState<string | null>(null)
  const [dateRange, setDateRange] = useState<DateRange>(DateRange.LAST_30_DAYS)
  const [exporting, setExporting] = useState(false)
  const [retryCount, setRetryCount] = useState(0)

  // ── Fetch ──────────────────────────────────────────────────────────────

  const fetchData = async () => {
    if (!activeOrg?.id || !courseId) return
    setLoading(true)
    setError(null)
    try {
      const filter: AnalyticsFilter = { dateRange }
      const [courseData, analyticsData, enrollData] = await Promise.all([
        coursesService.getOne(courseId, activeOrg.id),
        analyticsService.getCourseAnalytics(courseId, activeOrg.id, filter),
        enrollmentsService.getCourseStats(courseId, activeOrg.id),
      ])
      setCourse(courseData)
      setAnalytics(analyticsData)
      setEnrollStats(enrollData)
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load statistics')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [activeOrg?.id, courseId, dateRange, retryCount])

  // ── Export ─────────────────────────────────────────────────────────────

  const handleExport = async (format: 'csv' | 'excel' | 'pdf') => {
    if (!activeOrg?.id) return
    setExporting(true)
    try {
      await analyticsService.exportCourseAnalytics(courseId, activeOrg.id, { dateRange }, format)
      toast({ title: `Exported as ${format.toUpperCase()}` })
    } catch (err: any) {
      toast({
        title: 'Export failed',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setExporting(false)
    }
  }

  // ── Loading / Error ────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-9 w-20" />
          <Skeleton className="h-8 w-64" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
          <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-3" />
          <p className="text-red-700 font-medium mb-4">{error}</p>
          <Button
            onClick={() => setRetryCount(c => c + 1)}
            variant="outline"
            className="border-red-300 text-red-700"
          >
            <RefreshCw className="h-4 w-4 mr-2" /> Try Again
          </Button>
        </div>
      </div>
    )
  }

  const a = analytics
  const e = enrollStats

  return (
    <div className="p-3 sm:p-4 md:p-6 max-w-7xl mx-auto space-y-6">

      {/* Breadcrumb + Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-1 text-xs text-gray-400">
          <Link href="/dashboard/courses" className="hover:text-gray-600">Courses</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/dashboard/courses/${courseId}`} className="hover:text-gray-600 truncate max-w-[160px]">
            {course?.title ?? '…'}
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-gray-600">Statistics</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <Link href={`/dashboard/courses/${courseId}`}>
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-gray-900">Course Statistics</h1>
            <p className="text-sm text-gray-500">{course?.title}</p>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            <Select
              value={dateRange}
              onValueChange={v => setDateRange(v as DateRange)}
            >
              <SelectTrigger className="w-40 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={DateRange.TODAY}>Today</SelectItem>
                <SelectItem value={DateRange.YESTERDAY}>Yesterday</SelectItem>
                <SelectItem value={DateRange.LAST_7_DAYS}>Last 7 days</SelectItem>
                <SelectItem value={DateRange.LAST_30_DAYS}>Last 30 days</SelectItem>
                <SelectItem value={DateRange.THIS_MONTH}>This month</SelectItem>
                <SelectItem value={DateRange.LAST_MONTH}>Last month</SelectItem>
                <SelectItem value={DateRange.THIS_YEAR}>This year</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value=""
              onValueChange={v => handleExport(v as 'csv' | 'excel' | 'pdf')}
            >
              <SelectTrigger className="w-32 h-9" disabled={exporting}>
                <Download className="h-4 w-4 mr-1" />
                <SelectValue placeholder="Export" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="csv">CSV</SelectItem>
                <SelectItem value="excel">Excel</SelectItem>
                <SelectItem value="pdf">PDF</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setRetryCount(c => c + 1)}
              className="h-9"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </div>

      {/* ── Top Stats ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          icon={<Users className="h-5 w-5" />}
          label="Total Enrollments"
          value={a?.totalEnrollments ?? 0}
          sub={`${a?.activeEnrollments ?? 0} active`}
          color="bg-blue-50 text-blue-600"
        />
        <StatCard
          icon={<CheckCircle className="h-5 w-5" />}
          label="Completion Rate"
          value={formatPercent(a?.completionRate ?? 0)}
          sub={`${a?.completedEnrollments ?? 0} completed`}
          color="bg-green-50 text-green-600"
        />
        <StatCard
          icon={<TrendingUp className="h-5 w-5" />}
          label="Avg Progress"
          value={formatPercent(a?.averageProgress ?? 0)}
          color="bg-purple-50 text-purple-600"
        />
        <StatCard
          icon={<Star className="h-5 w-5" />}
          label="Average Rating"
          value={a?.averageRating ? a.averageRating.toFixed(1) : '—'}
          sub={`${course?.totalReviews ?? 0} reviews`}
          color="bg-yellow-50 text-yellow-600"
        />
      </div>

      {/* ── Revenue Stats ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <StatCard
          icon={<DollarSign className="h-5 w-5" />}
          label="Total Revenue"
          value={formatCurrency(a?.totalRevenue ?? 0)}
          color="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          icon={<DollarSign className="h-5 w-5" />}
          label="Refunds"
          value={formatCurrency(a?.refundAmount ?? 0)}
          color="bg-red-50 text-red-600"
        />
        <StatCard
          icon={<DollarSign className="h-5 w-5" />}
          label="Net Revenue"
          value={formatCurrency(a?.netRevenue ?? 0)}
          sub="After refunds"
          color="bg-teal-50 text-teal-600"
        />
      </div>

      {/* ── Detail Cards ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Enrollment Breakdown */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Enrollment Breakdown</CardTitle>
            <CardDescription className="text-xs">Status distribution of enrolled students</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              {
                label: 'Active',
                value: a?.activeEnrollments ?? 0,
                total: a?.totalEnrollments ?? 1,
                color: 'bg-green-500',
                textColor: 'text-green-700',
              },
              {
                label: 'Completed',
                value: a?.completedEnrollments ?? 0,
                total: a?.totalEnrollments ?? 1,
                color: 'bg-blue-500',
                textColor: 'text-blue-700',
              },
              {
                label: 'Other',
                value: Math.max(0, (a?.totalEnrollments ?? 0) - (a?.activeEnrollments ?? 0) - (a?.completedEnrollments ?? 0)),
                total: a?.totalEnrollments ?? 1,
                color: 'bg-gray-300',
                textColor: 'text-gray-600',
              },
            ].map(({ label, value, total, color, textColor }) => (
              <div key={label} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">{label}</span>
                  <span className={`font-semibold ${textColor}`}>
                    {value} ({total > 0 ? Math.round((value / total) * 100) : 0}%)
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${color} rounded-full transition-all duration-500`}
                    style={{ width: `${total > 0 ? (value / total) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Completion Funnel */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Progress Overview</CardTitle>
            <CardDescription className="text-xs">Average student journey through the course</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center py-4">
              <div className="relative flex items-center justify-center">
                <ProgressRing
                  value={a?.completionRate ?? 0}
                  size={120}
                  stroke={10}
                  color="#3b82f6"
                />
                <div className="absolute text-center">
                  <p className="text-2xl font-bold text-gray-900">
                    {Math.round(a?.completionRate ?? 0)}%
                  </p>
                  <p className="text-xs text-gray-500">completion</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-2">
              {[
                { label: 'Enrolled',  value: a?.totalEnrollments ?? 0 },
                { label: 'Active',    value: a?.activeEnrollments ?? 0 },
                { label: 'Completed', value: a?.completedEnrollments ?? 0 },
                { label: 'Avg Progress', value: `${Math.round(a?.averageProgress ?? 0)}%` },
              ].map(({ label, value }) => (
                <div key={label} className="p-3 bg-gray-50 rounded-lg text-center">
                  <p className="text-lg font-bold text-gray-900">{value}</p>
                  <p className="text-xs text-gray-500">{label}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Revenue Details */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Revenue Details</CardTitle>
            <CardDescription className="text-xs">Financial performance for this period</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { label: 'Gross Revenue', value: a?.totalRevenue ?? 0, max: a?.totalRevenue ?? 1 },
              { label: 'Refunds',       value: a?.refundAmount ?? 0, max: a?.totalRevenue ?? 1 },
              { label: 'Net Revenue',   value: a?.netRevenue ?? 0,   max: a?.totalRevenue ?? 1 },
            ].map(({ label, value, max }) => (
              <RevenueBar key={label} label={label} value={value} max={max} />
            ))}

            <div className="pt-3 border-t">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Revenue per student</span>
                <span className="font-semibold text-gray-800">
                  {a?.totalEnrollments
                    ? formatCurrency((a.netRevenue ?? 0) / a.totalEnrollments)
                    : '—'}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Course Info Summary */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Course Summary</CardTitle>
            <CardDescription className="text-xs">Key course details at a glance</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { label: 'Status',       value: course?.status ?? '—' },
                { label: 'Level',        value: course?.level ?? '—' },
                { label: 'Price',        value: course?.price ? `₦${Number(course.price).toLocaleString()}` : 'Free' },
                { label: 'Total Lessons', value: course?.totalLessons ?? 0 },
                { label: 'Enrollment Limit', value: course?.enrollmentLimit ?? 'Unlimited' },
                { label: 'Published',    value: course?.publishedAt ? new Date(course.publishedAt).toLocaleDateString() : 'Not published' },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between py-1.5 border-b border-gray-50 last:border-0">
                  <span className="text-sm text-gray-500">{label}</span>
                  <span className="text-sm font-medium text-gray-800">{String(value)}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t">
              <Link href={`/dashboard/courses/${courseId}/enrollments`}>
                <Button variant="outline" size="sm" className="w-full gap-2">
                  <Users className="h-4 w-4" /> View All Enrollments
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Enrollment stats from enrollment service */}
      {e && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Enrollment Analytics</CardTitle>
            <CardDescription className="text-xs">Data sourced from enrollment records</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Total',     value: e.totalEnrollments ?? 0 },
                { label: 'Active',    value: e.activeEnrollments ?? 0 },
                { label: 'Completed', value: e.completedEnrollments ?? 0 },
                { label: 'Avg Progress', value: `${Math.round(e.averageProgress ?? 0)}%` },
              ].map(({ label, value }) => (
                <div key={label} className="p-3 bg-gray-50 rounded-xl text-center">
                  <p className="text-xl font-bold text-gray-900">{value}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}