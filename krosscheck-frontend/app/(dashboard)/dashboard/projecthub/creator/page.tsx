// /src/app/projecthub/dashboard/page.tsx
'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  TrendingUp, Package, Gavel, Layers, BadgeCheck,
  AlertTriangle, ChevronRight, ArrowUpRight, Clock,
  CheckCircle2, RefreshCw, Star, Loader2,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Separator } from '@/components/system/separator'
import { CreatorAvatar } from '@/components/projecthub/CreatorAvatar'
import { StarRating } from '@/components/projecthub/StarRating'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { formatCurrency, daysUntil, timeAgo, cn } from '@/lib/utils/projecthub'
import { projecthubService } from '@/lib/services/projecthub.service'
import { useAuth } from '@/contexts/AuthContext'
import { useAuthGuard } from '@/hooks/useAuthGuard'
import type { HubOrder, HubBid, HubProject } from '@/lib/services/projecthub.service'

const ORDER_STATUS_CFG: Record<string, { label: string; className: string; icon: React.ElementType }> = {
  PENDING:     { label: 'Pending',          className: 'bg-muted text-muted-foreground border-border', icon: Clock },
  IN_PROGRESS: { label: 'In progress',      className: 'bg-blue-50 text-blue-700 border-blue-200',     icon: RefreshCw },
  SUBMITTED:   { label: 'Awaiting review',  className: 'bg-violet-50 text-violet-700 border-violet-200', icon: Package },
  REVISION:    { label: 'Revision',         className: 'bg-amber-50 text-amber-700 border-amber-200',   icon: RefreshCw },
  COMPLETED:   { label: 'Completed',        className: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
  DISPUTED:    { label: 'Disputed',         className: 'bg-rose-50 text-rose-700 border-rose-200',     icon: AlertTriangle },
  CANCELLED:   { label: 'Cancelled',        className: 'bg-muted text-muted-foreground border-border', icon: Clock },
  REFUNDED:    { label: 'Refunded',         className: 'bg-muted text-muted-foreground border-border', icon: Clock },
}

export default function CreatorDashboardPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const { isAuthenticated } = useAuthGuard()
  
  // State
  const [dashboard, setDashboard] = useState<any>(null)
  const [orders, setOrders] = useState<HubOrder[]>([])
  const [listings, setListings] = useState<HubProject[]>([])
  const [bids, setBids] = useState<HubBid[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Check authentication
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login?redirect=/projecthub/dashboard')
    }
  }, [isAuthenticated, isLoading, router])

  // Load dashboard data
  useEffect(() => {
    if (!isAuthenticated) return

    const fetchDashboard = async () => {
      try {
        setLoading(true)
        setError(null)

        // Get dashboard stats
        const stats = await projecthubService.dashboard.creator()
        setDashboard(stats)

        // Get active orders (as creator)
        const ordersData = await projecthubService.orders.list({
          role: 'creator',
          limit: 10,
        })
        const filteredOrders = ordersData.items
          .filter(o => ['IN_PROGRESS', 'SUBMITTED', 'REVISION'].includes(o.status))
          .map(o => ({
            ...o,
            project: o.project
              ? { ...o.project, slug: (o.project as any).slug ?? '' }
              : o.project,
          })) as HubOrder[]
        setOrders(filteredOrders)

        // Get user's listings
        const listingsData = await projecthubService.projects.getMine()
        setListings(listingsData)

        // Get pending bids (from requests feed - you'd need a dedicated endpoint)
        // For now, we'll use the feed and filter
        const feedData = await projecthubService.requests.feed({
          limit: 20,
        })
        // This is a simplified version - you'd need the actual user's bids
        // In a real implementation, you'd have a /bids/mine endpoint
        setBids([])

      } catch (err: any) {
        console.error('Failed to fetch dashboard:', err)
        setError(err.response?.data?.message || 'Failed to load dashboard')
      } finally {
        setLoading(false)
      }
    }

    fetchDashboard()
  }, [isAuthenticated])

  // Loading state
  if (isLoading || loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  // Not authenticated
  if (!isAuthenticated) {
    return null
  }

  // Error state
  if (error || !dashboard) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <AlertTriangle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-2">Failed to load dashboard</h2>
        <p className="text-sm text-muted-foreground mb-4">{error || 'Unable to load your dashboard.'}</p>
        <Button onClick={() => window.location.reload()}>Try again</Button>
      </div>
    )
  }

  const stats = dashboard.stats
  const creatorAvatarUser = user ? { ...user, avatar: user.avatar ?? null } : null

  // Filter active orders
  const activeOrders = orders.slice(0, 4)

  // Filter published listings
  const publishedListings = listings.filter(l => l.status === 'PUBLISHED').slice(0, 4)
  const draftListings = listings.filter(l => l.status === 'DRAFT').slice(0, 4)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <CreatorAvatar 
            user={creatorAvatarUser} 
            creatorId={user?.id || ''} 
            isVerified={stats.isVerified} 
            size="lg" 
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-foreground">
                {user?.firstName} {user?.lastName}
              </h1>
              {stats.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                  <BadgeCheck className="h-3 w-3" /> Verified creator
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <StarRating rating={stats.averageRating} reviews={stats.totalReviews || 0} />
              <span className="text-xs text-muted-foreground">·</span>
              <span className="text-xs text-muted-foreground">{stats.completedOrders || 0} orders completed</span>
            </div>
          </div>
        </div>
        <Button asChild>
          <Link href="/projecthub/listings/new">
            <Layers className="h-4 w-4 mr-2" /> Add listing
          </Link>
        </Button>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total earnings', value: formatCurrency(stats.totalEarnings || 0), change: 'Lifetime earnings', positive: true },
          { label: 'Active orders', value: stats.activeOrders?.toString() || '0', change: 'In progress', positive: null },
          { label: 'Pending bids', value: stats.pendingBids?.toString() || '0', change: 'Awaiting response', positive: null },
          { label: 'Total listings', value: stats.totalListings?.toString() || '0', change: `${publishedListings.length} published`, positive: null },
        ].map(s => (
          <div key={s.label} className="rounded-xl border bg-card p-4">
            <p className="text-xs text-muted-foreground mb-1">{s.label}</p>
            <p className="text-2xl font-bold text-foreground">{s.value}</p>
            <p className={cn('text-xs mt-1', s.positive === true ? 'text-emerald-600' : 'text-muted-foreground')}>
              {s.positive === true && '↑ '}{s.change}
            </p>
          </div>
        ))}
      </div>

      {/* Active orders + Quick actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Active orders */}
        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-foreground">Active orders</h2>
            <Link href="/projecthub/orders?role=creator" className="text-xs text-primary hover:underline flex items-center gap-0.5">
              View all <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
          {activeOrders.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No active orders"
              description="When you have active orders, they'll appear here."
            />
          ) : (
            <div className="space-y-3">
              {activeOrders.map(order => {
                const cfg = ORDER_STATUS_CFG[order.status]
                const StatusIcon = cfg?.icon || Package
                const days = order.deadline ? daysUntil(order.deadline) : 0
                const urgent = days <= 2
                const title = order.project?.title || order.request?.title || `Order ${order.id.slice(0, 8)}`
                
                return (
                  <Link
                    key={order.id}
                    href={`/projecthub/orders/${order.id}`}
                    className="flex items-center gap-3 group"
                  >
                    <div className={cn('flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border', cfg?.className)}>
                      <StatusIcon className="h-3.5 w-3.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                        {title}
                      </p>
                      <p className={cn('text-[10px]', urgent ? 'text-rose-600 font-medium' : 'text-muted-foreground')}>
                        {urgent ? `${days}d left — urgent` : order.deadline ? `Due in ${days}d` : 'No deadline'}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs font-semibold text-foreground">{formatCurrency(order.agreedPrice)}</p>
                      <span className={cn('text-[9px] font-medium border rounded-full px-1.5 py-px', cfg?.className)}>
                        {cfg?.label}
                      </span>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {/* Quick actions */}
        <div className="rounded-xl border bg-card p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Quick actions</h2>
          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/projecthub/listings/new"
              className="flex flex-col items-center gap-2 rounded-xl border p-4 hover:border-foreground/20 hover:bg-muted/20 transition-all"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Layers className="h-5 w-5 text-primary" />
              </div>
              <span className="text-xs font-medium text-foreground">New listing</span>
            </Link>
            <Link
              href="/projecthub/requests/feed"
              className="flex flex-col items-center gap-2 rounded-xl border p-4 hover:border-foreground/20 hover:bg-muted/20 transition-all"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-50">
                <Gavel className="h-5 w-5 text-violet-600" />
              </div>
              <span className="text-xs font-medium text-foreground">Browse jobs</span>
            </Link>
            <Link
              href="/projecthub/listings"
              className="flex flex-col items-center gap-2 rounded-xl border p-4 hover:border-foreground/20 hover:bg-muted/20 transition-all"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50">
                <Package className="h-5 w-5 text-emerald-600" />
              </div>
              <span className="text-xs font-medium text-foreground">My listings</span>
            </Link>
            <Link
              href="/projecthub/orders"
              className="flex flex-col items-center gap-2 rounded-xl border p-4 hover:border-foreground/20 hover:bg-muted/20 transition-all"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50">
                <TrendingUp className="h-5 w-5 text-amber-600" />
              </div>
              <span className="text-xs font-medium text-foreground">View orders</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Listings preview */}
      <div className="rounded-xl border bg-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-foreground">My listings</h2>
          <Link href="/projecthub/listings" className="text-xs text-primary hover:underline flex items-center gap-0.5">
            Manage <ChevronRight className="h-3 w-3" />
          </Link>
        </div>

        {listings.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No listings yet"
            description="Create your first project listing to start selling."
            action={
              <Button size="sm" asChild>
                <Link href="/projecthub/listings/new">Create listing</Link>
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {listings.slice(0, 5).map(listing => (
              <div key={listing.id} className="flex items-center gap-3">
                <div className={cn(
                  'flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border',
                  listing.status === 'DRAFT' ? 'bg-amber-50 border-amber-200' : 'bg-primary/10 border-primary/20',
                )}>
                  <Layers className={cn('h-4 w-4', listing.status === 'DRAFT' ? 'text-amber-500' : 'text-primary')} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground line-clamp-1">{listing.title}</p>
                  <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mt-0.5">
                    {listing.status === 'PUBLISHED' ? (
                      <>
                        {listing.averageRating && <StarRating rating={listing.averageRating} showCount={false} />}
                        <span>{listing.totalSales} sales</span>
                      </>
                    ) : (
                      <span className="text-amber-600 font-medium">Draft — not published</span>
                    )}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs font-semibold text-foreground">{formatCurrency(listing.price)}</p>
                  {listing.status === 'DRAFT' ? (
                    <Link href={`/projecthub/listings/${listing.id}/edit`} className="text-[10px] text-primary hover:underline">
                      Edit →
                    </Link>
                  ) : (
                    <p className="text-[10px] text-muted-foreground">{listing.totalSales} sold</p>
                  )}
                </div>
              </div>
            ))}
            {listings.length > 5 && (
              <div className="text-center pt-2">
                <Link href="/projecthub/listings" className="text-xs text-muted-foreground hover:text-primary">
                  + {listings.length - 5} more listings
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}