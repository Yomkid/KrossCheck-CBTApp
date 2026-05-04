'use client'

import Link from 'next/link'
import {
  BookOpen, GraduationCap, Target, TrendingUp,
  ArrowRight, Clock, CheckCircle2, AlertTriangle, XCircle,
  ChevronRight, Building2, Calendar, Upload,
} from 'lucide-react'
import { useCrosscheckStatus, useAdminHistory } from '@/hooks/use-crosscheck'
import { AdminShell, EligBadge, StatGrid } from './ui'
import type { EligibilityStatus } from '@/lib/services/crosscheck.service'
import { BulkUploadModal } from './components/BulkUploadModal';
import { BulkCourseRequirementsModal } from './components/BulkCourseRequirementsModal';
import { BulkCourseCutoffsModal } from './components/BulkCourseCutoffsModal'; // NEW
import { useState } from 'react'

function StatusCard({ title, icon, status, configured, total, href }: {
  title: string
  icon: React.ReactNode
  status: string
  configured: number
  total: number
  href: string
}) {
  const pct = total > 0 ? Math.round((configured / total) * 100) : 100

  const styles = {
    complete: { border: 'border-green-200', bg: 'bg-green-50', bar: 'bg-green-600', icon: '✓', iconCls: 'text-green-600' },
    warning: { border: 'border-amber-200', bg: 'bg-amber-50', bar: 'bg-amber-500', icon: '!', iconCls: 'text-amber-600' },
    error: { border: 'border-red-200', bg: 'bg-red-50', bar: 'bg-red-600', icon: '✗', iconCls: 'text-red-600' },
  }
  const s = styles[status as keyof typeof styles] ?? styles.warning

  return (
    <Link href={href} className={`block bg-white border rounded-sm p-4 hover:shadow-sm transition-shadow ${s.border}`}>
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2 rounded-sm ${s.bg}`}>{icon}</div>
        <span className={`text-[13px] font-bold ${s.iconCls}`}>{s.icon}</span>
      </div>
      <div className="text-[11px] text-stone-500 mb-1">{title}</div>
      <div className="text-[22px] font-medium text-stone-900 tabular-nums">
        {configured}
        <span className="text-[13px] font-normal text-stone-400">/{total}</span>
      </div>
      <div className="mt-3 h-1 bg-stone-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${s.bar} transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <div className="text-[11px] text-stone-400 mt-1">{pct}% configured</div>
    </Link>
  )
}

export default function CrosscheckDashboardPage() {
  const { data: s, loading: sLoading } = useCrosscheckStatus()
  const { data: history, loading: hLoading } = useAdminHistory({ limit: 8 })
  const [bulkEntity, setBulkEntity] = useState<'subjects' | 'courses' | 'schools' | 'cutoffs' | null>(null);
  const [showCourseRequirementsModal, setShowCourseRequirementsModal] = useState(false);
  const [showCourseCutoffsModal, setShowCourseCutoffsModal] = useState(false); // NEW

  const NAV_LINKS = [
    { href: '/dashboard/crosscheck/admin/subjects', icon: <BookOpen size={14} />, label: 'Subjects' },
    { href: '/dashboard/crosscheck/admin/courses', icon: <GraduationCap size={14} />, label: 'Courses' },
    { href: '/dashboard/crosscheck/admin/schools', icon: <Building2 size={14} />, label: 'Schools' },
    { href: '/dashboard/crosscheck/admin/school-categories', icon: <Target size={14} />, label: 'Categories' },
    { href: '/dashboard/crosscheck/admin/admission-years', icon: <Calendar size={14} />, label: 'Admission Years' },
    { href: '/dashboard/crosscheck/admin/history', icon: <Clock size={14} />, label: 'History' },
  ]

  const bulkButtons = [
    { entity: 'subjects' as const, label: 'Subjects', icon: '📚' },
    { entity: 'courses' as const, label: 'Courses', icon: '📖' },
    { entity: 'schools' as const, label: 'Schools', icon: '🏫' },
    { entity: 'cutoffs' as const, label: 'Cutoffs', icon: '📊' },
  ];

  return (
    <AdminShell
      title="CrossCheck Admin"
      sub="Monitor configuration health and recent activity."
      breadcrumbs={[{ label: 'Admin' }]}
      actions={
        <Link
          href="/dashboard/crosscheck/check"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-medium rounded-sm transition-colors"
        >
          Run Check <ArrowRight size={12} />
        </Link>
      }
    >
      {/* Quick nav */}
      <div className="flex flex-wrap gap-1.5">
        {NAV_LINKS.map(n => (
          <Link
            key={n.href}
            href={n.href}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-stone-200 rounded-sm text-[12px] text-stone-600 hover:border-blue-500 hover:text-blue-600 transition-colors bg-white"
          >
            {n.icon}
            {n.label}
          </Link>
        ))}
      </div>

      {sLoading
        ? <div className="text-[12px] text-stone-400">Loading system status…</div>
        : s && <>
          {/* Alerts */}
          {(s.missing.englishSubject || s.missing.coursesWithoutOlevel > 0 || s.missing.coursesWithoutCutoff > 0) && (
            <div className="flex flex-col gap-1.5">
              {s.missing.englishSubject && (
                <Alert
                  type="error"
                  message="English subject is not configured as globally compulsory. Eligibility checks will fail."
                  fix={{ label: 'Fix →', href: '/dashboard/crosscheck/admin/subjects' }}
                />
              )}
              {s.missing.coursesWithoutOlevel > 0 && (
                <Alert
                  type="warning"
                  message={`${s.missing.coursesWithoutOlevel} course${s.missing.coursesWithoutOlevel > 1 ? 's' : ''} missing O'Level requirements.`}
                  fix={{ label: 'Review →', href: '/dashboard/crosscheck/admin/courses' }}
                />
              )}
              {s.missing.coursesWithoutCutoff > 0 && (
                <Alert
                  type="warning"
                  message={`${s.missing.coursesWithoutCutoff} course${s.missing.coursesWithoutCutoff > 1 ? 's' : ''} missing cutoff scores.`}
                  fix={{ label: 'Review →', href: '/dashboard/crosscheck/admin/courses' }}
                />
              )}
            </div>
          )}

          {/* Status cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatusCard
              title="O'Level Requirements" href="/dashboard/crosscheck/admin/courses"
              icon={<GraduationCap size={16} className="text-purple-600" />}
              status={s.status.courses}
              configured={s.summary.coursesWithOlevel} total={s.summary.totalCourses}
            />
            <StatusCard
              title="JAMB Subjects" href="/dashboard/crosscheck/admin/courses"
              icon={<Target size={16} className="text-orange-600" />}
              status={s.status.jamb}
              configured={s.summary.coursesWithJamb} total={s.summary.totalCourses}
            />
            <StatusCard
              title="Cutoff Scores" href="/dashboard/crosscheck/admin/courses"
              icon={<TrendingUp size={16} className="text-blue-600" />}
              status={s.status.cutoffs}
              configured={s.summary.coursesWithCutoff} total={s.summary.totalCourses}
            />
            <StatusCard
              title="Subjects" href="/dashboard/crosscheck/admin/subjects"
              icon={<BookOpen size={16} className="text-stone-600" />}
              status={s.status.subjects}
              configured={s.summary.totalSubjects} total={s.summary.totalSubjects}
            />
          </div>

          {/* Summary stat row */}
          <StatGrid cells={[
            { label: 'Total subjects', val: s.summary.totalSubjects },
            { label: 'Total courses', val: s.summary.totalCourses },
            {
              label: 'English configured', val: s.summary.englishSubjectConfigured ? 'Yes' : 'No',
              color: s.summary.englishSubjectConfigured ? 'text-green-700' : 'text-red-700'
            },
          ]} />
        </>
      }

      {/* Bulk Upload Section */}
      <div className="bg-white border border-stone-200 rounded-sm">
        <div className="px-5 py-4 border-b border-stone-200">
          <h2 className="text-[13px] font-semibold text-stone-900">Bulk Upload</h2>
          <p className="text-[11px] text-stone-400 mt-0.5">Upload multiple records at once using CSV, Excel, or JSON</p>
        </div>
        <div className="p-5">
          <div className="flex gap-3 flex-wrap">
            {bulkButtons.map(({ entity, label, icon }) => (
              <button
                key={entity}
                onClick={() => setBulkEntity(entity)}
                className="inline-flex items-center gap-2 px-3 py-2 border border-stone-200 rounded-sm text-[12px] text-stone-700 hover:border-blue-500 hover:text-blue-600 transition-colors"
              >
                <span>{icon}</span>
                <Upload size={12} />
                Upload {label}
              </button>
            ))}


            {/* NEW: Course Requirements Button */}
            <button
              onClick={() => setShowCourseRequirementsModal(true)}
              className="inline-flex items-center gap-2 px-3 py-2 border border-green-200 bg-green-50 rounded-sm text-[12px] text-green-700 hover:border-green-500 hover:bg-green-100 transition-colors"
            >
              <span>📋</span>
              <Upload size={12} />
              Upload Course Requirements
            </button>

            {/* NEW: Course Cutoffs Button */}
            <button
              onClick={() => setShowCourseCutoffsModal(true)}
              className="inline-flex items-center gap-2 px-3 py-2 border border-purple-200 bg-purple-50 rounded-sm text-[12px] text-purple-700 hover:border-purple-500 hover:bg-purple-100 transition-colors"
            >
              <span>🎯</span>
              <Upload size={12} />
              Upload Course Cutoffs
            </button>
          </div>

          <p className="text-[10px] text-stone-400 mt-3">
            💡 Tip: Use "Upload Course Requirements" to bulk configure O'Level and UTME requirements. Use "Upload Course Cutoffs" to set general cutoff scores for each course.
          </p>
        </div>
      </div>

      {/* Bulk Upload Modal */}
      {bulkEntity && (
        <BulkUploadModal
          isOpen={true}
          onClose={() => setBulkEntity(null)}
          entity={bulkEntity}
          onSuccess={() => {
            // Refetch data or show success
            console.log('Upload successful');
          }}
        />
      )}

      {/* NEW: Course Requirements Modal */}
      {showCourseRequirementsModal && (
        <BulkCourseRequirementsModal
          isOpen={true}
          onClose={() => setShowCourseRequirementsModal(false)}
          onSuccess={() => {
            // Refresh data
            console.log('Course requirements uploaded');
          }}
        />
      )}

      {/* NEW: Course Cutoffs Modal */}
      {showCourseCutoffsModal && (
        <BulkCourseCutoffsModal
          isOpen={true}
          onClose={() => setShowCourseCutoffsModal(false)}
          onSuccess={() => {
            console.log('Course cutoffs uploaded');
          }}
        />
      )}

      {/* Recent activity */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="text-[11px] font-bold uppercase tracking-widest text-stone-400">Recent Activity</div>
          <Link
            href="/dashboard/crosscheck/admin/history"
            className="text-[12px] text-blue-600 hover:underline flex items-center gap-1"
          >
            View all <ChevronRight size={11} />
          </Link>
        </div>

        {hLoading
          ? <div className="text-[12px] text-stone-400">Loading…</div>
          : !history?.items?.length
            ? <div className="bg-white border border-stone-200 rounded-sm px-4 py-10 text-center text-[13px] text-stone-400">
              No crosscheck activity yet.
            </div>
            : <div className="bg-white border border-stone-200 rounded-sm overflow-hidden divide-y divide-stone-100">
              {history.items.map(item => (
                <div key={item.id} className="flex items-center gap-4 px-4 py-3 hover:bg-stone-50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-medium text-stone-900 truncate">
                      {item.course?.name ?? item.courseId}
                    </div>
                    <div className="text-[11px] text-stone-500 truncate mt-0.5">
                      {item.school?.name ?? 'No school'}
                      {item.finalCutoff && <span> · Cutoff: {item.finalCutoff}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <EligBadge status={item.eligibilityStatus} />
                    <span className="text-[11px] text-stone-400 hidden sm:inline">
                      {new Date(item.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
        }
      </div>
    </AdminShell>
  )
}

function Alert({ type, message, fix }: {
  type: 'error' | 'warning'
  message: string
  fix?: { label: string; href: string }
}) {
  const s = type === 'error'
    ? { border: 'border-red-200', bg: 'bg-red-50', text: 'text-red-700', icon: '✗' }
    : { border: 'border-amber-200', bg: 'bg-amber-50', text: 'text-amber-700', icon: '!' }

  return (
    <div className={`flex items-center gap-3 px-3 py-2.5 border rounded-sm ${s.border} ${s.bg}`}>
      <span className={`text-[12px] font-bold shrink-0 ${s.text}`}>{s.icon}</span>
      <span className={`text-[12px] flex-1 ${s.text}`}>{message}</span>
      {fix && (
        <Link href={fix.href} className={`text-[12px] font-medium underline shrink-0 ${s.text}`}>
          {fix.label}
        </Link>
      )}
    </div>
  )
}