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
  Store,
  Users,
  Wallet,
  Activity,
  RefreshCw,
  ChevronRight,
} from 'lucide-react'

import { projecthubService } from '@/lib/services/projecthub.service'
import type {
  HubCreatorVerification,
  HubDispute,
  HubSettingsData,
} from '@/lib/services/projecthub.service'

import { cn } from '@/lib/utils/projecthub'
import { useProjectHubAccess } from '@/hooks/useProjectHubAccess'


interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  limit: number
  totalPages?: number
}


export default function ProjectHubAdminPage() {
  const {
    loading: accessLoading,
    isAdmin,
  } = useProjectHubAccess()

  const [verifications, setVerifications] = useState<
    PaginatedResponse<HubCreatorVerification> | null
  >(null)

  const [disputes, setDisputes] = useState<
    PaginatedResponse<HubDispute> | null
  >(null)

  const [settings, setSettings] = useState<HubSettingsData | null>(null)

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)


  const loadDashboard = async (refresh = false) => {
    try {
      setError(null)

      if (refresh) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }

      const [
        verificationResponse,
        disputeResponse,
        settingsResponse,
      ] = await Promise.all([
        projecthubService.admin.listVerifications({
          page: 1,
          limit: 5,
        }),

        projecthubService.admin.listDisputes({
          page: 1,
          limit: 5,
        }),

        projecthubService.settings.get(),
      ])

      setVerifications(
        verificationResponse as PaginatedResponse<HubCreatorVerification>,
      )

      setDisputes(
        disputeResponse as PaginatedResponse<HubDispute>,
      )

      setSettings(settingsResponse)
    } catch (err) {
      console.error('Failed to load ProjectHub admin dashboard:', err)
      setError(
        'We could not load the ProjectHub admin dashboard. Please try again.',
      )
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


  if (accessLoading) {
    return <AdminLoading />
  }


  if (!isAdmin) {
    return <AccessDenied />
  }


  const verificationCount = verifications?.total ?? 0
  const disputeCount = disputes?.total ?? 0

  const openDisputes =
    disputes?.items.filter(
      (item) =>
        item.status === 'OPEN' ||
        item.status === 'UNDER_REVIEW',
    ).length ?? 0


  const pendingVerifications =
    verifications?.items.filter(
      (item) => item.status === 'PENDING',
    ).length ?? verificationCount


  return (
    <div className="space-y-8">

      {/* =====================================================
          HEADER
      ====================================================== */}

      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">

        <div>
          {/* <div className="mb-2 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              PLATFORM ADMIN
            </span>
          </div> */}

          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            ProjectHub Admin
          </h1>

          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500">
            Monitor creator verification, resolve marketplace disputes,
            and manage ProjectHub configuration.
          </p>
        </div>


        <button
          type="button"
          onClick={() => loadDashboard(true)}
          disabled={refreshing}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            className={cn(
              'h-4 w-4',
              refreshing && 'animate-spin',
            )}
          />

          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>

      </div>


      {/* =====================================================
          ERROR
      ====================================================== */}

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />

          <div>
            <p className="font-semibold">
              Something went wrong
            </p>

            <p className="mt-1">
              {error}
            </p>
          </div>
        </div>
      )}


      {/* =====================================================
          OVERVIEW
      ====================================================== */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <AdminStatCard
          label="Pending verification"
          value={loading ? '—' : pendingVerifications}
          description="Creators awaiting review"
          icon={FileCheck2}
          href="/projecthub/admin/verifications"
          tone="blue"
        />

        <AdminStatCard
          label="Open disputes"
          value={loading ? '—' : openDisputes}
          description="Issues requiring attention"
          icon={AlertTriangle}
          href="/projecthub/admin/disputes"
          tone="amber"
        />

        <AdminStatCard
          label="Verification queue"
          value={loading ? '—' : verificationCount}
          description="Total verification records"
          icon={Users}
          href="/projecthub/admin/verifications"
          tone="emerald"
        />

        <AdminStatCard
          label="Platform settings"
          value={settings ? 'Active' : '—'}
          description="ProjectHub configuration"
          icon={Settings}
          href="/projecthub/admin/settings"
          tone="slate"
        />

      </section>


      {/* =====================================================
          ACTION CENTER
      ====================================================== */}

      <section>

        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">
            Action center
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Administrative tasks that may require your attention.
          </p>
        </div>


        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

          <ActionCard
            href="/projecthub/admin/verifications"
            icon={FileCheck2}
            title="Review creator verifications"
            description="Review submitted creator samples and approve or reject applications."
            count={pendingVerifications}
            countLabel="pending"
            tone="blue"
          />

          <ActionCard
            href="/projecthub/admin/disputes"
            icon={AlertTriangle}
            title="Handle marketplace disputes"
            description="Review buyer and creator disputes and record the appropriate resolution."
            count={openDisputes}
            countLabel="requiring attention"
            tone="amber"
          />

        </div>

      </section>


      {/* =====================================================
          TWO COLUMN AREA
      ====================================================== */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.6fr)]">


        {/* ---------------------------------------------------
            VERIFICATIONS
        ---------------------------------------------------- */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">

            <div>
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-blue-600" />

                <h2 className="text-sm font-bold text-slate-900">
                  Verification queue
                </h2>
              </div>

              <p className="mt-1 text-xs text-slate-500">
                Latest creator verification requests
              </p>
            </div>


            <Link
              href="/projecthub/admin/verifications"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

          </div>


          <div className="divide-y divide-slate-100">

            {loading ? (
              <ListSkeleton count={5} />
            ) : verifications?.items?.length ? (
              verifications.items.map((verification) => (
                <VerificationRow
                  key={verification.id}
                  verification={verification}
                />
              ))
            ) : (
              <EmptyState
                icon={CheckCircle2}
                title="No verification requests"
                description="There are no creator verification requests to review."
              />
            )}

          </div>

        </section>


        {/* ---------------------------------------------------
            SETTINGS
        ---------------------------------------------------- */}

        <section className="rounded-2xl border border-slate-200 bg-white">

          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">

            <div>
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4 text-slate-600" />

                <h2 className="text-sm font-bold text-slate-900">
                  Platform configuration
                </h2>
              </div>

              <p className="mt-1 text-xs text-slate-500">
                Current ProjectHub rules
              </p>
            </div>


            <Link
              href="/projecthub/admin/settings"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-50 hover:text-slate-700"
              aria-label="Open settings"
            >
              <ChevronRight className="h-4 w-4" />
            </Link>

          </div>


          <div className="space-y-1 p-3">

            <SettingRow
              label="Platform fee"
              value={
                settings
                  ? `${settings.platformFeePercent}%`
                  : '—'
              }
            />

            <SettingRow
              label="Verification fee"
              value={
                settings
                  ? formatCurrency(settings.verificationFee)
                  : '—'
              }
            />

            <SettingRow
              label="Auto release"
              value={
                settings
                  ? `${settings.autoReleaseAfterDays} days`
                  : '—'
              }
            />

            <SettingRow
              label="Maximum revisions"
              value={
                settings
                  ? `${settings.maxRevisions}`
                  : '—'
              }
            />

            <SettingRow
              label="Maximum bids"
              value={
                settings
                  ? `${settings.maxBidsPerRequest}`
                  : '—'
              }
            />

            <SettingRow
              label="Request expiry"
              value={
                settings
                  ? `${settings.requestExpiryDays} days`
                  : '—'
              }
            />


            <div className="mt-3 border-t border-slate-100 pt-3">

              <BooleanSetting
                label="Public store"
                enabled={settings?.allowPublicStore ?? false}
              />

              <BooleanSetting
                label="Open requests"
                enabled={settings?.allowOpenRequests ?? false}
              />

            </div>

          </div>

        </section>

      </div>


      {/* =====================================================
          DISPUTES
      ====================================================== */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">

          <div>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />

              <h2 className="text-sm font-bold text-slate-900">
                Dispute activity
              </h2>
            </div>

            <p className="mt-1 text-xs text-slate-500">
              Recent marketplace disputes
            </p>
          </div>


          <Link
            href="/projecthub/admin/disputes"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            Manage disputes
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

        </div>


        <div className="divide-y divide-slate-100">

          {loading ? (
            <ListSkeleton count={5} />
          ) : disputes?.items?.length ? (
            disputes.items.map((dispute) => (
              <DisputeRow
                key={dispute.id}
                dispute={dispute}
              />
            ))
          ) : (
            <EmptyState
              icon={CheckCircle2}
              title="No disputes"
              description="There are currently no disputes to review."
            />
          )}

        </div>

      </section>


      {/* =====================================================
          SYSTEM STATUS
      ====================================================== */}

      <section className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5">

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-center gap-3">

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50">
              <Activity className="h-5 w-5 text-emerald-600" />
            </div>

            <div>
              <p className="text-sm font-bold text-slate-900">
                ProjectHub operational
              </p>

              <p className="text-xs text-slate-500">
                Administrative services are responding normally.
              </p>
            </div>

          </div>


          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">

            <span className="h-2 w-2 rounded-full bg-emerald-500" />

            Operational

          </div>

        </div>

      </section>

    </div>
  )
}


/* ============================================================
   STAT CARD
============================================================ */

function AdminStatCard({
  label,
  value,
  description,
  icon: Icon,
  href,
  tone,
}: {
  label: string
  value: string | number
  description: string
  icon: React.ElementType
  href: string
  tone: 'blue' | 'emerald' | 'amber' | 'slate'
}) {
  const tones = {
    blue: {
      icon: 'bg-blue-50 text-blue-600',
      value: 'text-blue-700',
    },
    emerald: {
      icon: 'bg-emerald-50 text-emerald-600',
      value: 'text-emerald-700',
    },
    amber: {
      icon: 'bg-amber-50 text-amber-600',
      value: 'text-amber-700',
    },
    slate: {
      icon: 'bg-slate-100 text-slate-600',
      value: 'text-slate-800',
    },
  }

  const styles = tones[tone]

  return (
    <Link
      href={href}
      className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm"
    >

      <div className="flex items-start justify-between">

        <div
          className={cn(
            'flex h-10 w-10 items-center justify-center rounded-xl',
            styles.icon,
          )}
        >
          <Icon className="h-5 w-5" />
        </div>

        <ArrowRight
          className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500"
        />

      </div>


      <div className="mt-5">

        <p className="text-xs font-semibold text-slate-500">
          {label}
        </p>

        <p
          className={cn(
            'mt-1 text-2xl font-bold tracking-tight',
            styles.value,
          )}
        >
          {value}
        </p>

        <p className="mt-1 text-xs text-slate-400">
          {description}
        </p>

      </div>

    </Link>
  )
}


/* ============================================================
   ACTION CARD
============================================================ */

function ActionCard({
  href,
  icon: Icon,
  title,
  description,
  count,
  countLabel,
  tone,
}: {
  href: string
  icon: React.ElementType
  title: string
  description: string
  count: number
  countLabel: string
  tone: 'blue' | 'amber'
}) {
  const isBlue = tone === 'blue'

  return (
    <Link
      href={href}
      className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-slate-300 hover:shadow-sm"
    >

      <div className="flex gap-4">

        <div
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
            isBlue
              ? 'bg-blue-50 text-blue-600'
              : 'bg-amber-50 text-amber-600',
          )}
        >
          <Icon className="h-5 w-5" />
        </div>


        <div className="min-w-0 flex-1">

          <div className="flex items-start justify-between gap-3">

            <h3 className="text-sm font-bold text-slate-900">
              {title}
            </h3>

            <ArrowRight
              className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-600"
            />

          </div>

          <p className="mt-1.5 text-xs leading-5 text-slate-500">
            {description}
          </p>

          <div className="mt-3">

            <span
              className={cn(
                'inline-flex rounded-full px-2 py-1 text-[10px] font-bold',
                isBlue
                  ? 'bg-blue-50 text-blue-700'
                  : 'bg-amber-50 text-amber-700',
              )}
            >
              {count} {countLabel}
            </span>

          </div>

        </div>

      </div>

    </Link>
  )
}


/* ============================================================
   VERIFICATION ROW
============================================================ */

function VerificationRow({
  verification,
}: {
  verification: HubCreatorVerification
}) {
  const status = verification.status

  return (
    <Link
      href="/projecthub/admin/verifications"
      className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50"
    >

      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
        <ShieldCheck className="h-4 w-4" />
      </div>


      <div className="min-w-0 flex-1">

        <div className="flex items-center gap-2">

          <p className="truncate text-sm font-semibold text-slate-800">
            Creator verification
          </p>

          <StatusBadge status={status} />

        </div>

        <p className="mt-1 text-xs text-slate-400">
          Creator ID: {verification.creatorId}
        </p>

      </div>


      <div className="hidden items-center gap-1 text-xs text-slate-400 sm:flex">
        <Clock3 className="h-3.5 w-3.5" />
        {formatDate(verification.id)}
      </div>


      <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />

    </Link>
  )
}


/* ============================================================
   DISPUTE ROW
============================================================ */

function DisputeRow({
  dispute,
}: {
  dispute: HubDispute
}) {
  return (
    <Link
      href="/projecthub/admin/disputes"
      className="flex items-center gap-4 px-5 py-4 transition hover:bg-slate-50"
    >

      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
        <AlertTriangle className="h-4 w-4" />
      </div>


      <div className="min-w-0 flex-1">

        <div className="flex items-center gap-2">

          <p className="truncate text-sm font-semibold text-slate-800">
            {dispute.reason || 'Marketplace dispute'}
          </p>

          <StatusBadge status={dispute.status} />

        </div>

        <p className="mt-1 truncate text-xs text-slate-400">
          Order: {dispute.orderId}
        </p>

      </div>


      <div className="hidden text-xs text-slate-400 sm:block">
        {formatDate(dispute.createdAt)}
      </div>


      <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />

    </Link>
  )
}


/* ============================================================
   STATUS BADGE
============================================================ */

function StatusBadge({
  status,
}: {
  status: string
}) {
  const normalized = status.toUpperCase()

  const styles: Record<string, string> = {
    PENDING: 'bg-amber-50 text-amber-700',
    OPEN: 'bg-amber-50 text-amber-700',
    UNDER_REVIEW: 'bg-blue-50 text-blue-700',
    APPROVED: 'bg-emerald-50 text-emerald-700',
    REJECTED: 'bg-red-50 text-red-700',
    RESOLVED: 'bg-emerald-50 text-emerald-700',
    CLOSED: 'bg-slate-100 text-slate-600',
  }

  return (
    <span
      className={cn(
        'rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide',
        styles[normalized] || 'bg-slate-100 text-slate-600',
      )}
    >
      {normalized.replaceAll('_', ' ')}
    </span>
  )
}


/* ============================================================
   SETTINGS ROWS
============================================================ */

function SettingRow({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg px-3 py-2.5 hover:bg-slate-50">

      <span className="text-xs text-slate-500">
        {label}
      </span>

      <span className="text-xs font-bold text-slate-800">
        {value}
      </span>

    </div>
  )
}


function BooleanSetting({
  label,
  enabled,
}: {
  label: string
  enabled: boolean
}) {
  return (
    <div className="flex items-center justify-between px-3 py-2.5">

      <span className="text-xs text-slate-500">
        {label}
      </span>

      <span
        className={cn(
          'inline-flex items-center gap-1.5 text-xs font-bold',
          enabled
            ? 'text-emerald-600'
            : 'text-slate-400',
        )}
      >
        <span
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            enabled
              ? 'bg-emerald-500'
              : 'bg-slate-300',
          )}
        />

        {enabled ? 'Enabled' : 'Disabled'}
      </span>

    </div>
  )
}


/* ============================================================
   EMPTY STATE
============================================================ */

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType
  title: string
  description: string
}) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-12 text-center">

      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <Icon className="h-5 w-5" />
      </div>

      <p className="mt-3 text-sm font-semibold text-slate-700">
        {title}
      </p>

      <p className="mt-1 max-w-sm text-xs text-slate-400">
        {description}
      </p>

    </div>
  )
}


/* ============================================================
   LOADING
============================================================ */

function AdminLoading() {
  return (
    <div className="space-y-6 animate-pulse">

      <div>
        <div className="h-3 w-28 rounded bg-slate-200" />
        <div className="mt-3 h-8 w-64 rounded bg-slate-200" />
        <div className="mt-2 h-4 w-96 max-w-full rounded bg-slate-100" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-36 rounded-2xl border border-slate-200 bg-white"
          />
        ))}
      </div>

      <div className="h-72 rounded-2xl border border-slate-200 bg-white" />

    </div>
  )
}


/* ============================================================
   ACCESS DENIED
============================================================ */

function AccessDenied() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">

      <div className="max-w-md text-center">

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <ShieldCheck className="h-7 w-7" />
        </div>

        <h1 className="mt-5 text-xl font-bold text-slate-900">
          Admin access required
        </h1>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          You don't have permission to access the ProjectHub
          administration area.
        </p>

        <Link
          href="/projecthub"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Return to ProjectHub
          <ArrowRight className="h-4 w-4" />
        </Link>

      </div>

    </div>
  )
}


/* ============================================================
   LIST SKELETON
============================================================ */

function ListSkeleton({
  count,
}: {
  count: number
}) {
  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="flex animate-pulse items-center gap-4 px-5 py-4"
        >
          <div className="h-9 w-9 rounded-lg bg-slate-100" />

          <div className="flex-1">
            <div className="h-3 w-40 rounded bg-slate-100" />
            <div className="mt-2 h-2.5 w-24 rounded bg-slate-50" />
          </div>

          <div className="h-3 w-16 rounded bg-slate-100" />
        </div>
      ))}
    </>
  )
}


/* ============================================================
   HELPERS
============================================================ */

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(value)
}


function formatDate(value: string) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return '—'
  }

  return date.toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}