import Link from 'next/link'
import {
  Package, ChevronRight, Clock, CheckCircle2,
  AlertCircle, RefreshCw, XCircle, ArrowUpRight,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Badge } from '@/components/system/badge'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { formatCurrency, daysUntil, timeAgo } from '@/lib/utils/projecthub'
import { cn } from '@/lib/utils/projecthub'
import type { OrderStatus } from '@/types/1projecthub'

const STATUS_CONFIG: Record<OrderStatus, { label: string; icon: React.ElementType; className: string }> = {
  PENDING:     { label: 'Awaiting payment', icon: Clock,          className: 'bg-muted text-muted-foreground border-border' },
  IN_PROGRESS: { label: 'In progress',      icon: RefreshCw,      className: 'bg-blue-50 text-blue-700 border-blue-200' },
  SUBMITTED:   { label: 'Awaiting review',  icon: Package,        className: 'bg-violet-50 text-violet-700 border-violet-200' },
  REVISION:    { label: 'Revision',         icon: RefreshCw,      className: 'bg-amber-50 text-amber-700 border-amber-200' },
  COMPLETED:   { label: 'Completed',        icon: CheckCircle2,   className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  DISPUTED:    { label: 'Disputed',         icon: AlertCircle,    className: 'bg-rose-50 text-rose-700 border-rose-200' },
  CANCELLED:   { label: 'Cancelled',        icon: XCircle,        className: 'bg-muted text-muted-foreground border-border' },
  REFUNDED:    { label: 'Refunded',         icon: RefreshCw,      className: 'bg-muted text-muted-foreground border-border' },
}

// Mock orders for the buyer dashboard
const MOCK_ORDERS = [
  {
    id: 'ord-1',
    title: 'Face Recognition Attendance System with Full BSc Writeup',
    type: 'custom' as const,
    status: 'IN_PROGRESS' as OrderStatus,
    agreedPrice: 20000,
    creatorName: 'Adewale O.',
    creatorId: 'c1',
    deadline: new Date(Date.now() + 2 * 86400000).toISOString(),
    createdAt: new Date(Date.now() - 4 * 86400000).toISOString(),
    revisionCount: 0,
    maxRevisions: 3,
    hasUnread: true,
  },
  {
    id: 'ord-2',
    title: 'HND Project Writeup: Digital Marketing',
    type: 'custom' as const,
    status: 'SUBMITTED' as OrderStatus,
    agreedPrice: 9500,
    creatorName: 'Kemi I.',
    creatorId: 'c5',
    deadline: new Date(Date.now() + 5 * 86400000).toISOString(),
    createdAt: new Date(Date.now() - 6 * 86400000).toISOString(),
    revisionCount: 0,
    maxRevisions: 3,
    hasUnread: false,
  },
  {
    id: 'ord-3',
    title: 'Hospital Appointment Booking System (PHP + MySQL)',
    type: 'store' as const,
    status: 'COMPLETED' as OrderStatus,
    agreedPrice: 12500,
    creatorName: 'Chisom U.',
    creatorId: 'c2',
    deadline: new Date(Date.now() - 10 * 86400000).toISOString(),
    createdAt: new Date(Date.now() - 20 * 86400000).toISOString(),
    revisionCount: 0,
    maxRevisions: 0,
    hasUnread: false,
  },
  {
    id: 'ord-4',
    title: 'React Native E-Commerce App',
    type: 'custom' as const,
    status: 'REVISION' as OrderStatus,
    agreedPrice: 15000,
    creatorName: 'Fatima A.',
    creatorId: 'c4',
    deadline: new Date(Date.now() + 9 * 86400000).toISOString(),
    createdAt: new Date(Date.now() - 8 * 86400000).toISOString(),
    revisionCount: 1,
    maxRevisions: 3,
    hasUnread: true,
  },
]

const STATUS_FILTERS = [
  { value: 'all',         label: 'All orders' },
  { value: 'active',      label: 'Active' },
  { value: 'SUBMITTED',   label: 'Awaiting review' },
  { value: 'COMPLETED',   label: 'Completed' },
]

interface PageProps {
  searchParams: { status?: string }
}

export default function OrdersPage({ searchParams }: PageProps) {
  const filter = searchParams.status ?? 'all'

  const filtered = MOCK_ORDERS.filter(o => {
    if (filter === 'all') return true
    if (filter === 'active') return ['PENDING', 'IN_PROGRESS', 'SUBMITTED', 'REVISION'].includes(o.status)
    return o.status === filter
  })

  const stats = {
    active: MOCK_ORDERS.filter(o => ['IN_PROGRESS', 'SUBMITTED', 'REVISION'].includes(o.status)).length,
    awaitingReview: MOCK_ORDERS.filter(o => o.status === 'SUBMITTED').length,
    completed: MOCK_ORDERS.filter(o => o.status === 'COMPLETED').length,
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">My orders</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Track and manage all your project orders</p>
        </div>
        <Button asChild>
          <Link href="/projecthub/requests/new">Post a request</Link>
        </Button>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Active orders', value: stats.active, color: 'text-blue-600' },
          { label: 'Awaiting review', value: stats.awaitingReview, color: 'text-violet-600' },
          { label: 'Completed', value: stats.completed, color: 'text-emerald-600' },
        ].map(s => (
          <div key={s.label} className="rounded-xl border bg-card p-4">
            <p className={cn('text-2xl font-bold', s.color)}>{s.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        {STATUS_FILTERS.map(f => (
          <Link
            key={f.value}
            href={f.value === 'all' ? '/projecthub/orders' : `/projecthub/orders?status=${f.value}`}
            className={cn(
              'h-7 rounded-full border px-3 text-xs font-medium transition-colors',
              filter === f.value
                ? 'bg-foreground text-background border-foreground'
                : 'bg-transparent text-muted-foreground border-border hover:border-foreground/40',
            )}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {/* Orders list */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No orders yet"
          description="Browse the marketplace to find projects, or post a custom request."
          action={
            <Button asChild variant="outline" size="sm">
              <Link href="/projecthub">Browse marketplace</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map(order => {
            const cfg = STATUS_CONFIG[order.status]
            const StatusIcon = cfg.icon
            const deadlineDays = daysUntil(order.deadline)
            const isUrgent = deadlineDays <= 2 && !['COMPLETED', 'CANCELLED', 'REFUNDED'].includes(order.status)
            const canReview = order.status === 'SUBMITTED'
            const canDownload = order.status === 'COMPLETED' && order.type === 'store'

            return (
              <Link
                key={order.id}
                href={`/projecthub/orders/${order.id}`}
                className="group flex items-start gap-4 rounded-xl border bg-card p-4 hover:border-foreground/20 hover:shadow-sm transition-all"
              >
                {/* Status icon */}
                <div className={cn(
                  'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border',
                  cfg.className,
                )}>
                  <StatusIcon className="h-4.5 w-4.5" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground leading-snug line-clamp-1 group-hover:text-primary transition-colors">
                        {order.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {order.type === 'store' ? 'Store purchase' : 'Custom order'} · {order.creatorName}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-semibold text-foreground">{formatCurrency(order.agreedPrice)}</p>
                      <span className={cn('text-[10px] font-medium border rounded-full px-2 py-0.5', cfg.className)}>
                        {cfg.label}
                      </span>
                    </div>
                  </div>

                  {/* Meta row */}
                  <div className="flex items-center gap-3 mt-2">
                    {isUrgent ? (
                      <span className="flex items-center gap-1 text-xs text-rose-600 font-medium">
                        <Clock className="h-3 w-3" />
                        {deadlineDays === 0 ? 'Due today!' : `${deadlineDays}d left — urgent`}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {['COMPLETED', 'CANCELLED', 'REFUNDED'].includes(order.status)
                          ? `Ended ${timeAgo(order.deadline)}`
                          : `${deadlineDays}d left`
                        }
                      </span>
                    )}

                    {order.maxRevisions > 0 && order.status !== 'COMPLETED' && (
                      <span className="text-xs text-muted-foreground">
                        {order.maxRevisions - order.revisionCount} revision{order.maxRevisions - order.revisionCount !== 1 ? 's' : ''} left
                      </span>
                    )}

                    {order.hasUnread && (
                      <span className="inline-flex items-center gap-1 text-xs text-primary font-medium">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                        New message
                      </span>
                    )}

                    {/* Actions */}
                    <div className="ml-auto flex items-center gap-2">
                      {canReview && (
                        <span className="text-xs font-medium text-violet-600 bg-violet-50 border border-violet-200 rounded-full px-2.5 py-0.5">
                          Review delivery →
                        </span>
                      )}
                      {canDownload && (
                        <span className="text-xs font-medium text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-0.5">
                          Download files →
                        </span>
                      )}
                      <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}