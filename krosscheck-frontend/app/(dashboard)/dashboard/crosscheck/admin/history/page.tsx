'use client'

import { useState } from 'react'
import { format, formatDistanceToNow } from 'date-fns'
import { useAdminHistory  } from '@/hooks/use-crosscheck'
import { SplitShell, RowList, Row, EligBadge, StatGrid, EmptyState, Pagination } from '../ui'

export default function HistoryPage() {
  const [page,   setPage]   = useState(1)
  const [status, setStatus] = useState('')
  const [selected, setSelected] = useState<any>(null)

  const { data, loading } = useAdminHistory ({ page, limit: 20 })

  const filtered = status
    ? data?.items.filter(i => i.eligibilityStatus === status)
    : data?.items

  const eligible    = data?.items.filter(i => i.eligibilityStatus === 'eligible').length ?? 0
  const partial     = data?.items.filter(i => i.eligibilityStatus === 'partial').length ?? 0
  const notEligible = data?.items.filter(i => i.eligibilityStatus === 'not_eligible').length ?? 0

  return (
    <SplitShell
      title="Crosscheck History"
      sub="All eligibility checks performed across the platform."
      breadcrumbs={[{ label: 'Admin', href: '/dashboard/crosscheck/admin' }, { label: 'History' }]}
      leftHeader={
        <div className="flex flex-col gap-2">
          <select
            value={status} onChange={e => setStatus(e.target.value)}
            className="h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none appearance-none w-full"
          >
            <option value="">All statuses</option>
            <option value="eligible">Eligible</option>
            <option value="partial">Partial</option>
            <option value="not_eligible">Not eligible</option>
          </select>
        </div>
      }
      left={
        loading
          ? <div className="p-4 text-[12px] text-stone-400">Loading…</div>
          : !filtered?.length
          ? <EmptyState icon="📋" message="No crosscheck history found." />
          : <RowList>
              {filtered.map(item => (
                <Row
                  key={item.id}
                  onClick={() => setSelected(item)}
                  selected={selected?.id === item.id}
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-medium text-stone-900 truncate">
                      {item.course?.name ?? 'Unknown Course'}
                    </div>
                    <div className="text-[11px] text-stone-500 mt-0.5 truncate">
                      {item.school?.name ?? 'No school'} · {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                    </div>
                  </div>
                  <EligBadge status={item.eligibilityStatus} />
                </Row>
              ))}
            </RowList>
      }
      rightHeader={
        selected
          ? <>
              <span className="text-[12px] font-semibold uppercase tracking-widest text-stone-500">Detail</span>
              <EligBadge status={selected.eligibilityStatus} />
            </>
          : <span className="text-[12px] font-semibold uppercase tracking-widest text-stone-500">Overview</span>
      }
      right={
        !selected
          ? <div className="flex flex-col gap-5">
              <StatGrid cells={[
                { label: 'Eligible',     val: eligible,    color: 'text-green-700' },
                { label: 'Partial',      val: partial,     color: 'text-amber-700' },
                { label: 'Not eligible', val: notEligible, color: 'text-red-700' },
              ]} />
              <EmptyState icon="←" message="Select a record to view details." />
            </div>
          : <div className="flex flex-col gap-4">
              {/* Status hero */}
              <div className={`px-4 py-4 border rounded-sm flex items-center gap-3 ${
                selected.eligibilityStatus === 'eligible'
                  ? 'border-green-200 bg-green-50'
                  : selected.eligibilityStatus === 'partial'
                  ? 'border-amber-200 bg-amber-50'
                  : 'border-red-200 bg-red-50'
              }`}>
                <span className={`w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-bold ${
                  selected.eligibilityStatus === 'eligible' ? 'bg-green-700 text-white'
                  : selected.eligibilityStatus === 'partial' ? 'bg-amber-700 text-white'
                  : 'bg-red-700 text-white'
                }`}>
                  {selected.eligibilityStatus === 'eligible' ? '✓' : selected.eligibilityStatus === 'partial' ? '~' : '✗'}
                </span>
                <div>
                  <div className="text-[14px] font-medium text-stone-900">
                    {selected.eligibilityStatus === 'eligible' ? 'Eligible'
                      : selected.eligibilityStatus === 'partial' ? 'Partially eligible'
                      : 'Not eligible'}
                  </div>
                  <div className="text-[12px] text-stone-500">{format(new Date(selected.createdAt), 'PPP p')}</div>
                </div>
              </div>

              {/* Info */}
              <div className="bg-white border border-stone-200 rounded-sm overflow-hidden divide-y divide-stone-100">
                {[
                  { label: 'Course',     val: selected.course?.name ?? '—' },
                  { label: 'Category',   val: selected.course?.category ?? '—' },
                  { label: 'School',     val: selected.school?.name ?? 'No school' },
                  { label: 'Cutoff',     val: selected.finalCutoff ?? '—' },
                  { label: 'Date',       val: format(new Date(selected.createdAt), 'PPP') },
                ].map(row => (
                  <div key={row.label} className="flex items-center justify-between px-4 py-2.5">
                    <span className="text-[11px] text-stone-500">{row.label}</span>
                    <span className="text-[13px] font-medium text-stone-900">{row.val}</span>
                  </div>
                ))}
              </div>

              {/* Fail reasons */}
              {selected.failReasons?.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Fail reasons</div>
                  {selected.failReasons.map((r: any) => (
                    <div key={r.id} className="px-3 py-2.5 border border-red-200 bg-red-50 rounded-sm">
                      <div className="text-[11px] font-bold text-red-700 uppercase mb-0.5">{r.reasonType}</div>
                      <div className="text-[12px] text-red-700 leading-relaxed">{r.message}</div>
                    </div>
                  ))}
                </div>
              )}

              {selected.eligibilityStatus === 'eligible' && (
                <div className="px-4 py-3 border border-green-200 bg-green-50 rounded-sm">
                  <div className="text-[13px] font-medium text-green-800 mb-0.5">All checks passed</div>
                  <div className="text-[12px] text-green-700">O'Level, JAMB subjects, and cutoff score all met.</div>
                </div>
              )}
            </div>
      }
    />
  )
}