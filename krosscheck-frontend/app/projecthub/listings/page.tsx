// /src/app/projecthub/listings/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  Plus, Layers, Eye, Download, Star,
  MoreHorizontal, Pencil, ToggleLeft, ToggleRight, Trash2,
  TrendingUp, Package, Loader2, AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/system/dropdown-menu'
import { CategoryBadge } from '@/components/projecthub/CategoryBadge'
import { StarRating } from '@/components/projecthub/StarRating'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { formatCurrency, formatNumber, timeAgo, cn } from '@/lib/utils/projecthub'
import { projecthubService } from '@/lib/services/projecthub.service'
import { useAuth } from '@/contexts/AuthContext'
import type { HubProject } from '@/lib/services/projecthub.service'
import type { ProjectHubStatus } from '@/types/projecthub'
import { useAuthGuard } from '@/hooks/useAuthGuard'

const STATUS_TABS = [
  { value: 'all', label: 'All listings' },
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'DRAFT', label: 'Drafts' },
  { value: 'ARCHIVED', label: 'Archived' },
]

export default function ListingsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, isLoading } = useAuth()
  const { isAuthenticated } = useAuthGuard()
  const filter = searchParams.get('status') ?? 'all'

  // State
  const [listings, setListings] = useState<HubProject[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  // Check authentication
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login?redirect=/projecthub/listings')
    }
  }, [isAuthenticated, isLoading, router])

  // Load listings
  useEffect(() => {
    if (!isAuthenticated) return

    const fetchListings = async () => {
      try {
        setLoading(true)
        setError(null)

        // Get user's listings
        const items = await projecthubService.projects.getMine(
          filter !== 'all' ? filter as ProjectHubStatus : undefined
        )

        setListings(items)
      } catch (err: any) {
        console.error('Failed to fetch listings:', err)
        setError(err.response?.data?.message || 'Failed to load listings')
      } finally {
        setLoading(false)
      }
    }

    fetchListings()
  }, [isAuthenticated, filter])

  // Handle publish/unpublish
  const handlePublishToggle = async (projectId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'PUBLISHED' ? false : true

    setActionLoading(projectId)
    try {
      await projecthubService.projects.publish(projectId, newStatus)

      // Refresh listings
      const items = await projecthubService.projects.getMine(
        filter !== 'all' ? filter as ProjectHubStatus : undefined
      )
      setListings(items)
    } catch (err: any) {
      console.error('Failed to toggle publish status:', err)
      alert(err.response?.data?.message || 'Failed to update listing status. Please try again.')
    } finally {
      setActionLoading(null)
    }
  }

  // Handle delete
  const handleDelete = async (projectId: string) => {
    if (!confirm('Are you sure you want to delete this listing? This action cannot be undone.')) return

    setActionLoading(projectId)
    try {
      // Note: You'd need a delete endpoint in your service
      // For now, we'll just refresh
      // await projecthubService.projects.delete(projectId)

      // Refresh listings
      const items = await projecthubService.projects.getMine(
        filter !== 'all' ? filter as ProjectHubStatus : undefined
      )
      setListings(items)
    } catch (err: any) {
      console.error('Failed to delete listing:', err)
      alert(err.response?.data?.message || 'Failed to delete listing. Please try again.')
    } finally {
      setActionLoading(null)
    }
  }

  // Calculate stats
  const totals = {
    sales: listings.reduce((s, l) => s + l.totalSales, 0),
    views: listings.reduce((s, l) => s + l.viewCount, 0),
    revenue: listings.reduce((s, l) => s + (l.price * l.totalSales * 0.8), 0),
    published: listings.filter(l => l.status === 'PUBLISHED').length,
  }

  // Loading state
  if (isLoading || loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading your listings...</p>
        </div>
      </div>
    )
  }

  // Not authenticated
  if (!isAuthenticated) {
    return null
  }

  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-2">Failed to load listings</h2>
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
          <h1 className="text-xl font-bold text-foreground">My listings</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage your project store listings</p>
        </div>
        <Button asChild>
          <Link href="/projecthub/listings/new">
            <Plus className="h-4 w-4 mr-2" /> New listing
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Published', value: totals.published.toString(), icon: Layers },
          { label: 'Total sales', value: totals.sales.toString(), icon: Download },
          { label: 'Total views', value: formatNumber(totals.views), icon: Eye },
          { label: 'Revenue', value: formatCurrency(totals.revenue), icon: TrendingUp },
        ].map(s => (
          <div key={s.label} className="rounded-xl border bg-card p-4 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 flex-shrink-0">
              <s.icon className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-lg font-bold text-foreground">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Status filter tabs */}
      <div className="flex items-center gap-1 rounded-xl bg-muted p-1 w-fit">
        {STATUS_TABS.map(tab => (
          <Link
            key={tab.value}
            href={tab.value === 'all' ? '/projecthub/listings' : `/projecthub/listings?status=${tab.value}`}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-medium transition-all',
              filter === tab.value
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {tab.label}
            {tab.value !== 'all' && (
              <span className="ml-1.5 text-[10px] text-muted-foreground">
                ({listings.filter(l => l.status === tab.value).length})
              </span>
            )}
          </Link>
        ))}
      </div>

      {/* Listings */}
      {listings.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No listings here"
          description={filter === 'DRAFT'
            ? 'Start a new listing to see it here.'
            : filter === 'PUBLISHED'
              ? 'You don\'t have any published listings yet.'
              : 'No listings match this filter.'}
          action={
            <Button asChild size="sm">
              <Link href="/projecthub/listings/new">Create a listing</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {listings.map(listing => (
            <div
              key={listing.id}
              className="flex items-center gap-4 rounded-xl border bg-card p-4 hover:border-foreground/20 transition-colors"
            >
              {/* Thumbnail placeholder */}
              <div className={cn(
                'flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl text-2xl',
                listing.category === 'ACADEMIC' ? 'bg-blue-50'
                  : listing.category === 'PRACTICAL' ? 'bg-emerald-50'
                    : 'bg-amber-50',
              )}>
                <Layers className={cn(
                  'h-6 w-6',
                  listing.category === 'ACADEMIC' ? 'text-blue-300'
                    : listing.category === 'PRACTICAL' ? 'text-emerald-300'
                      : 'text-amber-300',
                )} />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-medium text-foreground line-clamp-1">{listing.title}</p>
                  {listing.isFeatured && (
                    <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-1.5 py-px flex-shrink-0">
                      ⭐ Featured
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                  <CategoryBadge category={listing.category} />
                  {listing.institutionLevel && <span>{listing.institutionLevel}</span>}
                  {listing.averageRating !== null && listing.averageRating > 0 && (
                    <StarRating rating={listing.averageRating} reviews={listing.totalReviews} />
                  )}
                  <span className="flex items-center gap-1">
                    <Download className="h-3 w-3" /> {listing.totalSales} sales
                  </span>
                  <span className="flex items-center gap-1">
                    <Eye className="h-3 w-3" /> {formatNumber(listing.viewCount)} views
                  </span>
                  {listing.publishedAt && (
                    <span className="flex items-center gap-1 text-[10px]">
                      Published {timeAgo(listing.publishedAt)}
                    </span>
                  )}
                </div>
              </div>

              {/* Price + status */}
              <div className="text-right flex-shrink-0 space-y-1">
                <p className="text-sm font-bold text-foreground">{formatCurrency(listing.price)}</p>
                <span className={cn(
                  'inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium',
                  listing.status === 'PUBLISHED'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : listing.status === 'DRAFT'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-muted text-muted-foreground border-border',
                )}>
                  {listing.status.charAt(0) + listing.status.slice(1).toLowerCase()}
                </span>
              </div>

              {/* Revenue */}
              <div className="text-right flex-shrink-0 hidden lg:block">
                <p className="text-xs text-muted-foreground">Revenue</p>
                <p className="text-sm font-semibold text-foreground">
                  {formatCurrency(listing.price * listing.totalSales * 0.8)}
                </p>
              </div>

              {/* Actions */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                    {actionLoading === listing.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <MoreHorizontal className="h-4 w-4" />
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <Link href={`/projecthub/listings/${listing.id}/edit`} className="flex items-center gap-2">
                      <Pencil className="h-3.5 w-3.5" /> Edit listing
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={`/projecthub/projects/${listing.slug}`} className="flex items-center gap-2">
                      <Eye className="h-3.5 w-3.5" /> View public page
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {listing.status !== 'ARCHIVED' && (
                    <DropdownMenuItem
                      className="flex items-center gap-2"
                      onClick={() => handlePublishToggle(listing.id, listing.status)}
                      disabled={actionLoading === listing.id}
                    >
                      {listing.status === 'PUBLISHED' ? (
                        <>
                          <ToggleLeft className="h-3.5 w-3.5" /> Unpublish
                        </>
                      ) : (
                        <>
                          <ToggleRight className="h-3.5 w-3.5 text-emerald-600" />
                          <span className="text-emerald-600">Publish</span>
                        </>
                      )}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="flex items-center gap-2 text-destructive focus:text-destructive"
                    onClick={() => handleDelete(listing.id)}
                    disabled={actionLoading === listing.id}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}