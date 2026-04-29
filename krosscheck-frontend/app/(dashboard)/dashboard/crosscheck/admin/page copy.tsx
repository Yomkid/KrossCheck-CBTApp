'use client'

import Link from 'next/link'
import {
  CheckCircle2, AlertTriangle, XCircle, BookOpen,
  GraduationCap, Target, TrendingUp, ArrowRight,
  Clock, Users, ChevronRight,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useCrosscheckStatus, useAdminHistory } from '@/hooks/use-crosscheck'
import type { EligibilityStatus } from '@/lib/services/crosscheck.service'

const statusIcon = (s: string) => {
  if (s === 'complete') return <CheckCircle2 className="h-5 w-5 text-emerald-500" />
  if (s === 'warning') return <AlertTriangle className="h-5 w-5 text-amber-500" />
  return <XCircle className="h-5 w-5 text-red-500" />
}

const statusBorder = (s: string) =>
  s === 'complete'
    ? 'border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20 dark:border-emerald-900'
    : s === 'warning'
    ? 'border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-900'
    : 'border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-900'

const statusBar = (s: string) =>
  s === 'complete' ? 'bg-emerald-500' : s === 'warning' ? 'bg-amber-500' : 'bg-red-500'

const eligibilityBadge = (status: EligibilityStatus) => {
  if (status === 'eligible')
    return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">Eligible</Badge>
  if (status === 'partial')
    return <Badge className="bg-amber-100 text-amber-700 border-amber-200">Partial</Badge>
  return <Badge className="bg-red-100 text-red-700 border-red-200">Not Eligible</Badge>
}

function StatusCard({
  title, icon, status, configured, total, href,
}: {
  title: string; icon: React.ReactNode; status: string
  configured: number; total: number; href: string
}) {
  const pct = total > 0 ? Math.round((configured / total) * 100) : 0
  return (
    <Link href={href}>
      <Card className={`border transition-all hover:shadow-md cursor-pointer ${statusBorder(status)}`}>
        <CardContent className="p-5">
          <div className="flex items-start justify-between mb-3">
            <div className="p-2 rounded-lg bg-white/60 dark:bg-black/20">{icon}</div>
            {statusIcon(status)}
          </div>
          <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
          <p className="text-2xl font-bold tabular-nums">
            {configured}
            <span className="text-sm font-normal text-muted-foreground">/{total}</span>
          </p>
          <div className="mt-3 h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
            <div className={`h-full rounded-full ${statusBar(status)}`} style={{ width: `${pct}%` }} />
          </div>
          <p className="text-xs text-muted-foreground mt-1">{pct}% configured</p>
        </CardContent>
      </Card>
    </Link>
  )
}

export default function CrosscheckDashboardPage() {
  const { data: s, loading: sLoading } = useCrosscheckStatus()
  const { data: history, loading: hLoading } = useAdminHistory({ limit: 8 })

  if (sLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-7 w-48" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}><CardContent className="p-5 space-y-3">
              <Skeleton className="h-9 w-9 rounded-lg" /><Skeleton className="h-4 w-24" />
              <Skeleton className="h-7 w-16" /><Skeleton className="h-1.5 w-full rounded-full" />
            </CardContent></Card>
          ))}
        </div>
      </div>
    )
  }

  const total = s!.summary.totalCourses

  return (
    <div className="p-6 space-y-6 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">CrossCheck</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Admission eligibility system — monitor configuration and activity
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/dashboard/crosscheck/admin/history">
              <Clock className="h-4 w-4 mr-2" />History
            </Link>
          </Button>
          <Button asChild>
            <Link href="/dashboard/crosscheck/check">
              Run Check <ArrowRight className="h-4 w-4 ml-2" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Alerts */}
      <div className="space-y-2">
        {s!.missing.englishSubject && (
          <div className="flex items-center gap-3 p-3 rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/20 text-sm">
            <XCircle className="h-4 w-4 text-red-500 shrink-0" />
            <span className="text-red-700 dark:text-red-400 flex-1">
              English subject is not configured as globally compulsory. Eligibility checks will fail.
            </span>
            <Link href="/dashboard/crosscheck/admin/subjects" className="text-red-600 underline underline-offset-2 font-medium shrink-0">Fix →</Link>
          </div>
        )}
        {s!.missing.coursesWithoutOlevel > 0 && (
          <div className="flex items-center gap-3 p-3 rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 text-sm">
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
            <span className="text-amber-700 dark:text-amber-400 flex-1">
              {s!.missing.coursesWithoutOlevel} course{s!.missing.coursesWithoutOlevel > 1 ? 's' : ''} missing O'Level requirements.
            </span>
            <Link href="/dashboard/crosscheck/admin/courses" className="text-amber-600 underline underline-offset-2 font-medium shrink-0">Review →</Link>
          </div>
        )}
        {s!.missing.coursesWithoutCutoff > 0 && (
          <div className="flex items-center gap-3 p-3 rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 text-sm">
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
            <span className="text-amber-700 dark:text-amber-400 flex-1">
              {s!.missing.coursesWithoutCutoff} course{s!.missing.coursesWithoutCutoff > 1 ? 's' : ''} missing cutoff scores.
            </span>
            <Link href="/dashboard/crosscheck/admin/courses" className="text-amber-600 underline underline-offset-2 font-medium shrink-0">Review →</Link>
          </div>
        )}
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatusCard title="Subjects" icon={<BookOpen className="h-5 w-5 text-blue-500" />}
          status={s!.status.subjects} configured={s!.summary.totalSubjects} total={s!.summary.totalSubjects}
          href="/dashboard/crosscheck/admin/subjects" />
        <StatusCard title="O'Level Requirements" icon={<GraduationCap className="h-5 w-5 text-purple-500" />}
          status={s!.status.courses} configured={s!.summary.coursesWithOlevel} total={total}
          href="/dashboard/crosscheck/admin/courses" />
        <StatusCard title="JAMB Subjects" icon={<Target className="h-5 w-5 text-orange-500" />}
          status={s!.status.jamb} configured={s!.summary.coursesWithJamb} total={total}
          href="/dashboard/crosscheck/admin/courses" />
        <StatusCard title="Cutoff Scores" icon={<TrendingUp className="h-5 w-5 text-emerald-500" />}
          status={s!.status.cutoffs} configured={s!.summary.coursesWithCutoff} total={total}
          href="/dashboard/crosscheck/admin/courses" />
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Total Subjects', value: s!.summary.totalSubjects, icon: <BookOpen className="h-5 w-5 text-blue-500" />, color: 'bg-blue-100 dark:bg-blue-900/30', href: '/dashboard/crosscheck/admin/subjects' },
          { label: 'Total Courses', value: s!.summary.totalCourses, icon: <GraduationCap className="h-5 w-5 text-purple-500" />, color: 'bg-purple-100 dark:bg-purple-900/30', href: '/dashboard/crosscheck/admin/courses' },
          { label: 'English Configured', value: s!.summary.englishSubjectConfigured ? 'Yes ✓' : 'No ✗', icon: <CheckCircle2 className="h-5 w-5 text-emerald-500" />, color: 'bg-emerald-100 dark:bg-emerald-900/30', href: '/dashboard/crosscheck/admin/subjects' },
        ].map((item) => (
          <Link key={item.label} href={item.href}>
            <Card className="hover:shadow-md transition-all cursor-pointer">
              <CardContent className="p-5 flex items-center gap-4">
                <div className={`p-3 rounded-xl ${item.color}`}>{item.icon}</div>
                <div>
                  <p className="text-2xl font-bold">{item.value}</p>
                  <p className="text-sm text-muted-foreground">{item.label}</p>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground ml-auto" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base font-semibold">Recent Crosscheck Activity</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard/crosscheck/admin/history">View all <ChevronRight className="h-4 w-4 ml-1" /></Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {hLoading ? (
            <div className="p-4 space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : !history?.items?.length ? (
            <div className="flex flex-col items-center py-12 text-center">
              <Users className="h-10 w-10 text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground text-sm">No crosscheck activity yet.</p>
            </div>
          ) : (
            <div className="divide-y">
              {history.items.map((item) => (
                <div key={item.id} className="flex items-center gap-4 px-6 py-3 hover:bg-muted/30 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{item.profileId ? item.profileId : 'Unknown User'}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {item.course?.name ?? item.courseId}
                      {item.school && <> &middot; {item.school.name}</>}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {item.finalCutoff && (
                      <span className="text-xs text-muted-foreground hidden sm:inline">Cutoff: {item.finalCutoff}</span>
                    )}
                    {eligibilityBadge(item.eligibilityStatus)}
                    <span className="text-xs text-muted-foreground hidden md:inline">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}