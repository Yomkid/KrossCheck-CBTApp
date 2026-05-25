'use client'

import { useState, useEffect, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course } from '@/lib/services/courses.service'
import { enrollmentsService, Enrollment, EnrollmentStatus } from '@/lib/services/enrollments.service'
import { modulesService, CourseModule } from '@/lib/services/modules.service'
import { lessonsService } from '@/lib/services/lessons.service'
import { AlertCircle, RefreshCw, Star, Users, Clock, BookOpen, Play, ChevronDown,
  ChevronUp, CheckCircle, Lock, Award, Download, Globe, MessageCircle, HelpCircle,
  Shield, Target, FileText, Infinity, ArrowLeft, Loader2, Video, CreditCard,
  Wallet, X, Check, Layers } from 'lucide-react'
import Link from 'next/link'
import { useToast } from '@/components/ui/use-toast'

// ─── Helpers ─────────────────────────────────────────────────────────────────
function fmtDuration(min?: number): string | null {
  if (!min) return null
  const h = Math.floor(min / 60), m = min % 60
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}
function fmtPrice(p?: number): string {
  if (!p || p === 0) return 'Free'
  return `₦${Number(p).toLocaleString()}`
}

// ─── Star Rating ─────────────────────────────────────────────────────────────
function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <span style={{ display: 'inline-flex', gap: 1 }}>
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} size={size} style={{
          color: i <= Math.floor(rating) ? '#f59e0b' : '#d1d5db',
          fill: i <= Math.floor(rating) ? '#f59e0b' : 'none', flexShrink: 0,
        }} />
      ))}
    </span>
  )
}

// ─── Module Accordion ────────────────────────────────────────────────────────
interface Lesson {
  id: string; title: string; type: string; duration?: number
  order: number; isLocked: boolean; allowPreview: boolean; completed?: boolean
}

function ModuleAccordion({ module, courseId, isEnrolled }: {
  module: CourseModule; courseId: string; isEnrolled: boolean
}) {
  const { org: activeOrg } = useAuth()
  const [open, setOpen] = useState(false)
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open || lessons.length > 0 || loading) return
    setLoading(true)
    ;(async () => {
      try {
        let data: Lesson[]
        if (isEnrolled && activeOrg?.id) {
          data = await lessonsService.getModuleLessons(module.id, activeOrg.id)
          data = data.map((l: any) => ({ ...l, isLocked: false, completed: l.progress?.completed ?? false }))
        } else {
          data = await lessonsService.getPublicModuleLessons(module.id)
        }
        setLessons(data)
      } catch { setLessons([]) }
      finally { setLoading(false) }
    })()
  }, [open])

  const completedCount = lessons.filter(l => l.completed).length
  const pct = lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0

  const iconFor = (type: string, locked: boolean, done?: boolean) => {
    if (done)   return <CheckCircle size={13} style={{ color: '#16a34a' }} />
    if (locked) return <Lock size={13} style={{ color: '#9ca3af' }} />
    if (type === 'VIDEO') return <Video size={13} style={{ color: '#3b82f6' }} />
    return <FileText size={13} style={{ color: '#6b7280' }} />
  }

  return (
    <div style={{ borderBottom: '0.5px solid var(--color-border-tertiary)' }}>
      {/* Header */}
      <button
        onClick={() => setOpen(v => !v)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', padding: '14px 20px',
          background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', gap: 12,
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-text-primary)' }}>
              {module.order}. {module.title}
            </span>
            {module.duration && (
              <span style={{
                fontSize: 11, color: 'var(--color-text-tertiary)',
                background: 'var(--color-background-secondary)',
                padding: '2px 7px', borderRadius: 20,
                border: '0.5px solid var(--color-border-tertiary)',
              }}>
                {fmtDuration(module.duration)}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 3 }}>
            <span style={{ fontSize: 11, color: 'var(--color-text-tertiary)' }}>
              {module.lessonCount ?? 0} lessons
            </span>
            {isEnrolled && pct > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 60, height: 3, background: '#e5e7eb', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: '#16a34a', borderRadius: 99 }} />
                </div>
                <span style={{ fontSize: 10, color: '#16a34a', fontWeight: 500 }}>{pct}%</span>
              </div>
            )}
          </div>
        </div>
        {open
          ? <ChevronUp size={16} style={{ color: 'var(--color-text-tertiary)', flexShrink: 0 }} />
          : <ChevronDown size={16} style={{ color: 'var(--color-text-tertiary)', flexShrink: 0 }} />}
      </button>

      {/* Body */}
      {open && (
        <div style={{ background: 'var(--color-background-secondary)', borderTop: '0.5px solid var(--color-border-tertiary)' }}>
          {module.description && (
            <div style={{ padding: '10px 20px', fontSize: 12, color: 'var(--color-text-secondary)', borderBottom: '0.5px solid var(--color-border-tertiary)' }}>
              {module.description}
            </div>
          )}
          {loading ? (
            <div style={{ padding: 20, textAlign: 'center', fontSize: 12, color: 'var(--color-text-tertiary)' }}>
              Loading lessons…
            </div>
          ) : lessons.length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', fontSize: 12, color: 'var(--color-text-tertiary)' }}>
              No lessons yet.
            </div>
          ) : lessons.map((ls, idx) => {
            const locked = ls.isLocked && !ls.allowPreview
            const url = locked ? '#'
              : isEnrolled
                ? `/dashboard/e-learning/courses/${courseId}/learn/${ls.id}`
                : `/courses/${courseId}/preview/${ls.id}`
            return (
              <Link key={ls.id} href={url}
                onClick={e => { if (locked) e.preventDefault() }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '10px 20px', borderBottom: '0.5px solid var(--color-border-tertiary)',
                  opacity: locked ? 0.55 : 1, cursor: locked ? 'default' : 'pointer',
                  textDecoration: 'none',
                  transition: 'background 0.1s',
                }}
                onMouseEnter={e => { if (!locked) (e.currentTarget as HTMLElement).style.background = 'var(--color-background-primary)' }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent' }}
              >
                <div style={{ width: 18, flexShrink: 0 }}>{iconFor(ls.type, locked, ls.completed)}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ fontSize: 12, color: 'var(--color-text-primary)' }}>
                    {idx + 1}. {ls.title}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {ls.duration && (
                    <span style={{ fontSize: 11, color: 'var(--color-text-tertiary)' }}>{ls.duration}m</span>
                  )}
                  {ls.allowPreview && !isEnrolled && (
                    <span style={{
                      fontSize: 10, background: '#dbeafe', color: '#1d4ed8',
                      padding: '2px 8px', borderRadius: 12, fontWeight: 500,
                    }}>Preview</span>
                  )}
                  {ls.completed && <CheckCircle size={12} style={{ color: '#16a34a' }} />}
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─── Section wrapper ──────────────────────────────────────────────────────────
function Section({ icon, title, children, noPad = false }: {
  icon?: React.ReactNode; title: string; children: React.ReactNode; noPad?: boolean
}) {
  return (
    <div style={{
      background: 'var(--color-background-primary)',
      border: '0.5px solid var(--color-border-tertiary)',
      borderRadius: 'var(--border-radius-lg)', overflow: 'hidden',
    }}>
      <div style={{ padding: noPad ? '18px 20px 0' : '18px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: noPad ? 14 : 14 }}>
          {icon && (
            <div style={{
              width: 30, height: 30, borderRadius: 'var(--border-radius-md)',
              background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{ color: '#3b82f6' }}>{icon}</span>
            </div>
          )}
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 500, color: 'var(--color-text-primary)' }}>{title}</h2>
        </div>
        {!noPad && children}
      </div>
      {noPad && children}
    </div>
  )
}

// ─── Enroll Card ─────────────────────────────────────────────────────────────
function CourseEnrollCard({
  course, myEnrollment, isEnrolled, isCancelled, enrolling,
  totalLessons, totalDuration, onEnrollFree, onOpenConfirm,
}: {
  course: Course; myEnrollment: Enrollment | null; isEnrolled: boolean
  isCancelled: boolean; enrolling: boolean; totalLessons: number
  totalDuration: number; onEnrollFree: () => void; onOpenConfirm: () => void
}) {
  const isFree = !course.price || course.price === 0
  const isFull = !!(course.enrollmentLimit && course.currentEnrollments >= course.enrollmentLimit)
  const status = myEnrollment?.status
  const { slug } = useParams<{ slug: string }>()

  const features = [
    totalLessons > 0 && { icon: <BookOpen size={13} />, label: `${totalLessons} on-demand lessons` },
    totalDuration > 0 && { icon: <Clock size={13} />, label: `${fmtDuration(totalDuration)} of content` },
    !course.accessDuration && { icon: <Infinity size={13} />, label: 'Full lifetime access' },
    course.accessDuration && { icon: <Lock size={13} />, label: `${course.accessDuration}-day access` },
    course.hasCertificate && { icon: <Award size={13} />, label: 'Certificate of completion' },
    course.hasDownloadables && { icon: <Download size={13} />, label: 'Downloadable resources' },
    course.hasQA && { icon: <HelpCircle size={13} />, label: 'Q&A with instructors' },
    course.hasDiscussions && { icon: <MessageCircle size={13} />, label: 'Community discussions' },
  ].filter(Boolean) as { icon: React.ReactNode; label: string }[]

  return (
    <div style={{
      background: 'var(--color-background-primary)',
      border: '0.5px solid var(--color-border-tertiary)',
      borderRadius: 'var(--border-radius-lg)', overflow: 'hidden',
      boxShadow: '0 4px 24px rgba(0,0,0,0.07)',
    }}>
      {/* Thumbnail / preview */}
      <div style={{
        height: 180, position: 'relative', overflow: 'hidden', cursor: 'pointer',
        background: course.thumbnail
          ? `url(${course.thumbnail}) center/cover`
          : 'linear-gradient(135deg,#1e3a5f 0%,#1e40af 50%,#312e81 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {course.thumbnail && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.35)' }} />
        )}
        {!course.thumbnail && (
          <div style={{ position: 'absolute', inset: 0, opacity: 0.12,
            backgroundImage: 'radial-gradient(circle at 2px 2px,#fff 1px,transparent 1px)',
            backgroundSize: '24px 24px' }} />
        )}
        <div style={{ position: 'relative', textAlign: 'center' }}>
          <div style={{
            width: 52, height: 52, borderRadius: '50%',
            background: 'rgba(255,255,255,0.15)', border: '2px solid rgba(255,255,255,0.3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px',
          }}>
            <Play size={20} style={{ color: '#fff', marginLeft: 3 }} />
          </div>
          {course.videoPreviewUrl && (
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.75)', fontWeight: 500 }}>
              Preview this course
            </div>
          )}
        </div>
      </div>

      <div style={{ padding: 20 }}>
        {/* Price */}
        <div style={{ marginBottom: 16 }}>
          <span style={{ fontSize: 28, fontWeight: 700, color: isFree ? '#1d4ed8' : 'var(--color-text-primary)', fontFamily: 'Georgia,serif' }}>
            {fmtPrice(course.price)}
          </span>
          {!isFree && (
            <div style={{ fontSize: 11, color: 'var(--color-text-tertiary)', marginTop: 2 }}>
              One-time payment · lifetime access
            </div>
          )}
        </div>

        {/* CTA */}
        {isEnrolled ? (
          <div>
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              padding: '10px 16px', background: '#f0fdf4', border: '0.5px solid #bbf7d0',
              borderRadius: 'var(--border-radius-md)', marginBottom: 12,
            }}>
              <CheckCircle size={15} style={{ color: '#16a34a' }} />
              <span style={{ fontSize: 13, fontWeight: 500, color: '#15803d' }}>
                {status === EnrollmentStatus.COMPLETED ? 'Course completed!' : 'Currently enrolled'}
              </span>
            </div>
            {myEnrollment && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--color-text-secondary)', marginBottom: 5 }}>
                  <span>Your progress</span>
                  <span style={{ fontWeight: 500, color: '#1d4ed8' }}>{Math.round(myEnrollment.progress ?? 0)}%</span>
                </div>
                <div style={{ height: 4, background: '#e5e7eb', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ width: `${Math.min(100, myEnrollment.progress ?? 0)}%`, height: '100%', background: '#1d4ed8', borderRadius: 99, transition: 'width 0.5s' }} />
                </div>
              </div>
            )}
            <Link href={`/dashboard/elearning/${slug}/overview`} style={{ textDecoration: 'none' }}>
              <button style={{
                width: '100%', padding: '12px 16px', background: '#1d4ed8', color: '#fff',
                border: 'none', borderRadius: 'var(--border-radius-md)', fontSize: 14,
                fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
              }}>
                <Play size={14} style={{ fill: '#fff' }} />
                {myEnrollment?.progress && myEnrollment.progress > 0 ? 'Continue learning' : 'Start learning'}
              </button>
            </Link>
          </div>
        ) : (
          <div>
            {isCancelled && (
              <div style={{ background: '#fffbeb', border: '0.5px solid #fde68a', borderRadius: 'var(--border-radius-md)', padding: '10px 14px', marginBottom: 12, fontSize: 12, color: '#92400e', textAlign: 'center' }}>
                Your previous enrollment was cancelled
              </div>
            )}
            {isFull ? (
              <button disabled style={{ width: '100%', padding: '12px 16px', background: '#f3f4f6', color: '#9ca3af', border: 'none', borderRadius: 'var(--border-radius-md)', fontSize: 14, fontWeight: 500, cursor: 'not-allowed' }}>
                Course is full
              </button>
            ) : (
              <button
                onClick={isFree ? onEnrollFree : onOpenConfirm}
                disabled={enrolling || course.status !== 'PUBLISHED'}
                style={{
                  width: '100%', padding: '13px 16px',
                  background: enrolling ? '#93c5fd' : '#1d4ed8', color: '#fff',
                  border: 'none', borderRadius: 'var(--border-radius-md)',
                  fontSize: 14, fontWeight: 500, cursor: enrolling ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  transition: 'background 0.15s',
                }}
              >
                {enrolling
                  ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Processing…</>
                  : isFree ? 'Enroll for free'
                  : `Enroll now · ${fmtPrice(course.price)}`}
              </button>
            )}
            {!isFree && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 8, fontSize: 11, color: 'var(--color-text-tertiary)' }}>
                <Shield size={10} /> 30-day money-back guarantee
              </div>
            )}
            {course.status !== 'PUBLISHED' && (
              <div style={{ marginTop: 8, padding: '8px 12px', background: '#fffbeb', borderRadius: 'var(--border-radius-md)', fontSize: 11, color: '#92400e', textAlign: 'center' }}>
                This course is not yet published
              </div>
            )}
          </div>
        )}

        {/* Seat bar – only when enrollmentLimit exists */}
        {course.enrollmentLimit && (
          <div style={{ marginTop: 14, paddingTop: 14, borderTop: '0.5px solid var(--color-border-tertiary)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--color-text-secondary)', marginBottom: 5 }}>
              <span>Available seats</span>
              <span style={{ fontWeight: 500 }}>
                {course.enrollmentLimit - (course.currentEnrollments ?? 0)} left
              </span>
            </div>
            <div style={{ height: 3, background: '#e5e7eb', borderRadius: 99, overflow: 'hidden' }}>
              <div style={{
                width: `${Math.round(((course.currentEnrollments ?? 0) / course.enrollmentLimit) * 100)}%`,
                height: '100%', background: '#1d4ed8', borderRadius: 99,
              }} />
            </div>
            {isFull && <div style={{ marginTop: 4, fontSize: 11, color: '#dc2626', textAlign: 'center', fontWeight: 500 }}>All seats taken</div>}
          </div>
        )}

        {/* Includes */}
        <div style={{ marginTop: 18, paddingTop: 18, borderTop: '0.5px solid var(--color-border-tertiary)' }}>
          <div style={{ fontSize: 10, fontWeight: 500, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>
            This course includes
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {features.map((f, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 12, color: 'var(--color-text-secondary)' }}>
                <span style={{ color: '#3b82f6', flexShrink: 0 }}>{f.icon}</span>
                {f.label}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Payment dialog ───────────────────────────────────────────────────────────
function CourseEnrollConfirmDialog({
  open, onOpenChange, course, enrolling, onWalletPay, onPaystackPay,
}: {
  open: boolean; onOpenChange: (v: boolean) => void; course: Course
  enrolling: boolean; onWalletPay: () => void; onPaystackPay: () => void
}) {
  if (!open) return null
  return (
    <div
      onClick={() => onOpenChange(false)}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--color-background-primary)', borderRadius: 'var(--border-radius-lg)',
          border: '0.5px solid var(--color-border-tertiary)', padding: 28,
          width: '100%', maxWidth: 420, animation: 'fadeUp 0.2s ease',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 500 }}>Choose payment method</h2>
          <button onClick={() => onOpenChange(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: 'var(--color-text-tertiary)' }}>
            <X size={18} />
          </button>
        </div>

        {/* Order summary */}
        <div style={{ background: 'var(--color-background-secondary)', borderRadius: 'var(--border-radius-md)', border: '0.5px solid var(--color-border-tertiary)', padding: '14px 16px', marginBottom: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: 13, color: 'var(--color-text-secondary)' }}>
            <span>Course</span>
            <span style={{ fontWeight: 500, color: 'var(--color-text-primary)', maxWidth: 200, textAlign: 'right', fontSize: 12 }}>{course.title}</span>
          </div>
          {course.accessDuration && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: 13, color: 'var(--color-text-secondary)' }}>
              <span>Access</span>
              <span style={{ fontWeight: 500 }}>{course.accessDuration} days</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '0.5px solid var(--color-border-tertiary)', paddingTop: 10, fontSize: 13, color: 'var(--color-text-secondary)', alignItems: 'center' }}>
            <span>Total</span>
            <span style={{ fontSize: 22, fontWeight: 700, color: '#1d4ed8', fontFamily: 'Georgia,serif' }}>{fmtPrice(course.price)}</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button onClick={onWalletPay} disabled={enrolling} style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            padding: '12px 16px', background: '#16a34a', color: '#fff',
            border: 'none', borderRadius: 'var(--border-radius-md)', fontSize: 14, fontWeight: 500,
            cursor: enrolling ? 'not-allowed' : 'pointer', opacity: enrolling ? 0.7 : 1,
          }}>
            <Wallet size={15} /> {enrolling ? 'Processing…' : 'Pay with wallet'}
          </button>
          <button onClick={onPaystackPay} disabled={enrolling} style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            padding: '12px 16px', background: '#1d4ed8', color: '#fff',
            border: 'none', borderRadius: 'var(--border-radius-md)', fontSize: 14, fontWeight: 500,
            cursor: enrolling ? 'not-allowed' : 'pointer', opacity: enrolling ? 0.7 : 1,
          }}>
            <CreditCard size={15} /> {enrolling ? 'Processing…' : 'Pay with card (Paystack)'}
          </button>
        </div>

        <div style={{ marginTop: 14, padding: '10px 12px', background: '#eff6ff', borderRadius: 'var(--border-radius-md)', border: '0.5px solid #bfdbfe', fontSize: 11, color: '#1d4ed8', display: 'flex', alignItems: 'flex-start', gap: 7 }}>
          <Shield size={12} style={{ flexShrink: 0, marginTop: 1 }} /> Payment is secure. You'll be automatically enrolled on success.
        </div>
        <button onClick={() => onOpenChange(false)} style={{ display: 'block', margin: '14px auto 0', background: 'none', border: 'none', fontSize: 12, color: 'var(--color-text-tertiary)', cursor: 'pointer' }}>
          Cancel
        </button>
      </div>
    </div>
  )
}

// ─── Course Body ──────────────────────────────────────────────────────────────
function CourseBody({ course, modules, isEnrolled, totalLessons, totalDuration }: {
  course: Course; modules: CourseModule[]; isEnrolled: boolean
  totalLessons: number; totalDuration: number
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* What you'll learn */}
      {(course.learningObjectives?.length ?? 0) > 0 && (
        <Section icon={<Target size={15} />} title="What you'll learn">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '8px 16px' }}>
            {course.learningObjectives!.map((obj, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <CheckCircle size={14} style={{ color: '#16a34a', flexShrink: 0, marginTop: 2 }} />
                <span style={{ fontSize: 13, color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>{String(obj)}</span>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Requirements */}
      {(course.requirements?.length ?? 0) > 0 && (
        <Section icon={<FileText size={15} />} title="Requirements">
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 7 }}>
            {course.requirements!.map((r, i) => (
              <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, color: 'var(--color-text-secondary)' }}>
                <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#3b82f6', flexShrink: 0, marginTop: 7 }} />
                {String(r)}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* Description */}
      {course.description && (
        <Section icon={<FileText size={15} />} title="About this course">
          <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-secondary)', lineHeight: 1.75, whiteSpace: 'pre-line' }}>
            {course.description}
          </p>
        </Section>
      )}

      {/* Target audience */}
      {course.targetAudience && (
        <Section icon={<Users size={15} />} title="Who this course is for">
          <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-secondary)', lineHeight: 1.7 }}>
            {course.targetAudience}
          </p>
        </Section>
      )}

      {/* Course features */}
      {(course.hasCertificate || course.hasDiscussions || course.hasQA || course.hasDownloadables || course.estimatedHours || (course.language && course.language !== 'en')) && (
        <Section icon={<Award size={15} />} title="Course features">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: '8px 16px' }}>
            {[
              course.hasCertificate   && { icon: <Award size={13} />,          label: 'Certificate', color: '#d97706' },
              course.hasDiscussions   && { icon: <MessageCircle size={13} />,   label: 'Discussions', color: '#3b82f6' },
              course.hasQA            && { icon: <HelpCircle size={13} />,      label: 'Q&A support', color: '#16a34a' },
              course.hasDownloadables && { icon: <Download size={13} />,        label: 'Downloadables', color: '#7c3aed' },
              course.language && course.language !== 'en' && { icon: <Globe size={13} />, label: course.language.toUpperCase(), color: '#0891b2' },
              course.estimatedHours   && { icon: <Clock size={13} />,           label: `${course.estimatedHours}h estimated`, color: '#6b7280' },
            ].filter(Boolean).map((f: any, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--color-text-secondary)' }}>
                <span style={{ color: f.color }}>{f.icon}</span> {f.label}
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Curriculum */}
      <Section icon={<BookOpen size={15} />} title="Course curriculum" noPad>
        <div style={{ padding: '0 20px 14px', borderBottom: '0.5px solid var(--color-border-tertiary)' }}>
          <div style={{ display: 'flex', gap: 12, fontSize: 12, color: 'var(--color-text-tertiary)', flexWrap: 'wrap' }}>
            <span>{modules.length} sections</span>
            <span>·</span>
            <span>{totalLessons} lessons</span>
            {totalDuration > 0 && <><span>·</span><span>{fmtDuration(totalDuration)} total</span></>}
          </div>
        </div>
        {modules.length === 0 ? (
          <div style={{ padding: '40px 20px', textAlign: 'center', fontSize: 13, color: 'var(--color-text-tertiary)' }}>
            No modules added yet.
          </div>
        ) : modules.map(m => (
          <ModuleAccordion key={m.id} module={m} courseId={course.id} isEnrolled={isEnrolled} />
        ))}
      </Section>

      {/* Instructors */}
      {(course.instructors?.length ?? 0) > 0 && (
        <Section icon={<Users size={15} />} title={`Instructor${course.instructors.length > 1 ? 's' : ''}`}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {course.instructors.map(inst => {
              const name = inst.user?.firstName
                ? `${inst.user.firstName} ${inst.user.lastName ?? ''}`
                : inst.user?.email ?? 'Unknown'
              const initials = (`${inst.user?.firstName?.[0] ?? ''}${inst.user?.lastName?.[0] ?? ''}`).toUpperCase() || '?'
              return (
                <div key={inst.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, background: 'var(--color-background-secondary)', borderRadius: 'var(--border-radius-md)', border: '0.5px solid var(--color-border-tertiary)' }}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'linear-gradient(135deg,#1d4ed8,#4f46e5)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 600, color: '#fff', flexShrink: 0 }}>
                    {initials}
                  </div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--color-text-primary)' }}>{name}</div>
                    <div style={{ fontSize: 12, color: '#3b82f6', marginTop: 2 }}>{inst.roleName ?? 'Instructor'}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </Section>
      )}

      {/* Tags */}
      {(course.tags?.length ?? 0) > 0 && (
        <Section icon={<Layers size={15} />} title="Topics covered">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            {course.tags.map(tag => (
              <span key={tag.id} style={{ fontSize: 12, padding: '5px 12px', borderRadius: 20, background: 'var(--color-background-secondary)', border: '0.5px solid var(--color-border-tertiary)', color: 'var(--color-text-secondary)', fontWeight: 500 }}>
                {tag.name}
              </span>
            ))}
          </div>
        </Section>
      )}
    </div>
  )
}

// ─── Sticky Nav ───────────────────────────────────────────────────────────────
function CourseNavBar({ course, isEnrolled, enrolling, isFree, showCta, onEnrollFree, onOpenConfirm }: {
  course: Course; isEnrolled: boolean; enrolling: boolean; isFree: boolean
  showCta: boolean; onEnrollFree: () => void; onOpenConfirm: () => void
}) {
  const { org: activeOrg } = useAuth()
  return (
    <div style={{
      position: 'sticky', top: 0, zIndex: 40,
      background: 'var(--color-background-primary)',
      borderBottom: '0.5px solid var(--color-border-tertiary)',
      boxShadow: showCta ? '0 2px 12px rgba(0,0,0,0.07)' : 'none',
    }}>
      <div style={{ maxWidth: 1180, margin: '0 auto', padding: '0 20px', height: 52, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <Link href={activeOrg?.id ? '/dashboard/e-learning/courses' : '/e-learning/courses'} style={{ textDecoration: 'none' }}>
          <button style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 500, color: 'var(--color-text-secondary)', background: 'none', border: 'none', cursor: 'pointer', padding: '6px 0' }}>
            <ArrowLeft size={15} /> Course catalogue
          </button>
        </Link>
        {showCta && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1, justifyContent: 'flex-end', animation: 'fadeUp 0.2s ease' }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--color-text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 260 }}>
              {course.title}
            </span>
            {isEnrolled ? (
              <Link href="/dashboard/my-learning" style={{ textDecoration: 'none' }}>
                <button style={{ padding: '7px 16px', background: '#1d4ed8', color: '#fff', border: 'none', borderRadius: 'var(--border-radius-md)', fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>
                  Go to course →
                </button>
              </Link>
            ) : (
              <button
                onClick={isFree ? onEnrollFree : onOpenConfirm}
                disabled={enrolling}
                style={{ padding: '7px 16px', background: '#1d4ed8', color: '#fff', border: 'none', borderRadius: 'var(--border-radius-md)', fontSize: 13, fontWeight: 500, cursor: enrolling ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
              >
                {enrolling
                  ? <><Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} /> Processing…</>
                  : isFree ? 'Enroll free' : `${fmtPrice(course.price)} · Enroll`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Loading Skeleton ─────────────────────────────────────────────────────────
function LoadingSkeleton() {
  const bar = (w: string, h = 14, mb = 0) => (
    <div style={{ width: w, height: h, background: 'rgba(255,255,255,0.12)', borderRadius: 4, marginBottom: mb }} />
  )
  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-background-tertiary)' }}>
      <div style={{ height: 52, background: 'var(--color-background-primary)', borderBottom: '0.5px solid var(--color-border-tertiary)' }} />
      <div style={{ background: 'linear-gradient(135deg,#0f172a,#1e3a5f)', padding: '40px 20px 48px' }}>
        <div style={{ maxWidth: 680, margin: '0 auto' }}>
          {bar('120px', 12, 20)}{bar('65%', 28, 12)}{bar('45%', 16, 20)}{bar('360px', 12)}
        </div>
      </div>
      <div style={{ maxWidth: 1180, margin: '32px auto', padding: '0 20px', display: 'flex', gap: 28 }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[200, 150, 260].map((h, i) => (
            <div key={i} style={{ height: h, background: 'var(--color-background-primary)', borderRadius: 'var(--border-radius-lg)', border: '0.5px solid var(--color-border-tertiary)', animation: 'pulse 1.5s ease-in-out infinite' }} />
          ))}
        </div>
        <div style={{ width: 320, flexShrink: 0 }}>
          <div style={{ height: 500, background: 'var(--color-background-primary)', borderRadius: 'var(--border-radius-lg)', border: '0.5px solid var(--color-border-tertiary)', animation: 'pulse 1.5s ease-in-out infinite' }} />
        </div>
      </div>
    </div>
  )
}

// ─── Error State ──────────────────────────────────────────────────────────────
function ErrorState({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-background-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ maxWidth: 400, width: '100%', background: 'var(--color-background-primary)', borderRadius: 'var(--border-radius-lg)', border: '0.5px solid var(--color-border-tertiary)', padding: 32, textAlign: 'center' }}>
        <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#fef2f2', border: '0.5px solid #fecaca', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
          <AlertCircle size={24} style={{ color: '#dc2626' }} />
        </div>
        <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 500 }}>Unable to load course</h3>
        <p style={{ margin: '0 0 24px', fontSize: 13, color: 'var(--color-text-secondary)' }}>{error ?? 'Course not found'}</p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button onClick={onRetry} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', background: '#1d4ed8', color: '#fff', border: 'none', borderRadius: 'var(--border-radius-md)', fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>
            <RefreshCw size={13} /> Try again
          </button>
          <Link href="/e-learning/courses" style={{ textDecoration: 'none' }}>
            <button style={{ padding: '8px 16px', background: 'none', color: 'var(--color-text-secondary)', border: '0.5px solid var(--color-border-secondary)', borderRadius: 'var(--border-radius-md)', fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>
              Back to courses
            </button>
          </Link>
        </div>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function PublicCourseDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const { org: activeOrg, user } = useAuth()
  const { toast } = useToast()

  const [course, setCourse]           = useState<Course | null>(null)
  const [modules, setModules]         = useState<CourseModule[]>([])
  const [myEnrollment, setMyEnrollment] = useState<Enrollment | null>(null)
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState<string | null>(null)
  const [enrolling, setEnrolling]     = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [retryCount, setRetryCount]   = useState(0)
  const [stickyCtaVisible, setStickyCtaVisible] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)

  // IntersectionObserver: show sticky CTA once sidebar card scrolls out of view
  useEffect(() => {
    const el = cardRef.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => setStickyCtaVisible(!entry.isIntersecting),
      { threshold: 0, rootMargin: '0px 0px 80px 0px' }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [loading])

  // Data fetch – mirrors your original logic exactly
  const fetchData = async () => {
    if (!slug) return
    setLoading(true); setError(null)
    try {
      let courseData: Course | null = null
      let modulesData: CourseModule[] = []
      let enrollmentData: Enrollment | null = null
      let realCourseId: string | null = null

      if (activeOrg?.id) {
        try {
          courseData = await coursesService.getBySlug(activeOrg.id, slug)
        } catch (err: any) {
          if (err.response?.status === 404 || err.response?.status === 403) {
            courseData = await coursesService.getPublicCourseBySlug(slug)
          } else { throw err }
        }
        realCourseId = courseData!.id
        const myEnrollments = await enrollmentsService.getMyGlobalEnrollments()
        enrollmentData = (Array.isArray(myEnrollments) ? myEnrollments : [])
          .find((e: Enrollment) => e.courseId === realCourseId) ?? null
      } else {
        courseData = await coursesService.getPublicCourseBySlug(slug)
        realCourseId = courseData.id
        modulesData = await modulesService.getPublicCourseModules(realCourseId)
        if (courseData.isEnrolled) {
          enrollmentData = { status: courseData.enrollmentStatus } as Enrollment
        }
      }

      setCourse(courseData)
      setModules(Array.isArray(modulesData) ? modulesData : [])
      setMyEnrollment(enrollmentData)
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load course')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [activeOrg?.id, slug, retryCount])

  // Enroll handlers
  const handleEnroll = async () => {
    if (!course) return
    if (!user) {
      toast({ title: 'Please login', description: 'You need to be logged in to enroll.', variant: 'destructive' })
      return
    }
    if (!course.price || course.price === 0) {
      setEnrolling(true)
      try {
        const enrollment = await coursesService.enrollInPublicCourse(course.id)
        setMyEnrollment(enrollment as Enrollment)
        toast({ title: 'Enrolled!', description: `You're now enrolled in "${course.title}".` })
        fetchData()
      } catch (err: any) {
        toast({ title: 'Enrollment failed', description: err.message, variant: 'destructive' })
      } finally { setEnrolling(false) }
      return
    }
    setConfirmOpen(true)
  }

  const handleWalletPayment = async () => {
    if (!course) return
    setEnrolling(true)
    try {
      const enrollment = await enrollmentsService.enrollWithWallet(course.id)
      setMyEnrollment(enrollment)
      toast({ title: 'Success!', description: `Enrolled in "${course.title}" using wallet.` })
      fetchData()
    } catch (err: any) {
      toast({ title: 'Payment failed', description: err.message, variant: 'destructive' })
    } finally { setEnrolling(false); setConfirmOpen(false) }
  }

  const handlePaystackPayment = async () => {
    if (!course) return
    setEnrolling(true)
    try {
      const { authorizationUrl } = await enrollmentsService.initializeCoursePayment(course.id)
      window.location.href = authorizationUrl
    } catch (err: any) {
      toast({ title: 'Payment initialization failed', description: err.message, variant: 'destructive' })
      setEnrolling(false); setConfirmOpen(false)
    }
  }

  // Derived state
  const enrollmentStatus = myEnrollment?.status
  const isEnrolled  = enrollmentStatus === EnrollmentStatus.ACTIVE || enrollmentStatus === EnrollmentStatus.COMPLETED
  const isCancelled = enrollmentStatus === EnrollmentStatus.CANCELLED
  const isFree      = !course?.price || course.price === 0
  const totalLessons  = modules.reduce((s, m) => s + (m.lessonCount ?? 0), 0)
  const totalDuration = modules.reduce((s, m) => s + (m.duration    ?? 0), 0)

  if (loading) return <LoadingSkeleton />
  if (error || !course) return <ErrorState error={error} onRetry={() => setRetryCount(c => c + 1)} />

  const enrollCardProps = {
    course, myEnrollment, isEnrolled, isCancelled, enrolling,
    totalLessons, totalDuration,
    onEnrollFree: handleEnroll,
    onOpenConfirm: () => setConfirmOpen(true),
  }

  return (
    <>
      <style>{`
        @keyframes spin    { to { transform: rotate(360deg) } }
        @keyframes fadeUp  { from { opacity:0; transform:translateY(8px) } to { opacity:1; transform:translateY(0) } }
        @keyframes pulse   { 0%,100% { opacity:1 } 50% { opacity:0.5 } }
      `}</style>

      <div style={{ minHeight: '100vh', background: 'var(--color-background-tertiary)' }}>

        {/* Sticky nav */}
        <CourseNavBar
          course={course} isEnrolled={isEnrolled} enrolling={enrolling} isFree={isFree}
          showCta={stickyCtaVisible} onEnrollFree={handleEnroll} onOpenConfirm={() => setConfirmOpen(true)}
        />

        {/* Hero */}
        <div style={{
          background: 'linear-gradient(135deg,#0f172a 0%,#1e3a5f 40%,#1e1b4b 100%)',
          position: 'relative', overflow: 'hidden',
        }}>
          <div style={{ position: 'absolute', inset: 0, opacity: 0.07,
            backgroundImage: 'radial-gradient(circle at 2px 2px,#fff 1px,transparent 1px)',
            backgroundSize: '36px 36px' }} />
          <div style={{ maxWidth: 1180, margin: '0 auto', padding: '40px 20px 48px' }}>
            <div style={{ maxWidth: 700 }}>
              {/* Breadcrumb */}
              <nav style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, marginBottom: 20 }}>
                <Link href={activeOrg?.id ? '/dashboard/e-learning/courses' : '/e-learning/courses'}
                  style={{ color: 'rgba(255,255,255,0.45)', textDecoration: 'none' }}>
                  {activeOrg?.id ? 'Courses' : 'Marketplace'}
                </Link>
                {course.categories?.[0] && <>
                  <span style={{ color: 'rgba(255,255,255,0.25)' }}>/</span>
                  <span style={{ color: 'rgba(255,255,255,0.7)' }}>{course.categories[0].name}</span>
                </>}
              </nav>

              {/* Bestseller badge */}
              {course.isFeatured && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(245,158,11,0.12)', border: '0.5px solid rgba(245,158,11,0.3)', borderRadius: 20, padding: '4px 12px', marginBottom: 14 }}>
                  <span style={{ fontSize: 11 }}>⭐</span>
                  <span style={{ fontSize: 10, fontWeight: 500, color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Bestseller</span>
                </div>
              )}

              {/* Title */}
              <h1 style={{ fontSize: 'clamp(22px,4vw,34px)', fontWeight: 700, color: '#fff', lineHeight: 1.25, margin: '0 0 12px', fontFamily: 'Georgia,serif' }}>
                {course.title}
              </h1>

              {/* Subtitle */}
              {course.subtitle && (
                <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.72)', margin: '0 0 18px', lineHeight: 1.55 }}>
                  {course.subtitle}
                </p>
              )}

              {/* Stats */}
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 20px', marginBottom: 20 }}>
                {course.averageRating && course.averageRating > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 15, fontWeight: 700, color: '#fbbf24' }}>{course.averageRating.toFixed(1)}</span>
                    <Stars rating={course.averageRating} size={13} />
                    <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>({course.totalReviews?.toLocaleString()} ratings)</span>
                  </div>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
                  <Users size={13} /> {course.currentEnrollments?.toLocaleString()} students
                </div>
                {totalLessons > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
                    <BookOpen size={13} /> {totalLessons} lessons
                  </div>
                )}
                {totalDuration > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
                    <Clock size={13} /> {fmtDuration(totalDuration)}
                  </div>
                )}
              </div>

              {/* Instructors */}
              {(course.instructors?.length ?? 0) > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)' }}>Created by</span>
                  {course.instructors.map(inst => {
                    const name = inst.user?.firstName
                      ? `${inst.user.firstName} ${inst.user.lastName ?? ''}`
                      : inst.user?.email?.split('@')[0] ?? 'Instructor'
                    const initials = (`${inst.user?.firstName?.[0] ?? ''}${inst.user?.lastName?.[0] ?? ''}`).toUpperCase() || '?'
                    return (
                      <div key={inst.id} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'rgba(59,130,246,0.4)', border: '1px solid rgba(59,130,246,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 600, color: '#bfdbfe', flexShrink: 0 }}>
                          {initials}
                        </div>
                        <span style={{ fontSize: 13, color: '#93c5fd', fontWeight: 500 }}>{name}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 1, background: 'linear-gradient(90deg,transparent,rgba(255,255,255,0.1),transparent)' }} />
        </div>

        {/* Body */}
        <div style={{ maxWidth: 1180, margin: '0 auto', padding: '32px 20px 100px' }}>
          <div style={{ display: 'flex', gap: 28, alignItems: 'flex-start' }}>

            {/* Left column */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <CourseBody
                course={course} modules={modules} isEnrolled={isEnrolled}
                totalLessons={totalLessons} totalDuration={totalDuration}
              />
            </div>

            {/* Sticky sidebar */}
            <div ref={cardRef} style={{ width: 320, flexShrink: 0, position: 'sticky', top: 68, marginTop: -200 }}>
              <CourseEnrollCard {...enrollCardProps} />
            </div>
          </div>
        </div>

        {/* Mobile sticky CTA — logged-in users only */}
        {!isEnrolled && !isCancelled && user && (
          <div style={{
            position: 'fixed', bottom: 0, left: 0, right: 0,
            background: 'var(--color-background-primary)',
            borderTop: '0.5px solid var(--color-border-tertiary)',
            padding: '12px 20px', display: 'flex', alignItems: 'center',
            justifyContent: 'space-between', gap: 14, zIndex: 30,
          }}
            className="lg:hidden"
          >
            <div>
              <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--color-text-primary)', fontFamily: 'Georgia,serif' }}>
                {isFree ? 'Free' : `₦${course.price?.toLocaleString()}`}
              </div>
              {!isFree && <div style={{ fontSize: 10, color: 'var(--color-text-tertiary)' }}>One-time payment</div>}
            </div>
            <button
              onClick={isFree ? handleEnroll : () => setConfirmOpen(true)}
              disabled={enrolling}
              style={{ flex: 1, maxWidth: 240, padding: '11px 16px', background: '#1d4ed8', color: '#fff', border: 'none', borderRadius: 'var(--border-radius-md)', fontSize: 14, fontWeight: 500, cursor: 'pointer' }}
            >
              {enrolling ? 'Enrolling…' : isFree ? 'Enroll for free' : 'Enroll now'}
            </button>
          </div>
        )}

        {/* Payment dialog */}
        <CourseEnrollConfirmDialog
          open={confirmOpen} onOpenChange={setConfirmOpen} course={course}
          enrolling={enrolling} onWalletPay={handleWalletPayment} onPaystackPay={handlePaystackPayment}
        />
      </div>
    </>
  )
}