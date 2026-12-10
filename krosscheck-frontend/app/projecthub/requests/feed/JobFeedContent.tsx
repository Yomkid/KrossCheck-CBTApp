// /src/app/projecthub/requests/feed/JobFeedContent.tsx
'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ChevronRight, ShieldCheck, Briefcase } from 'lucide-react'
import { Button } from '@/components/system/button'
import { RequestCard } from '@/components/projecthub/RequestCard'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { MarketplaceFilters } from '@/components/projecthub/MarketplaceFilters'
import { projecthubService } from '@/lib/services/projecthub.service'
import type { HubRequest } from '@/lib/services/projecthub.service'

export default function JobFeedContent() {
  const searchParams = useSearchParams()
  const [requests, setRequests] = useState<HubRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        setLoading(true)
        setError(null)

        // ✅ Get params safely
        const category = searchParams?.get('category') || undefined
        const level = searchParams?.get('level') || undefined
        const search = searchParams?.get('search') || undefined
        const budget = searchParams?.get('budget') || undefined
        const page = parseInt(searchParams?.get('page') || '1')

        // Map budget
        let minBudget: number | undefined
        let maxBudget: number | undefined
        
        if (budget === 'under10k') {
          maxBudget = 9999
        } else if (budget === '10k_30k') {
          minBudget = 10000
          maxBudget = 30000
        } else if (budget === 'above30k') {
          minBudget = 30001
        }

        console.log('🔍 Client: Fetching requests with:', { category, level, search, minBudget, maxBudget })

        const response = await projecthubService.requests.feed({
          search,
          category: category && category !== 'ALL' ? category as any : undefined,
          institutionLevel: level,
          minBudget,
          maxBudget,
          page,
          limit: 20,
        })

        const items = response?.items || []
        setRequests(items)
      } catch (err: any) {
        console.error('❌ Client: Failed to fetch:', err)
        setError(err.message || 'Failed to load requests')
      } finally {
        setLoading(false)
      }
    }

    fetchRequests()
  }, [searchParams])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">Loading requests...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <EmptyState
        icon={Briefcase}
        title="Error loading requests"
        description={error}
        action={
          <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
            Try again
          </Button>
        }
      />
    )
  }

  const totalBids = requests.reduce((sum, r) => sum + (r._count?.bids || 0), 0)

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/projecthub" className="hover:text-foreground">Marketplace</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground">Job feed</span>
      </nav>

      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Open job requests</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Browse requests from buyers and submit your proposals
          </p>
          {requests.length > 0 && (
            <p className="text-xs text-muted-foreground mt-1">
              {totalBids} total bids across {requests.length} requests
            </p>
          )}
        </div>
        <div className="flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs text-emerald-700 font-medium flex-shrink-0">
          <ShieldCheck className="h-3.5 w-3.5" /> Verified creator
        </div>
      </div>

      {/* Info banner */}
      <div className="rounded-xl border bg-muted/40 p-4 flex items-start gap-3">
        <Briefcase className="h-4.5 w-4.5 text-muted-foreground flex-shrink-0 mt-0.5" />
        <div className="text-xs text-muted-foreground">
          <strong className="text-foreground">How bidding works: </strong>
          Submit a proposal with your price and delivery timeline. Buyers review all bids and select the best fit.
          You only start working after the buyer pays into escrow.
          Once accepted, a private project room opens for communication.
        </div>
      </div>

      {/* Filters */}
      <MarketplaceFilters tab="requests" />

      {/* Results */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm font-semibold text-foreground">
            {requests.length} open request{requests.length !== 1 ? 's' : ''}
          </p>
          {requests.length > 0 && (
            <span className="text-xs text-muted-foreground">
              Showing latest requests
            </span>
          )}
        </div>

        {requests.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No open requests"
            description="No requests match your filters. Try adjusting your search."
            action={
              <Button variant="outline" size="sm" asChild>
                <Link href="/projecthub/requests/feed">Clear filters</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {requests.map((r) => (
              <RequestCard 
                key={r.id} 
                request={r} 
                showBidCta={true} 
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}