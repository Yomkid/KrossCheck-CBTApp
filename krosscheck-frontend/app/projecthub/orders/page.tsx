// /src/app/projecthub/orders/page.tsx
'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Package, ChevronRight, Clock, CheckCircle2,
  AlertCircle, RefreshCw, XCircle, ArrowUpRight,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Badge } from '@/components/system/badge'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { formatCurrency, daysUntil, timeAgo, cn } from '@/lib/utils/projecthub'
import { projecthubService } from '@/lib/services/projecthub.service'
import { useAuth } from '@/contexts/AuthContext'
import type { OrderStatus, HubOrder } from '@/lib/services/projecthub.service'
import { useAuthGuard } from '@/hooks/useAuthGuard'

const STATUS_CONFIG: Record<OrderStatus, { label: string; icon: React.ElementType; className: string }> = {
  PENDING: { label: 'Awaiting payment', icon: Clock, className: 'bg-muted text-muted-foreground border-border' },
  IN_PROGRESS: { label: 'In progress', icon: RefreshCw, className: 'bg-blue-50 text-blue-700 border-blue-200' },
  SUBMITTED: { label: 'Awaiting review', icon: Package, className: 'bg-violet-50 text-violet-700 border-violet-200' },
  REVISION: { label: 'Revision', icon: RefreshCw, className: 'bg-amber-50 text-amber-700 border-amber-200' },
  COMPLETED: { label: 'Completed', icon: CheckCircle2, className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  DISPUTED: { label: 'Disputed', icon: AlertCircle, className: 'bg-rose-50 text-rose-700 border-rose-200' },
  CANCELLED: { label: 'Cancelled', icon: XCircle, className: 'bg-muted text-muted-foreground border-border' },
  REFUNDED: { label: 'Refunded', icon: RefreshCw, className: 'bg-muted text-muted-foreground border-border' },
}

const ACTIVE_STATUSES: OrderStatus[] = ['PENDING', 'IN_PROGRESS', 'SUBMITTED', 'REVISION']

const STATUS_FILTERS = [
  { value: 'all', label: 'All orders' },
  { value: 'active', label: 'Active' },
  { value: 'SUBMITTED', label: 'Awaiting review' },
  { value: 'COMPLETED', label: 'Completed' },
]

// Helper to check if order needs action
function needsAction(order: HubOrder): boolean {
  return order.status === 'SUBMITTED' || order.status === 'REVISION'
}

export default function OrdersPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, isLoading } = useAuth()
  const { isAuthenticated } = useAuthGuard()
  const filter = searchParams.get('status') ?? 'all'
  const role = searchParams.get('role') as 'buyer' | 'creator' | undefined

  // State
  const [orders, setOrders] = useState<HubOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState({ active: 0, awaitingReview: 0, completed: 0 })

  // Check authentication
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login?redirect=/projecthub/orders')
    }
  }, [isAuthenticated, isLoading, router])

  // Load orders
  useEffect(() => {
    if (!isAuthenticated) return

    const fetchOrders = async () => {
      try {
        setLoading(true)
        setError(null)

        const response = await projecthubService.orders.list({
          status: filter === 'all' || filter === 'active' ? undefined : filter,
          role: role,
          page: 1,
          limit: 50,
        })

        let items = response.items.map(order => ({
          ...order,
          project: order.project ? { ...order.project } : order.project,
        }))

        // Filter for active if needed
        if (filter === 'active') {
          items = items.filter(o => ACTIVE_STATUSES.includes(o.status))
        }

        setOrders(items)

        // Calculate stats
        const active = items.filter(o => ACTIVE_STATUSES.includes(o.status)).length
        const awaitingReview = items.filter(o => o.status === 'SUBMITTED').length
        const completed = items.filter(o => o.status === 'COMPLETED').length

        setStats({ active, awaitingReview, completed })

      } catch (err: any) {
        console.error('Failed to fetch orders:', err)
        setError(err.response?.data?.message || 'Failed to load orders')
      } finally {
        setLoading(false)
      }
    }

    fetchOrders()
  }, [isAuthenticated, filter, role])

  // Show loading state
  if (isLoading || loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading orders...</p>
        </div>
      </div>
    )
  }

  // Redirect if not authenticated
  if (!isAuthenticated) {
    return null
  }

  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-2">Failed to load orders</h2>
        <p className="text-sm text-muted-foreground mb-4">{error}</p>
        <Button onClick={() => window.location.reload()}>Try again</Button>
      </div>
    )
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
        {/* Role filter (optional) */}
        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/projecthub/orders"
            className={cn(
              'h-7 rounded-full border px-3 text-xs font-medium transition-colors',
              !role
                ? 'bg-foreground text-background border-foreground'
                : 'bg-transparent text-muted-foreground border-border hover:border-foreground/40',
            )}
          >
            All roles
          </Link>
          <Link
            href="/projecthub/orders?role=buyer"
            className={cn(
              'h-7 rounded-full border px-3 text-xs font-medium transition-colors',
              role === 'buyer'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-transparent text-muted-foreground border-border hover:border-foreground/40',
            )}
          >
            As buyer
          </Link>
          <Link
            href="/projecthub/orders?role=creator"
            className={cn(
              'h-7 rounded-full border px-3 text-xs font-medium transition-colors',
              role === 'creator'
                ? 'bg-foreground text-background border-foreground'
                : 'bg-transparent text-muted-foreground border-border hover:border-foreground/40',
            )}
          >
            As creator
          </Link>
        </div>
      </div>

      {/* Orders list */}
      {orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No orders yet"
          description={
            filter === 'active'
              ? "You don't have any active orders at the moment."
              : "Browse the marketplace to find projects, or post a custom request."
          }
          action={
            <Button asChild variant="outline" size="sm">
              <Link href="/projecthub">Browse marketplace</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {orders.map(order => {
            const cfg = STATUS_CONFIG[order.status]
            const StatusIcon = cfg.icon
            const deadlineDays = order.deadline ? daysUntil(order.deadline) : 0
            const isUrgent = deadlineDays <= 2 && !['COMPLETED', 'CANCELLED', 'REFUNDED'].includes(order.status)
            const canReview = order.status === 'SUBMITTED'
            const canDownload = order.status === 'COMPLETED' && order.projectId
            const hasUnread = false // Would need message unread status

            // Get order title
            const title = order.project?.title || order.request?.title || `Order ${order.id.slice(0, 8)}`
            const orderType = order.projectId ? 'Store purchase' : 'Custom order'
            const creatorName = order.creatorId ? `Creator ${order.creatorId.slice(0, 6)}` : 'Unknown'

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
                        {title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {orderType} · {creatorName}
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
                    {order.deadline && isUrgent ? (
                      <span className="flex items-center gap-1 text-xs text-rose-600 font-medium">
                        <Clock className="h-3 w-3" />
                        {deadlineDays === 0 ? 'Due today!' : `${deadlineDays}d left — urgent`}
                      </span>
                    ) : order.deadline ? (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {['COMPLETED', 'CANCELLED', 'REFUNDED'].includes(order.status)
                          ? `Ended ${timeAgo(order.deadline)}`
                          : `${deadlineDays}d left`
                        }
                      </span>
                    ) : null}

                    {order.maxRevisions > 0 && order.status !== 'COMPLETED' && (
                      <span className="text-xs text-muted-foreground">
                        {order.maxRevisions - order.revisionCount} revision{order.maxRevisions - order.revisionCount !== 1 ? 's' : ''} left
                      </span>
                    )}

                    {hasUnread && (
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