import Link from 'next/link'
import { ChevronRight, ShieldCheck, Briefcase } from 'lucide-react'
import { Button } from '@/components/system/button'
import { RequestCard } from '@/components/projecthub/RequestCard'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { MarketplaceFilters } from '@/components/projecthub/MarketplaceFilters'
import { MOCK_REQUESTS } from '@/lib/api/mock-data'
import { Suspense } from 'react'

interface PageProps {
  searchParams: { category?: string; level?: string; search?: string; budget?: string }
}

async function getRequests(params: PageProps['searchParams']) {
  let items = [...MOCK_REQUESTS]
  if (params.category && params.category !== 'ALL') {
    items = items.filter(r => r.category === params.category)
  }
  if (params.search) {
    const q = params.search.toLowerCase()
    items = items.filter(r =>
      r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q),
    )
  }
  if (params.budget === 'under10k') items = items.filter(r => r.budget < 10000)
  else if (params.budget === '10k_30k') items = items.filter(r => r.budget >= 10000 && r.budget <= 30000)
  else if (params.budget === 'above30k') items = items.filter(r => r.budget > 30000)
  return items
}

export default async function JobFeedPage({ searchParams }: PageProps) {
  const requests = await getRequests(searchParams)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Open job requests</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Browse requests from buyers and submit your proposals
          </p>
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
              <RequestCard key={r.id} request={r} showBidCta />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}