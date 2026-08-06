// /src/app/projecthub/creators/page.tsx

'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Search, Filter, Users, BadgeCheck, Star, 
  Briefcase, BookOpen, Code2, Layers,
  Loader2, ChevronRight, MapPin, Clock,
  TrendingUp, Sparkles, UserPlus, UserCheck,
  LayoutGrid, List,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { Badge } from '@/components/system/badge'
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
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, isLoading } = useAuth()
  const { isAuthenticated } = useAuthGuard()
  
  // State
  const [creators, setCreators] = useState<HubCreatorProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [track, setTrack] = useState<string>('all')
  const [sort, setSort] = useState<SortOption>('rating_desc')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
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

  // Stats
  const totalCreators = creators.length
  const verifiedCount = creators.filter(c => c.isVerified).length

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
      {/* Header */}
      <div>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Platform Creators</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Discover and connect with talented verified creators
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="gap-1">
              <Users className="h-3.5 w-3.5" />
              {totalCreators} creators
            </Badge>
            <Badge variant="outline" className="gap-1 bg-emerald-50 border-emerald-200">
              <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
              {verifiedCount} verified
            </Badge>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { 
            label: 'Total Creators', 
            value: totalCreators, 
            icon: Users,
            color: 'text-blue-600' 
          },
          { 
            label: 'Verified', 
            value: verifiedCount, 
            icon: BadgeCheck,
            color: 'text-emerald-600' 
          },
          { 
            label: 'Available for Hire', 
            value: creators.filter(c => c.availableForHire).length, 
            icon: Briefcase,
            color: 'text-amber-600' 
          },
          { 
            label: 'New This Week', 
            value: creators.filter(c => {
              const weekAgo = new Date()
              weekAgo.setDate(weekAgo.getDate() - 7)
              return new Date(c.createdAt) > weekAgo
            }).length, 
            icon: TrendingUp,
            color: 'text-violet-600' 
          },
        ].map(s => (
          <div key={s.label} className="rounded-xl border bg-card p-4">
            <div className="flex items-center gap-2">
              <s.icon className={cn('h-4 w-4', s.color)} />
              <p className="text-2xl font-bold text-foreground">{s.value}</p>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search creators by name or skills..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        
        <div className="flex gap-2">
          <Select value={track} onValueChange={setTrack}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Track" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tracks</SelectItem>
              <SelectItem value="ACADEMIC">Academic</SelectItem>
              <SelectItem value="PRACTICAL">Practical</SelectItem>
              <SelectItem value="BOTH">Both</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sort} onValueChange={(v) => setSort(v as SortOption)}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map(opt => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex border rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('grid')}
              className={cn(
                'p-2 transition-colors',
                viewMode === 'grid' ? 'bg-primary text-primary-foreground' : 'bg-background text-muted-foreground hover:bg-muted'
              )}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={cn(
                'p-2 transition-colors',
                viewMode === 'list' ? 'bg-primary text-primary-foreground' : 'bg-background text-muted-foreground hover:bg-muted'
              )}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Creator Cards */}
      {creators.length === 0 ? (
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
                onClick={() => {
                  setSearch('')
                  setTrack('all')
                }}
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className={cn(
          'grid gap-4',
          viewMode === 'grid' 
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
            : 'grid-cols-1'
        )}>
          {creators.map((creator) => {
            const TrackIcon = TRACK_ICONS[creator.tracks] || Layers
            const isFollowing = following.has(creator.id)
            const hasProjects = creator.listings?.length || 0

            return (
              <div
                key={creator.id}
                className={cn(
                  'group rounded-xl border bg-card hover:shadow-md transition-all',
                  viewMode === 'list' && 'flex items-start gap-4 p-4'
                )}
              >
                {viewMode === 'grid' ? (
                  // Grid View
                  <div className="p-4 space-y-3">
                    {/* Avatar & Badge */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <CreatorAvatar
                          user={creator.user}
                          creatorId={creator.id}
                          isVerified={creator.isVerified}
                          size="lg"
                          showBadge={false}
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="font-semibold text-foreground line-clamp-1">
                              {creator.user?.firstName} {creator.user?.lastName}
                            </p>
                            {creator.isVerified && (
                              <BadgeCheck className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                            )}
                          </div>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <TrackIcon className="h-3 w-3" />
                            {TRACK_LABELS[creator.tracks]}
                          </div>
                        </div>
                      </div>
                      <StarRating rating={creator.averageRating} showCount />
                    </div>

                    {/* Stats */}
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Briefcase className="h-3.5 w-3.5" />
                        {creator.completedOrders} orders
                      </span>
                      <span className="flex items-center gap-1">
                        <TrendingUp className="h-3.5 w-3.5" />
                        {formatCurrency(creator.totalEarnings)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5" />
                        {hasProjects} projects
                      </span>
                    </div>

                    {/* Skills */}
                    {creator.skills && creator.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {creator.skills.slice(0, 4).map(skill => (
                          <span 
                            key={skill} 
                            className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground"
                          >
                            {skill}
                          </span>
                        ))}
                        {creator.skills.length > 4 && (
                          <span className="text-[10px] text-muted-foreground">
                            +{creator.skills.length - 4}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Availability */}
                    <div className="flex items-center gap-2">
                      {creator.availableForHire ? (
                        <span className="text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                          Available for hire
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                          Not available
                        </span>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 pt-2 border-t">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => toggleFollow(creator.id)}
                      >
                        {isFollowing ? (
                          <>
                            <UserCheck className="h-3.5 w-3.5 mr-1.5" />
                            Following
                          </>
                        ) : (
                          <>
                            <UserPlus className="h-3.5 w-3.5 mr-1.5" />
                            Follow
                          </>
                        )}
                      </Button>
                      <Button size="sm" className="flex-1" asChild>
                        <Link href={`/projecthub/creators/${creator.id}`}>
                          View Profile
                          <ChevronRight className="h-3.5 w-3.5 ml-1" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                ) : (
                  // List View
                  <div className="flex-1 p-4 flex items-center gap-4">
                    <CreatorAvatar
                      user={creator.user}
                      creatorId={creator.id}
                      isVerified={creator.isVerified}
                      size="lg"
                      showBadge={false}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-foreground">
                          {creator.user?.firstName} {creator.user?.lastName}
                        </p>
                        {creator.isVerified && (
                          <BadgeCheck className="h-4 w-4 text-emerald-500" />
                        )}
                        <span className="text-xs text-muted-foreground">
                          · {TRACK_LABELS[creator.tracks]}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {creator.averageRating.toFixed(1)}
                        </span>
                        <span>{creator.completedOrders} orders</span>
                        <span>{formatCurrency(creator.totalEarnings)}</span>
                        {creator.availableForHire && (
                          <span className="text-emerald-600">Available</span>
                        )}
                      </div>
                      {creator.skills && creator.skills.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {creator.skills.slice(0, 4).map(skill => (
                            <span key={skill} className="text-[10px] text-muted-foreground">
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => toggleFollow(creator.id)}
                      >
                        {isFollowing ? 'Following' : 'Follow'}
                      </Button>
                      <Button size="sm" asChild>
                        <Link href={`/projecthub/creators/${creator.id}`}>
                          View
                        </Link>
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}