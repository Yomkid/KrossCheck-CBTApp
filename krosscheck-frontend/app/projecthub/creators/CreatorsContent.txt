// /src/app/projecthub/creators/page.tsx

'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Search, Users, BadgeCheck, 
  Briefcase, BookOpen, Code2, Layers,
  Loader2, ChevronRight,
  TrendingUp, Sparkles, UserPlus, UserCheck,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { CreatorAvatar } from '@/components/projecthub/CreatorAvatar'
import { StarRating } from '@/components/projecthub/StarRating'
import { EmptyState } from '@/components/projecthub/EmptyState'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn, formatCurrency } from '@/lib/utils/projecthub'
import { projecthubService } from '@/lib/services/projecthub.service'
import { useAuth } from '@/contexts/AuthContext'
import { useAuthGuard } from '@/hooks/useAuthGuard'
import type { HubCreatorProfile } from '@/lib/services/projecthub.service'

const TRACK_ICONS = {
  ACADEMIC: BookOpen,
  PRACTICAL: Code2,
  BOTH: Layers,
}

const TRACK_LABELS = {
  ACADEMIC: 'Academic Writer',
  PRACTICAL: 'Developer',
  BOTH: 'Writer & Developer',
}

type SortOption = 'rating_desc' | 'orders_desc' | 'newest' | 'earnings_desc'

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'rating_desc', label: 'Highest Rated' },
  { value: 'orders_desc', label: 'Most Orders' },
  { value: 'earnings_desc', label: 'Top Earners' },
  { value: 'newest', label: 'Newest' },
]

export default function CreatorsDirectoryPage() {
  const { user, isLoading } = useAuth()
  const { isAuthenticated } = useAuthGuard()
  
  // State
  const [creators, setCreators] = useState<HubCreatorProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [track, setTrack] = useState<string>('all')
  const [sort, setSort] = useState<SortOption>('rating_desc')
  const [following, setFollowing] = useState<Set<string>>(new Set())

  // Load creators
  useEffect(() => {
    const fetchCreators = async () => {
      try {
        setLoading(true)
        setError(null)
        
        const response = await projecthubService.creator.list({
          search: search || undefined,
          track: track !== 'all' ? track : undefined,
          page: 1,
          limit: 50,
        })
        
        // Sort creators
        let sorted = [...response.items]
        switch (sort) {
          case 'rating_desc':
            sorted.sort((a, b) => b.averageRating - a.averageRating)
            break
          case 'orders_desc':
            sorted.sort((a, b) => b.completedOrders - a.completedOrders)
            break
          case 'earnings_desc':
            sorted.sort((a, b) => Number(b.totalEarnings) - Number(a.totalEarnings))
            break
          case 'newest':
            sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            break
        }
        
        setCreators(sorted)
      } catch (err: any) {
        console.error('Failed to fetch creators:', err)
        setError(err.response?.data?.message || 'Failed to load creators')
      } finally {
        setLoading(false)
      }
    }

    fetchCreators()
  }, [search, track, sort])

  // Follow/Unfollow creator
  const toggleFollow = (creatorId: string) => {
    setFollowing(prev => {
      const newSet = new Set(prev)
      if (newSet.has(creatorId)) {
        newSet.delete(creatorId)
      } else {
        newSet.add(creatorId)
      }
      return newSet
    })
  }

  // Loading state
  if (isLoading || loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading creators...</p>
        </div>
      </div>
    )
  }

  // Not authenticated
  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Users className="h-16 w-16 text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold text-foreground mb-2">Sign in to view creators</h2>
        <p className="text-sm text-muted-foreground mb-6">
          Connect with verified creators and discover amazing projects.
        </p>
        <Button asChild>
          <Link href={`/login?redirect=/projecthub/creators`}>
            Sign in
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_320px]">
        <main className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Discover creators
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-5 text-muted-foreground">
              Find talented creators, explore their work, and connect with people who can help bring your ideas to life.
            </p>
          </div>

      <div className="rounded-xl border bg-card p-3 sm:p-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search creators, skills, or expertise..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="h-10 pl-9"
            />
          </div>
          <div className="flex gap-2">
            <Select value={track} onValueChange={setTrack}>
              <SelectTrigger className="h-10 w-full sm:w-[150px]">
                <SelectValue placeholder="Track" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All tracks</SelectItem>
                <SelectItem value="ACADEMIC">Academic</SelectItem>
                <SelectItem value="PRACTICAL">Practical</SelectItem>
                <SelectItem value="BOTH">Both</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={v => setSort(v as SortOption)}>
              <SelectTrigger className="h-10 w-full sm:w-[160px]">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            {creators.length} {creators.length === 1 ? 'creator' : 'creators'}
          </p>
          {(search || track !== 'all') && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs"
              onClick={() => { setSearch(''); setTrack('all') }}
            >
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {/* Creator Cards */}
      {creators.length === 0 ? (
        <div className="rounded-xl border bg-card">
          <EmptyState
            icon={Users}
            title="No creators found"
            description={
              search || track !== 'all'
                ? 'Try adjusting your search or filters.'
                : 'No creators have joined yet. Be the first!'
            }
            action={
              search || track !== 'all' ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setSearch(''); setTrack('all') }}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="space-y-3">
          {creators.map(creator => {
            const TrackIcon = TRACK_ICONS[creator.tracks] || Layers
            const isFollowing = following.has(creator.id)
            const hasProjects = creator.listings?.length || 0
            const fullName =
              `${creator.user?.firstName || ''} ${creator.user?.lastName || ''}`.trim() || 'Creator'

            return (
              <article
                key={creator.id}
                className="rounded-xl border bg-card p-4 transition-shadow hover:shadow-sm sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <Link href={`/projecthub/creators/${creator.id}`} className="shrink-0 self-start">
                    <CreatorAvatar
                      user={creator.user}
                      creatorId={creator.id}
                      isVerified={creator.isVerified}
                      size="lg"
                      showBadge={false}
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <Link
                          href={`/projecthub/creators/${creator.id}`}
                          className="group inline-flex max-w-full items-center gap-1.5"
                        >
                          <h2 className="truncate text-base font-semibold text-foreground group-hover:text-primary sm:text-lg">
                            {fullName}
                          </h2>
                          {creator.isVerified && (
                            <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                          )}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <TrackIcon className="h-3.5 w-3.5" />
                            {TRACK_LABELS[creator.tracks]}
                          </span>
                          {creator.availableForHire && (
                            <>
                              <span>·</span>
                              <span className="font-medium text-emerald-600">Available for hire</span>
                            </>
                          )}
                        </div>
                      </div>
                      <StarRating rating={creator.averageRating} showCount />
                    </div>

                    {creator.bio && (
                      <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted-foreground">
                        {creator.bio}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Briefcase className="h-3.5 w-3.5" />
                        {creator.completedOrders} orders
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5" />
                        {hasProjects} projects
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <TrendingUp className="h-3.5 w-3.5" />
                        {formatCurrency(creator.totalEarnings)} earned
                      </span>
                    </div>

                    {creator.skills?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {creator.skills.slice(0, 5).map(skill => (
                          <span
                            key={skill}
                            className="rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground"
                          >
                            {skill}
                          </span>
                        ))}
                        {creator.skills.length > 5 && (
                          <span className="px-1 py-1 text-[11px] text-muted-foreground">
                            +{creator.skills.length - 5} more
                          </span>
                        )}
                      </div>
                    )}

                    <div className="mt-4 flex flex-col gap-2 border-t pt-3 sm:flex-row sm:items-center sm:justify-between">
                      <span className="text-xs text-muted-foreground">
                        {creator.isVerified ? 'Verified creator' : 'ProjectHub creator'}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 sm:flex-none"
                          onClick={() => toggleFollow(creator.id)}
                        >
                          {isFollowing ? (
                            <>
                              <UserCheck className="mr-1.5 h-3.5 w-3.5" />
                              Following
                            </>
                          ) : (
                            <>
                              <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                              Follow
                            </>
                          )}
                        </Button>
                        <Button size="sm" className="flex-1 sm:flex-none" asChild>
                          <Link href={`/projecthub/creators/${creator.id}`}>
                            View profile
                            <ChevronRight className="ml-1 h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

        </main>

        <aside className="hidden space-y-4 lg:block">
          <div className="rounded-xl border bg-card p-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-semibold">Find the right creator</h2>
            </div>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Browse by expertise, check ratings and completed work, then open a profile to see what each creator offers.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <h2 className="text-sm font-semibold">Browse by expertise</h2>
            <div className="mt-3 space-y-1">
              {[
                { value: 'all', label: 'All creators', icon: Users },
                { value: 'ACADEMIC', label: 'Academic writers', icon: BookOpen },
                { value: 'PRACTICAL', label: 'Developers', icon: Code2 },
                { value: 'BOTH', label: 'Writers & developers', icon: Layers },
              ].map(item => {
                const Icon = item.icon
                const count =
                  item.value === 'all'
                    ? creators.length
                    : creators.filter(c => c.tracks === item.value).length

                return (
                  <button
                    key={item.value}
                    onClick={() => setTrack(item.value)}
                    className={cn(
                      'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors',
                      track === item.value
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:bg-muted'
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    <span className="text-xs">{count}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <h2 className="text-sm font-semibold">Want to offer your skills?</h2>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Create a creator profile and showcase your skills, projects, and expertise on ProjectHub.
            </p>
            <Button asChild size="sm" className="mt-3 w-full">
              <Link href="/projecthub/creator">Become a creator</Link>
            </Button>
          </div>
        </aside>
      </div>
    </div>
  )
}