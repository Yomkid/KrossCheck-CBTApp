'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import {
  analyticsService, PlatformAnalytics, CourseAnalytics,
  DateRange, AnalyticsFilter,
} from '@/lib/services/course-analytics.service'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  RefreshCw, Users, BookOpen, TrendingUp, DollarSign,
  Star, CheckCircle, AlertCircle, BarChart2, Award,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'

// ── Helpers ────────────────────────────────────────────────────────────────

function formatCurrency(v: number) {
  return `₦${Number(v ?? 0).toLocaleString('en-NG', { minimumFractionDigits: 0 })}`
}

function formatPercent(v: number) {
  return `${Number(v ?? 0).toFixed(1)}%`
}

// ── Stat Card ──────────────────────────────────────────────────────────────

function StatCard({ icon, label, value, sub, color = 'bg-blue-50 text-blue-600' }: {
  icon: React.ReactNode
  label: string
  value: string | number
  sub?: string
  color?: string
}) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-5">
        <div className={`h-10 w-10 rounded-xl flex items-center justify-center mb-3 ${color}`}>
          {icon}
        </div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-xs text-gray-500 mt-1">{label}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </CardContent>
    </Card>
  )
}

// ── Top Courses Table ──────────────────────────────────────────────────────

function TopCoursesTable({ courses }: { courses: CourseAnalytics[] }) {
  if (!courses || courses.length === 0) {
    return <p className="text-sm text-gray-400 text-center py-6">No course data available</p>
  }

  const maxEnrollments = Math.max(...courses.map(c => c.totalEnrollments), 1)

  return (
    <div className="space-y-3">
      {courses.slice(0, 5).map((course, i) => (
        <div key={course.courseId} className="space-y-1.5">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-bold text-gray-400 w-5 shrink-0">#{i + 1}</span>
              <Link
                href={`/dashboard/courses/${course.courseId}`}
                className="font-medium text-gray-800 hover:text-blue-600 truncate max-w-[180px]"
              >
                {course.courseTitle}
              </Link>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs text-gray-500">{course.totalEnrollments} enrolled</span>
              {course.averageRating > 0 && (
                <div className="flex items-center gap-1 text-xs text-yellow-600">
                  <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                  {course.averageRating.toFixed(1)}
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all duration-500"
                style={{ width: `${(course.totalEnrollments / maxEnrollments) * 100}%` }}
              />
            </div>
            <span className="text-xs text-gray-500 shrink-0 w-16 text-right">
              {formatPercent(course.completionRate)} done
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function ElearningAnalyticsPage() {
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()

  const [platform, setPlatform]     = useState<PlatformAnalytics | null>(null)
  const [allCourses, setAllCourses] = useState<CourseAnalytics[]>([])
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState<string | null>(null)
  const [dateRange, setDateRange]   = useState<DateRange>(DateRange.LAST_30_DAYS)
  const [retryCount, setRetryCount] = useState(0)

  const fetchData = async () => {
    if (!activeOrg?.id) return
    setLoading(true)
    setError(null)
    const filter: AnalyticsFilter = { dateRange }
    try {
      const [platData, coursesData] = await Promise.all([
        analyticsService.getPlatformAnalytics(activeOrg.id, filter),
        analyticsService.getAllCoursesAnalytics(activeOrg.id, filter),
      ])
      setPlatform(platData)
      setAllCourses(Array.isArray(coursesData) ? coursesData : [])
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load analytics')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [activeOrg?.id, dateRange, retryCount])

  if (loading) {
    return (
      <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-9 w-40" />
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
          <Button onClick={() => setRetryCount(c => c + 1)} variant="outline" className="border-red-300 text-red-700">
            <RefreshCw className="h-4 w-4 mr-2" /> Try Again
          </Button>
        </div>
      </div>
    )
  }

  const p = platform

  // Revenue bar chart data from monthly revenue
  const monthLabels = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  const monthlyData = p?.monthlyRevenue ?? []
  const maxRevenue  = Math.max(...monthlyData, 1)

  // All-courses summary
  const totalRevenue = allCourses.reduce((s, c) => s + (c.totalRevenue ?? 0), 0)
  const avgCompletion = allCourses.length > 0
    ? allCourses.reduce((s, c) => s + (c.completionRate ?? 0), 0) / allCourses.length
    : 0

  return (
    <div className="p-3 sm:p-4 md:p-6 max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">E-Learning Analytics</h1>
          <p className="text-sm text-gray-500 mt-1">Platform-wide performance overview</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={dateRange} onValueChange={v => setDateRange(v as DateRange)}>
            <SelectTrigger className="w-40 h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={DateRange.TODAY}>Today</SelectItem>
              <SelectItem value={DateRange.LAST_7_DAYS}>Last 7 days</SelectItem>
              <SelectItem value={DateRange.LAST_30_DAYS}>Last 30 days</SelectItem>
              <SelectItem value={DateRange.THIS_MONTH}>This month</SelectItem>
              <SelectItem value={DateRange.LAST_MONTH}>Last month</SelectItem>
              <SelectItem value={DateRange.THIS_YEAR}>This year</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={() => setRetryCount(c => c + 1)}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard icon={<BookOpen className="h-5 w-5" />}   label="Total Courses"    value={p?.totalCourses ?? 0}                      color="bg-blue-50 text-blue-600" />
        <StatCard icon={<Users className="h-5 w-5" />}      label="Total Students"   value={p?.totalStudents ?? 0}                     color="bg-green-50 text-green-600" sub={`${p?.activeStudents ?? 0} active`} />
        <StatCard icon={<TrendingUp className="h-5 w-5" />} label="Avg Completion"   value={formatPercent(avgCompletion)}              color="bg-purple-50 text-purple-600" />
        <StatCard icon={<DollarSign className="h-5 w-5" />} label="Total Revenue"    value={formatCurrency(totalRevenue)}              color="bg-emerald-50 text-emerald-600" />
      </div>

      {/* Secondary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatCard icon={<Users className="h-5 w-5" />}    label="Instructors"       value={p?.totalInstructors ?? 0}  color="bg-orange-50 text-orange-600" />
        <StatCard icon={<TrendingUp className="h-5 w-5" />} label="Enrollment Growth" value={p?.enrollmentGrowth !== undefined ? `${p.enrollmentGrowth > 0 ? '+' : ''}${p.enrollmentGrowth}%` : '—'} color="bg-teal-50 text-teal-600" />
        <StatCard icon={<BarChart2 className="h-5 w-5" />} label="All Courses Tracked" value={allCourses.length}       color="bg-indigo-50 text-indigo-600" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Monthly Revenue */}
        {monthlyData.length > 0 && (
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Monthly Revenue</CardTitle>
              <CardDescription className="text-xs">Revenue trend across the year</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-1 h-32">
                {monthlyData.map((v, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div
                      className="w-full bg-blue-500 rounded-t-sm transition-all duration-500 hover:bg-blue-600"
                      style={{ height: `${Math.max(4, (v / maxRevenue) * 100)}%` }}
                      title={`${monthLabels[i]}: ${formatCurrency(v)}`}
                    />
                    <span className="text-[9px] text-gray-400 hidden sm:block">{monthLabels[i]}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between mt-2 text-xs text-gray-500">
                <span>₦0</span>
                <span>{formatCurrency(maxRevenue)}</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Top Courses */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Top Courses</CardTitle>
            <CardDescription className="text-xs">By enrollment count</CardDescription>
          </CardHeader>
          <CardContent>
            <TopCoursesTable courses={p?.topCourses ?? allCourses} />
          </CardContent>
        </Card>
      </div>

      {/* All courses breakdown */}
      {allCourses.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold">All Courses Overview</CardTitle>
                <CardDescription className="text-xs">{allCourses.length} courses tracked</CardDescription>
              </div>
              <Link href="/dashboard/courses">
                <Button variant="outline" size="sm" className="text-xs">View All</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-xs text-gray-500">
                    <th className="text-left py-2 pr-4 font-medium">Course</th>
                    <th className="text-right py-2 px-3 font-medium">Enrolled</th>
                    <th className="text-right py-2 px-3 font-medium">Completed</th>
                    <th className="text-right py-2 px-3 font-medium">Rate</th>
                    <th className="text-right py-2 px-3 font-medium">Revenue</th>
                    <th className="text-right py-2 pl-3 font-medium">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {allCourses.slice(0, 10).map(course => (
                    <tr key={course.courseId} className="hover:bg-gray-50/80">
                      <td className="py-2.5 pr-4">
                        <Link
                          href={`/dashboard/courses/${course.courseId}/statistics`}
                          className="font-medium text-gray-800 hover:text-blue-600 truncate max-w-[200px] block"
                        >
                          {course.courseTitle}
                        </Link>
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-600">{course.totalEnrollments}</td>
                      <td className="py-2.5 px-3 text-right text-gray-600">{course.completedEnrollments}</td>
                      <td className="py-2.5 px-3 text-right">
                        <span className={`font-medium ${
                          course.completionRate >= 70 ? 'text-green-700' :
                          course.completionRate >= 40 ? 'text-yellow-700' : 'text-red-700'
                        }`}>
                          {formatPercent(course.completionRate)}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-600">{formatCurrency(course.netRevenue)}</td>
                      <td className="py-2.5 pl-3 text-right">
                        {course.averageRating > 0 ? (
                          <div className="flex items-center justify-end gap-1">
                            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                            <span className="text-gray-700">{course.averageRating.toFixed(1)}</span>
                          </div>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}