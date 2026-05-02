// app/dashboard/crosscheck/history/page.tsx

'use client'

import { useState } from 'react'
import Link from 'next/link'
import { 
  Clock, CheckCircle2, AlertTriangle, XCircle, 
  ArrowRight, Plus, Search, RefreshCw, Calendar,
  GraduationCap, Building2, TrendingUp
} from 'lucide-react'
import { useAdminHistory } from '@/hooks/use-crosscheck'
import type { EligibilityStatus, CrosscheckRequest } from '@/lib/services/crosscheck.service'

// ── Status configuration ──────────────────────────────────────
const STATUS_CONFIG: Record<EligibilityStatus, { icon: any; label: string; color: string; bg: string }> = {
  eligible: {
    icon: CheckCircle2,
    label: 'Eligible',
    color: 'text-green-700',
    bg: 'bg-green-50 border-green-200',
  },
  partial: {
    icon: AlertTriangle,
    label: 'Partial',
    color: 'text-amber-700',
    bg: 'bg-amber-50 border-amber-200',
  },
  not_eligible: {
    icon: XCircle,
    label: 'Not Eligible',
    color: 'text-red-700',
    bg: 'bg-red-50 border-red-200',
  },
}

// ─── History Card Component ───────────────────────────────────
function HistoryCard({ item }: { item: CrosscheckRequest }) {
  const status = item.eligibilityStatus as EligibilityStatus
  const cfg = STATUS_CONFIG[status]

  return (
    <Link href={`/dashboard/crosscheck/result/${item.id}`}>
      <div className="group bg-white border border-stone-200 rounded-sm hover:border-stone-300 hover:shadow-sm transition-all cursor-pointer">
        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            {/* Left content */}
            <div className="flex-1 min-w-0 space-y-2">
              {/* Course */}
              <div className="flex items-center gap-2 flex-wrap">
                <GraduationCap size={14} className="text-stone-400 shrink-0" />
                <span className="text-[13px] font-medium text-stone-900 truncate">
                  {item.course?.name ?? 'Unknown Course'}
                </span>
                {item.course?.category && (
                  <span className="text-[10px] px-1.5 py-0.5 bg-stone-100 text-stone-500 rounded-sm">
                    {item.course.category}
                  </span>
                )}
              </div>

              {/* School */}
              <div className="flex items-center gap-2">
                <Building2 size={13} className="text-stone-400 shrink-0" />
                <span className="text-[12px] text-stone-500 truncate">
                  {item.school?.name ?? 'General cutoffs'}
                </span>
              </div>

              {/* Meta info */}
              <div className="flex items-center gap-3">
                {item.finalCutoff !== null && (
                  <div className="flex items-center gap-1">
                    <TrendingUp size={11} className="text-stone-400" />
                    <span className="text-[11px] text-stone-500">
                      Cutoff: <span className="text-stone-700 font-medium">{item.finalCutoff}</span>
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <Calendar size={11} className="text-stone-400" />
                  <span className="text-[11px] text-stone-500">
                    {new Date(item.createdAt).toLocaleDateString('en-NG', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              </div>
            </div>

            {/* Right - Status badge */}
            <div className="shrink-0 flex items-center gap-3">
              <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-sm border ${cfg.bg}`}>
                <cfg.icon size={12} className={cfg.color} />
                <span className={`text-[11px] font-medium ${cfg.color}`}>{cfg.label}</span>
              </div>
              <ArrowRight size={14} className="text-stone-300 group-hover:text-stone-400 transition-colors" />
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}

// ─── Empty State Component ────────────────────────────────────
function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-12 h-12 border border-stone-200 rounded-sm flex items-center justify-center mb-4">
        <Clock size={22} className="text-stone-300" />
      </div>
      <h3 className="text-[14px] font-medium text-stone-900 mb-1">No checks yet</h3>
      <p className="text-[12px] text-stone-400 max-w-[220px]">
        You haven't run any eligibility checks. Start now to see if you qualify.
      </p>
      <Link
        href="/dashboard/crosscheck/check"
        className="inline-flex items-center gap-1.5 mt-5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-medium rounded-sm transition-colors"
      >
        <Plus size={12} />
        Start your first check
      </Link>
    </div>
  )
}

// ─── Loading Skeleton ─────────────────────────────────────────
function LoadingSkeleton() {
  return (
    <div className="space-y-2.5">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="bg-white border border-stone-200 rounded-sm p-4">
          <div className="flex items-start justify-between">
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-stone-100 rounded-sm w-48 animate-pulse" />
              <div className="h-3.5 bg-stone-100 rounded-sm w-36 animate-pulse" />
              <div className="flex gap-3">
                <div className="h-3 bg-stone-100 rounded-sm w-24 animate-pulse" />
                <div className="h-3 bg-stone-100 rounded-sm w-28 animate-pulse" />
              </div>
            </div>
            <div className="h-6 w-20 bg-stone-100 rounded-sm animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────
export default function UserHistoryPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [page, setPage] = useState(1)

  const { data, loading, refetch } = useAdminHistory({
    search: search || undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    page,
    limit: 10,
  })

  const items = data?.items ?? []
  const total = data?.pagination.total ?? 0
  const pages = data?.pagination.pages ?? 1

  // Stats
  const eligibleCount = items.filter(i => i.eligibilityStatus === 'eligible').length
  const partialCount = items.filter(i => i.eligibilityStatus === 'partial').length
  const notEligibleCount = items.filter(i => i.eligibilityStatus === 'not_eligible').length

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value)
    setPage(1)
  }

  const handleStatusChange = (value: string) => {
    setStatusFilter(value)
    setPage(1)
  }

  return (
    <div className="min-h-screen bg-stone-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-1">
            <h1 className="text-[18px] font-semibold text-stone-900">History</h1>
            <Link
              href="/dashboard/crosscheck/check"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-medium rounded-sm transition-colors"
            >
              <Plus size={12} />
              New Check
            </Link>
          </div>
          <p className="text-[12px] text-stone-500">View all your past eligibility checks</p>
        </div>

        {/* Quick Stats */}
        {!loading && items.length > 0 && (
          <div className="grid grid-cols-3 gap-2 mb-5">
            <div className="bg-white border border-stone-200 rounded-sm p-2.5 text-center">
              <div className="text-[18px] font-semibold text-green-700">{eligibleCount}</div>
              <div className="text-[10px] text-stone-500 uppercase tracking-wide">Eligible</div>
            </div>
            <div className="bg-white border border-stone-200 rounded-sm p-2.5 text-center">
              <div className="text-[18px] font-semibold text-amber-700">{partialCount}</div>
              <div className="text-[10px] text-stone-500 uppercase tracking-wide">Partial</div>
            </div>
            <div className="bg-white border border-stone-200 rounded-sm p-2.5 text-center">
              <div className="text-[18px] font-semibold text-red-700">{notEligibleCount}</div>
              <div className="text-[10px] text-stone-500 uppercase tracking-wide">Not Eligible</div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex gap-2 mb-5">
          <div className="flex-1 relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="Search course or school..."
              value={search}
              onChange={handleSearch}
              className="w-full h-9 border border-stone-200 rounded-sm pl-9 pr-3 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors placeholder:text-stone-400"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="h-9 px-3 border border-stone-200 rounded-sm text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors"
          >
            <option value="all">All status</option>
            <option value="eligible">Eligible</option>
            <option value="partial">Partial</option>
            <option value="not_eligible">Not eligible</option>
          </select>
          <button
            onClick={() => refetch()}
            className="h-9 w-9 border border-stone-200 rounded-sm flex items-center justify-center text-stone-500 hover:border-stone-400 hover:text-stone-700 transition-colors"
          >
            <RefreshCw size={14} />
          </button>
        </div>

        {/* Results */}
        {loading ? (
          <LoadingSkeleton />
        ) : items.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="space-y-2.5">
            {items.map((item) => (
              <HistoryCard key={item.id} item={item} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {pages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-6">
            <button
              onClick={() => setPage(p => p - 1)}
              disabled={page === 1}
              className="px-3 py-1.5 border border-stone-200 rounded-sm text-[12px] text-stone-600 hover:border-stone-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            <span className="text-[12px] text-stone-500 px-2">
              Page {page} of {pages}
            </span>
            <button
              onClick={() => setPage(p => p + 1)}
              disabled={page === pages}
              className="px-3 py-1.5 border border-stone-200 rounded-sm text-[12px] text-stone-600 hover:border-stone-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        )}

        {/* Total count */}
        {!loading && total > 0 && (
          <p className="text-center text-[11px] text-stone-400 mt-5">
            {total} check{total !== 1 ? 's' : ''} total
          </p>
        )}
      </div>
    </div>
  )
}