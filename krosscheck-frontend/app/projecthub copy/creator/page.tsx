import Link from 'next/link'
import {
  TrendingUp, Package, Gavel, Layers, BadgeCheck,
  AlertTriangle, ChevronRight, ArrowUpRight, Clock,
  CheckCircle2, RefreshCw, Star,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Separator } from '@/components/system/separator'
import { CreatorAvatar } from '@/components/projecthub/CreatorAvatar'
import { StarRating } from '@/components/projecthub/StarRating'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { formatCurrency, daysUntil, timeAgo, cn } from '@/lib/utils/projecthub'

// ─── Mock data ────────────────────────────────────────────────
const MOCK_CREATOR = {
  id: 'c1',
  isVerified: true,
  averageRating: 4.9,
  totalReviews: 34,
  totalEarnings: 284000,
  completedOrders: 29,
  pendingBids: 7,
  activeOrders: 4,
  totalListings: 3,
  user: { id: 'u1', firstName: 'Adewale', lastName: 'Okonkwo', avatar: null },
}

const EARNINGS_DATA = [
  { month: 'Jun', amount: 38000 },
  { month: 'Jul', amount: 52000 },
  { month: 'Aug', amount: 41000 },
  { month: 'Sep', amount: 67000 },
  { month: 'Oct', amount: 74000 },
  { month: 'Nov', amount: 89000 },
]

const ACTIVE_ORDERS = [
  {
    id: 'ord-1', title: 'Face recognition attendance system',
    status: 'IN_PROGRESS', price: 20000, deadline: new Date(Date.now() + 2 * 86400000).toISOString(),
    buyerInitials: 'TJ',
  },
  {
    id: 'ord-2', title: 'HND project writeup: digital marketing',
    status: 'SUBMITTED', price: 9500, deadline: new Date(Date.now() + 5 * 86400000).toISOString(),
    buyerInitials: 'AN',
  },
  {
    id: 'ord-3', title: 'Hospital management system (PHP)',
    status: 'REVISION', price: 18000, deadline: new Date(Date.now() + 9 * 86400000).toISOString(),
    buyerInitials: 'BK',
  },
  {
    id: 'ord-4', title: 'Pharmacy POS system (Desktop)',
    status: 'IN_PROGRESS', price: 35000, deadline: new Date(Date.now() + 14 * 86400000).toISOString(),
    buyerInitials: 'SO',
  },
]

const PENDING_BIDS = [
  { id: 'b1', title: 'Online voting system with OTP (BSc FYP)', budget: 20000, myBid: 18500, deliveryDays: 7, otherBids: 4 },
  { id: 'b2', title: 'ND computerized payroll writeup only', budget: 6000, myBid: 5500, deliveryDays: 3, otherBids: 1 },
  { id: 'b3', title: 'Smart home automation using Arduino + mobile app', budget: 45000, myBid: 40000, deliveryDays: 14, otherBids: 6 },
]

const MY_LISTINGS = [
  { id: 'p1', title: 'Face recognition attendance system', status: 'PUBLISHED', price: 18000, sales: 47, rating: 4.9 },
  { id: 'p2', title: 'Student result management system', status: 'PUBLISHED', price: 22000, sales: 11, rating: 5.0 },
  { id: 'p3', title: 'AI spam detection + chapter 1–5 report', status: 'PUBLISHED', price: 25000, sales: 9, rating: 4.9 },
  { id: 'p4', title: 'Library management system (draft)', status: 'DRAFT', price: 14000, sales: 0, rating: null },
]

const ORDER_STATUS_CFG: Record<string, { label: string; className: string; icon: React.ElementType }> = {
  IN_PROGRESS: { label: 'In progress',     className: 'bg-blue-50 text-blue-700 border-blue-200',     icon: RefreshCw },
  SUBMITTED:   { label: 'Awaiting review', className: 'bg-violet-50 text-violet-700 border-violet-200', icon: Package },
  REVISION:    { label: 'Revision',        className: 'bg-amber-50 text-amber-700 border-amber-200',   icon: RefreshCw },
  COMPLETED:   { label: 'Completed',       className: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
}

const maxEarning = Math.max(...EARNINGS_DATA.map(d => d.amount))

export default function CreatorDashboardPage() {
  const creator = MOCK_CREATOR

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <CreatorAvatar user={creator.user} creatorId={creator.id} isVerified={creator.isVerified} size="lg" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-foreground">
                {creator.user.firstName} {creator.user.lastName}
              </h1>
              {creator.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                  <BadgeCheck className="h-3 w-3" /> Verified creator
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <StarRating rating={creator.averageRating} reviews={creator.totalReviews} />
              <span className="text-xs text-muted-foreground">·</span>
              <span className="text-xs text-muted-foreground">{creator.completedOrders} orders completed</span>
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
          { label: 'Total earnings', value: formatCurrency(creator.totalEarnings), change: '+18% this month', positive: true },
          { label: 'Active orders', value: creator.activeOrders.toString(), change: '2 due this week', positive: null },
          { label: 'Pending bids', value: creator.pendingBids.toString(), change: 'Across 7 requests', positive: null },
          { label: 'Average rating', value: creator.averageRating.toFixed(1), change: `${creator.totalReviews} reviews`, positive: null },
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

      {/* Earnings chart + Active orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Earnings chart */}
        <div className="rounded-xl border bg-card p-5">
          <h2 className="text-sm font-semibold text-foreground mb-4">Earnings (last 6 months)</h2>
          <div className="flex items-end gap-2 h-28 mb-2">
            {EARNINGS_DATA.map(d => {
              const heightPct = Math.round((d.amount / maxEarning) * 85) + 10
              const isBest = d.amount === maxEarning
              return (
                <div key={d.month} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[9px] text-muted-foreground">{isBest ? formatCurrency(d.amount).replace('NGN', '₦') : ''}</span>
                  <div
                    className={cn('w-full rounded-t-md transition-all', isBest ? 'bg-primary' : 'bg-primary/20')}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
              )
            })}
          </div>
          <div className="flex justify-between">
            {EARNINGS_DATA.map(d => (
              <span key={d.month} className="flex-1 text-center text-[10px] text-muted-foreground">{d.month}</span>
            ))}
          </div>
        </div>

        {/* Active orders */}
        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-foreground">Active orders</h2>
            <Link href="/projecthub/orders?role=creator" className="text-xs text-primary hover:underline flex items-center gap-0.5">
              View all <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="space-y-3">
            {ACTIVE_ORDERS.map(order => {
              const cfg = ORDER_STATUS_CFG[order.status]
              const StatusIcon = cfg?.icon ?? Package
              const days = daysUntil(order.deadline)
              const urgent = days <= 2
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
                      {order.title}
                    </p>
                    <p className={cn('text-[10px]', urgent ? 'text-rose-600 font-medium' : 'text-muted-foreground')}>
                      {urgent ? `${days}d left — urgent` : `Due in ${days}d`}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs font-semibold text-foreground">{formatCurrency(order.price)}</p>
                    <span className={cn('text-[9px] font-medium border rounded-full px-1.5 py-px', cfg?.className)}>
                      {cfg?.label}
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </div>

      {/* Pending bids + My listings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Pending bids */}
        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-foreground">Pending bids</h2>
            <Link href="/projecthub/requests/feed" className="text-xs text-primary hover:underline flex items-center gap-0.5">
              Browse jobs <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
          {PENDING_BIDS.length === 0 ? (
            <EmptyState
              icon={Gavel}
              title="No pending bids"
              description="Browse open requests and submit proposals."
            />
          ) : (
            <div className="space-y-3">
              {PENDING_BIDS.map(bid => (
                <div key={bid.id} className="flex items-start gap-2.5">
                  <div className="h-2 w-2 rounded-full bg-emerald-400 mt-1.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground line-clamp-2 leading-snug">
                      {bid.title}
                    </p>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground">
                      <span>Budget {formatCurrency(bid.budget)}</span>
                      <span>·</span>
                      <span>{bid.otherBids} other bid{bid.otherBids !== 1 ? 's' : ''}</span>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs font-semibold text-foreground">{formatCurrency(bid.myBid)}</p>
                    <p className="text-[10px] text-muted-foreground">{bid.deliveryDays}d</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* My listings */}
        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-foreground">My listings</h2>
            <Link href="/projecthub/listings" className="text-xs text-primary hover:underline flex items-center gap-0.5">
              Manage <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="space-y-3">
            {MY_LISTINGS.map(listing => (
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
                        {listing.rating && <StarRating rating={listing.rating} showCount={false} />}
                        <span>{listing.sales} sales</span>
                      </>
                    ) : (
                      <span className="text-amber-600 font-medium">Draft — not published</span>
                    )}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs font-semibold text-foreground">{formatCurrency(listing.price)}</p>
                  {listing.status === 'DRAFT' ? (
                    <Link href={`/projecthub/listings/${listing.id}`} className="text-[10px] text-primary hover:underline">
                      Publish →
                    </Link>
                  ) : (
                    <p className="text-[10px] text-muted-foreground">{listing.sales} sold</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}