// /src/app/projecthub/requests/feed/page.tsx
import Link from 'next/link'
import { ChevronRight, ShieldCheck, Briefcase } from 'lucide-react'
import { Button } from '@/components/system/button'
import { RequestCard } from '@/components/projecthub/RequestCard'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { MarketplaceFilters } from '@/components/projecthub/MarketplaceFilters'
import { projecthubService } from '@/lib/services/projecthub.service'
import type { HubRequest } from '@/types/projecthub' 
import { Suspense } from 'react'

interface PageProps {
  searchParams: { 
    category?: string
    level?: string
    search?: string
    budget?: string
    page?: string
  }
}

// ============================================================
// ✅ REAL DATA FETCHING
// ============================================================
async function getRequests(params: PageProps['searchParams']) {
  try {
    // Map budget filter to min/max for API
    let minBudget: number | undefined
    let maxBudget: number | undefined
    
    if (params.budget === 'under10k') {
      maxBudget = 9999
    } else if (params.budget === '10k_30k') {
      minBudget = 10000
      maxBudget = 30000
    } else if (params.budget === 'above30k') {
      minBudget = 30001
    }

    const response = await projecthubService.requests.feed({
      search: params.search,
      category: params.category && params.category !== 'ALL' 
        ? params.category as any 
        : undefined,
      institutionLevel: params.level,
      minBudget,
      maxBudget,
      page: parseInt(params.page || '1'),
      limit: 20,
    })

    return response.items
  } catch (error) {
    console.error('Failed to fetch requests:', error)
    return [] // Return empty array on error
  }
}

// ============================================================
// PAGE COMPONENT
// ============================================================
export default async function JobFeedPage({ searchParams }: PageProps) {
  const requests = await getRequests(searchParams)

  // Count active bids for display (optional)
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
      <Suspense>
        <MarketplaceFilters tab="requests" />
      </Suspense>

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
            {requests.map(r => (
              <RequestCard 
                key={r.id} 
                request={r as HubRequest} 
                showBidCta={true} 
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}