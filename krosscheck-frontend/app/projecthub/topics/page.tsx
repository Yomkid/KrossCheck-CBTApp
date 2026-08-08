// /src/app/topics/page.tsx

'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import {
  Search,
  SlidersHorizontal,
  ChevronRight,
  ChevronLeft,
  Lightbulb,
  X,
  Flame,
  Eye,
  MessagesSquare,
  Package,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { Separator } from '@/components/system/separator'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { projecthubService } from '@/lib/services/projecthub.service'
import type { HubTopic, ProjectType, TopicQueryInput } from '@/lib/services/projecthub.service'

const CATEGORIES: { id: ProjectType | 'ALL'; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'ACADEMIC', label: 'Academic' },
  { id: 'PRACTICAL', label: 'Developer' },
  { id: 'HYBRID', label: 'Hybrid' },
]

const DIFFICULTY_LABELS: Record<string, string> = {
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
}

const DIFFICULTY_COLORS: Record<string, string> = {
  BEGINNER: 'bg-emerald-100 text-emerald-700',
  INTERMEDIATE: 'bg-amber-100 text-amber-700',
  ADVANCED: 'bg-rose-100 text-rose-700',
}

const LIMIT = 12

export default function TopicsListingPage() {
  const [topics, setTopics] = useState<HubTopic[]>([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<ProjectType | 'ALL'>('ALL')
  const [institutionLevel, setInstitutionLevel] = useState('')
  const [trendingOnly, setTrendingOnly] = useState(false)
  const [showFilters, setShowFilters] = useState(false)

  const fetchTopics = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const params: TopicQueryInput = { page, limit: LIMIT }
      if (search) params.search = search
      if (category !== 'ALL') params.category = category
      if (institutionLevel) params.institutionLevel = institutionLevel
      if (trendingOnly) params.isTrending = true

      const data = await projecthubService.topics.list(params)
      setTopics(data.items)
      setTotal(data.pagination.total)
      setPages(data.pagination.pages)
    } catch (err: any) {
      console.error('Failed to fetch topics:', err)
      setError(err.response?.data?.message || 'Failed to load topics')
    } finally {
      setLoading(false)
    }
  }, [page, search, category, institutionLevel, trendingOnly])

  useEffect(() => {
    fetchTopics()
  }, [fetchTopics])

  // Reset to page 1 whenever a filter changes
  useEffect(() => {
    setPage(1)
  }, [search, category, institutionLevel, trendingOnly])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSearch(searchInput.trim())
  }

  const clearFilters = () => {
    setSearchInput('')
    setSearch('')
    setCategory('ALL')
    setInstitutionLevel('')
    setTrendingOnly(false)
  }

  const hasActiveFilters = !!search || category !== 'ALL' || !!institutionLevel || trendingOnly

  return (
    <div className="mx-auto w-full max-w-6xl pb-10">
      {/* Header */}
      <div className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Topic ideas</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Browse project topics, or post a request when you're ready to hire a creator
        </p>
      </div>

      {/* Search + trending toggle */}
      <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search topics, tags, tech stack..."
            className="pl-9"
          />
        </form>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="rounded-full lg:hidden"
            onClick={() => setShowFilters((v) => !v)}
          >
            <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5" /> Filters
          </Button>

          <button
            onClick={() => setTrendingOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              trendingOnly
                ? 'border-orange-300 bg-orange-100 text-orange-700'
                : 'border-border bg-card text-muted-foreground hover:text-foreground'
            }`}
          >
            <Flame className="h-3.5 w-3.5" /> Trending
          </button>
        </div>
      </div>

      {/* Category pills */}
      <div className="mb-5 flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setCategory(cat.id)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              category === cat.id
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:text-foreground'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_320px]">
        
        {/* Results */}
        <main className="min-w-0">
          <div className="mb-3 text-xs text-muted-foreground">
            {loading ? 'Loading...' : `${total} topic${total === 1 ? '' : 's'} found`}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-52 animate-pulse rounded-xl border bg-muted/40" />
              ))}
            </div>
          ) : error ? (
            <EmptyState icon={Package} title="Couldn't load topics" description={error} />
          ) : topics.length === 0 ? (
            <EmptyState
              icon={Lightbulb}
              title="No topics found"
              description={
                hasActiveFilters
                  ? 'Try adjusting your search or filters.'
                  : 'No topic ideas have been added yet.'
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {topics.map((topic) => (
                  <TopicCard key={topic.id} topic={topic} />
                ))}
              </div>

              {pages > 1 && (
                <div className="mt-6 flex items-center justify-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    Page {page} of {pages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    disabled={page >= pages}
                    onClick={() => setPage((p) => Math.min(pages, p + 1))}
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </>
          )}
        </main>
        {/* Filter sidebar */}
        <aside className={`${showFilters ? 'block' : 'hidden'} lg:sticky lg:top-4 lg:block`}>
          <div className="space-y-4 rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">Filters</h2>
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" /> Clear
                </button>
              )}
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-foreground">Institution level</p>
              <Input
                placeholder="e.g. Undergraduate"
                value={institutionLevel}
                onChange={(e) => setInstitutionLevel(e.target.value)}
                className="h-8 text-xs"
              />
            </div>

            <Separator />

            <div>
              <p className="mb-2 text-xs font-medium text-foreground">Category</p>
              <div className="space-y-1">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setCategory(cat.id)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium ${
                      category === cat.id
                        ? 'bg-muted text-foreground'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <Separator />

            <label className="flex items-center gap-2 text-xs font-medium text-foreground">
              <input
                type="checkbox"
                checked={trendingOnly}
                onChange={(e) => setTrendingOnly(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border accent-orange-500"
              />
              Trending only
            </label>
          </div>

          <div className="mt-4 rounded-xl border bg-muted/30 p-4">
            <p className="text-sm font-semibold text-foreground">Have your own idea?</p>
            <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
              Skip the topic list and post a request directly to creators.
            </p>
            <Button size="sm" className="mt-3 w-full rounded-full" asChild>
              <Link href="/projecthub/requests/new">Post a request</Link>
            </Button>
          </div>
        </aside>

      </div>
    </div>
  )
}

function TopicCard({ topic }: { topic: HubTopic }) {
  const projectCount = topic._count?.projects ?? 0
  const requestCount = topic._count?.requests ?? topic.requestCount ?? 0

  return (
    <Link
      href={`/topics/${topic.id}`}
      className="group flex h-full flex-col rounded-xl border bg-card p-4 transition-colors hover:border-primary/40 hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
          {topic.category === 'ACADEMIC' ? 'Academic' : topic.category === 'PRACTICAL' ? 'Developer' : 'Hybrid'}
        </span>
        {topic.isTrending && (
          <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-medium text-orange-700">
            <Flame className="h-3 w-3" /> Trending
          </span>
        )}
      </div>

      <h3 className="mt-2.5 line-clamp-2 text-sm font-semibold text-foreground group-hover:text-primary">
        {topic.title}
      </h3>

      {topic.description && (
        <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-muted-foreground">
          {topic.description}
        </p>
      )}

      {(topic.institutionLevel || topic.difficulty) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {topic.institutionLevel && (
            <span className="rounded-full border bg-muted/50 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              {topic.institutionLevel}
            </span>
          )}
          {topic.difficulty && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${DIFFICULTY_COLORS[topic.difficulty] ?? 'bg-muted text-muted-foreground'}`}
            >
              {DIFFICULTY_LABELS[topic.difficulty] ?? topic.difficulty}
            </span>
          )}
        </div>
      )}

      {topic.tags?.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {topic.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-muted/50 px-2 py-0.5 text-[10px] text-muted-foreground"
            >
              {tag}
            </span>
          ))}
          {topic.tags.length > 3 && (
            <span className="text-[10px] text-muted-foreground">+{topic.tags.length - 3}</span>
          )}
        </div>
      )}

      <div className="mt-auto flex items-center gap-4 border-t pt-3 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Sparkles className="h-3 w-3" /> {projectCount} project{projectCount === 1 ? '' : 's'}
        </span>
        <span className="inline-flex items-center gap-1">
          <MessagesSquare className="h-3 w-3" /> {requestCount} request{requestCount === 1 ? '' : 's'}
        </span>
        {typeof topic.viewCount === 'number' && (
          <span className="ml-auto inline-flex items-center gap-1">
            <Eye className="h-3 w-3" /> {topic.viewCount}
          </span>
        )}
      </div>
    </Link>
  )
}