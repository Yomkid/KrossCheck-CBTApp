// /src/app/projecthub/page.tsx
import { Suspense } from 'react'
import Link from 'next/link'
import {
  TrendingUp,
  Zap,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react'
import { MarketplaceTabs } from '@/components/projecthub/MarketplaceTabs'
import { MarketplaceFilters } from '@/components/projecthub/MarketplaceFilters'
import { ProjectCard } from '@/components/projecthub/ProjectCard'
import { TopicCard } from '@/components/projecthub/TopicCard'
import { RequestCard } from '@/components/projecthub/RequestCard'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { Button } from '@/components/ui/button'
import { projecthubService } from '@/lib/services/projecthub.service'
import type { MarketplaceTab } from '@/types/projecthub'

interface PageProps {
  searchParams: {
    tab?: string
    category?: string
    level?: string
    search?: string
    sort?: string
    budget?: string
    page?: string
  }
}

function resolveTab(tab?: string): MarketplaceTab {
  if (tab === 'topics' || tab === 'requests') return tab
  return 'store'
}

// ============================================================
// ✅ REAL DATA FETCHING FUNCTIONS
// ============================================================

async function getProjects(params: PageProps['searchParams']) {
  try {
    // Map frontend filters to API params
    const sortMap: Record<string, { sortBy?: 'price' | 'rating' | 'sales' | 'createdAt'; sortOrder?: 'asc' | 'desc' }> = {
      'createdAt_desc': { sortBy: 'createdAt', sortOrder: 'desc' },
      'price_asc': { sortBy: 'price', sortOrder: 'asc' },
      'price_desc': { sortBy: 'price', sortOrder: 'desc' },
      'rating_desc': { sortBy: 'rating', sortOrder: 'desc' },
      'sales_desc': { sortBy: 'sales', sortOrder: 'desc' },
    }
    
    const sortConfig = sortMap[params.sort || 'createdAt_desc'] || { sortBy: 'createdAt', sortOrder: 'desc' }

    const response = await projecthubService.projects.list({
      search: params.search,
      category: params.category && params.category !== 'ALL' ? params.category as any : undefined,
      institutionLevel: params.level || undefined,
      ...sortConfig,
      page: parseInt(params.page || '1'),
      limit: 12,
      status: 'PUBLISHED', // Only show published projects
    })

    return response.items
  } catch (error) {
    console.error('Failed to fetch projects:', error)
    return [] // Return empty array on error
  }
}

async function getTopics(params: PageProps['searchParams']) {
  try {
    const response = await projecthubService.topics.list({
      search: params.search,
      category: params.category && params.category !== 'ALL' ? params.category as any : undefined,
      page: parseInt(params.page || '1'),
      limit: 12,
    })
    return response.items
  } catch (error) {
    console.error('Failed to fetch topics:', error)
    return []
  }
}

async function getRequests(params: PageProps['searchParams']) {
  try {
    // Map budget filter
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
      category: params.category && params.category !== 'ALL' ? params.category as any : undefined,
      minBudget,
      maxBudget,
      page: parseInt(params.page || '1'),
      limit: 12,
    })
    return response.items
  } catch (error) {
    console.error('Failed to fetch requests:', error)
    return []
  }
}

// ============================================================
// PAGE COMPONENT
// ============================================================

export default async function MarketplacePage({ searchParams }: PageProps) {
  const tab = resolveTab(searchParams.tab)

  // Fetch only the data needed for the active tab
  const [projects, topics, requests] = await Promise.all([
    tab === 'store' ? getProjects(searchParams) : Promise.resolve([]),
    tab === 'topics' ? getTopics(searchParams) : Promise.resolve([]),
    tab === 'requests' ? getRequests(searchParams) : Promise.resolve([]),
  ])

  const featured = projects.filter(p => p.isFeatured)
  const nonFeatured = projects.filter(p => !p.isFeatured)

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/90 to-primary p-6 text-primary-foreground">
        <div className="relative z-10 max-w-xl">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="h-4 w-4" />
            <span className="text-xs font-medium opacity-80">KrossCheck ProjectHub</span>
          </div>
          <h1 className="text-2xl font-bold leading-tight mb-2">
            Academic & software projects,<br />built and delivered by experts
          </h1>
          <p className="text-sm opacity-80 mb-5">
            Buy ready-made projects, discover topic ideas, or post a request and get bids from verified creators.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="?tab=store"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white text-primary px-4 py-2 text-sm font-medium hover:bg-white/90 transition-colors"
            >
              Browse projects <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/projecthub/requests/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-foreground/10 border border-primary-foreground/20 px-4 py-2 text-sm font-medium hover:bg-primary-foreground/20 transition-colors"
            >
              Post a request
            </Link>
          </div>
        </div>

        {/* Stats - These can be made dynamic with real counts */}
        <div className="absolute right-6 top-1/2 -translate-y-1/2 hidden xl:flex gap-6">
          {[
            { label: 'Projects', value: projects.length > 0 ? `${projects.length}+` : '...' },
            { label: 'Verified creators', value: '120+' },
            { label: 'Completed orders', value: '1.2k' },
          ].map(s => (
            <div key={s.label} className="text-center">
              <p className="text-2xl font-bold">{s.value}</p>
              <p className="text-xs opacity-70">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Trust badges */}
        <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-primary-foreground/20">
          {[
            { icon: ShieldCheck, label: 'Escrow protection' },
            { icon: TrendingUp, label: 'Verified creators only' },
            { icon: Zap, label: 'Instant delivery on store projects' },
          ].map(b => (
            <div key={b.label} className="flex items-center gap-1.5 text-xs opacity-80">
              <b.icon className="h-3.5 w-3.5" />
              {b.label}
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <Suspense>
          <MarketplaceTabs activeTab={tab} />
        </Suspense>

        {tab === 'requests' && (
          <Link
            href="/projecthub/requests/new"
            className="inline-flex items-center gap-1.5 self-start rounded-lg bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Post a request
          </Link>
        )}
      </div>

      {/* Filters */}
      <Suspense>
        <MarketplaceFilters tab={tab} />
      </Suspense>

      {/* ── STORE TAB ── */}
      {tab === 'store' && (
        <div className="space-y-8">
          {featured.length > 0 && !searchParams.search && !searchParams.category && !searchParams.level && (
            <section>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">⭐ Featured projects</h2>
                  <p className="text-xs text-muted-foreground">Hand-picked top quality work</p>
                </div>
                <Link href="?tab=store&sort=rating_desc" className="text-xs text-primary hover:underline flex items-center gap-0.5">
                  See all <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {featured.map(p => <ProjectCard key={p.id} project={p} />)}
              </div>
            </section>
          )}

          <section>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  {searchParams.search || searchParams.category || searchParams.level
                    ? `Results (${projects.length})`
                    : 'All projects'}
                </h2>
                {!searchParams.search && (
                  <p className="text-xs text-muted-foreground">{projects.length} projects available</p>
                )}
              </div>
            </div>

            {projects.length === 0 ? (
              <EmptyState
                icon={ShieldCheck}
                title="No projects found"
                description="Try adjusting your filters or search term."
                action={
                  <Link href="?tab=store">
                    <Button variant="outline" size="sm">Clear filters</Button>
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(searchParams.search || searchParams.category || searchParams.level ? projects : nonFeatured).map(p => (
                  <ProjectCard key={p.id} project={p} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ── TOPICS TAB ── */}
      {tab === 'topics' && (
        <div className="space-y-6">
          {!searchParams.search && !searchParams.category && (
            <div className="rounded-xl border bg-muted/40 p-4 flex items-start gap-3">
              <TrendingUp className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-foreground mb-0.5">How topic ideas work</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  These are project titles and ideas — not completed work. Each topic shows available
                  ready-made projects and open requests. Click any topic to see what's available or post a custom request.
                </p>
              </div>
            </div>
          )}

          {topics.length === 0 ? (
            <EmptyState
              icon={TrendingUp}
              title="No topics found"
              description="Try a different search term or category."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {topics.map(t => <TopicCard key={t.id} topic={t} />)}
            </div>
          )}
        </div>
      )}

      {/* ── REQUESTS TAB ── */}
      {tab === 'requests' && (
        <div className="space-y-4">
          {!searchParams.search && (
            <div className="rounded-xl border bg-amber-50 border-amber-200 p-4 flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-amber-800 mb-0.5">Verified creators only</p>
                <p className="text-xs text-amber-700 leading-relaxed">
                  Only verified creators can submit bids on open requests.{' '}
                  <Link href="/projecthub/creator/verify" className="underline font-medium">
                    Apply for verification →
                  </Link>
                </p>
              </div>
            </div>
          )}

          {requests.length === 0 ? (
            <EmptyState
              icon={Zap}
              title="No open requests"
              description="No requests match your filters. Try adjusting your search."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {requests.map(r => (
                <RequestCard key={r.id} request={r} showBidCta />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}