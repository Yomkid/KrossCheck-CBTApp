// /src/app/projecthub/creators/[id]/page.tsx

'use client'

import { useState, useEffect, use } from 'react'  // ✅ Import 'use' from React
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ChevronRight, BadgeCheck, Star, Download, Package,
  Globe, Github, Linkedin, Clock, MessageSquare,
  ShieldCheck, Award, BookOpen, Code2, Layers,
  Loader2, AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Separator } from '@/components/system/separator'
import { ProjectCard } from '@/components/projecthub/ProjectCard'
import { StarRating } from '@/components/projecthub/StarRating'
import { CreatorAvatar } from '@/components/projecthub/CreatorAvatar'
import { CategoryBadge } from '@/components/projecthub/CategoryBadge'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { projecthubService } from '@/lib/services/projecthub.service'
import { useAuth } from '@/contexts/AuthContext'
import { formatCurrency, timeAgo, cn } from '@/lib/utils/projecthub'
import type { HubCreatorProfile, HubProject as ServiceHubProject, HubReview } from '@/lib/services/projecthub.service'
import type { CreatorTrack, HubProject } from '@/types/projecthub'
import { useAuthGuard } from '@/hooks/useAuthGuard'

// ✅ UUID validation helper
function isValidUUID(id: string): boolean {
  if (!id || typeof id !== 'string') return false
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  return uuidRegex.test(id)
}

const TRACK_LABELS: Record<CreatorTrack, string> = {
  ACADEMIC: 'Academic Writer',
  PRACTICAL: 'Developer',
  BOTH: 'Writer & Developer',
}

// ✅ PageProps with Promise params
interface PageProps {
  params: Promise<{
    id: string
  }>
}

export default function CreatorProfilePage({ params }: PageProps) {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const { isAuthenticated } = useAuthGuard()
  
  // ✅ Unwrap params using React's 'use' hook
  const unwrappedParams = use(params)
  const creatorId = unwrappedParams.id
  
  // State
  const [profile, setProfile] = useState<HubCreatorProfile | null>(null)
  const [listings, setListings] = useState<ServiceHubProject[]>([])
  const [reviews, setReviews] = useState<HubReview[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isFollowing, setIsFollowing] = useState(false)

  // ✅ Validate ID
  useEffect(() => {
    if (!creatorId || !isValidUUID(creatorId)) {
      setError(`Invalid creator ID: ${creatorId}`)
      setLoading(false)
      return
    }
  }, [creatorId])

  // ✅ Fetch profile
  useEffect(() => {
    const fetchProfile = async () => {
      // ✅ Don't fetch if no valid creatorId
      if (!creatorId || !isValidUUID(creatorId)) {
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError(null)

        // Get creator profile
        const profileData = await projecthubService.creator.getById(creatorId)
        setProfile(profileData)

        // Get creator's listings
        const allProjects = await projecthubService.projects.list({
          status: 'PUBLISHED',
          limit: 100,
        })
        const creatorProjects = allProjects.items.filter(p => p.creatorId === creatorId)
        setListings(creatorProjects.slice(0, 6))

        // Get creator's reviews
        const reviewsData = await projecthubService.creator.getReviews(creatorId, {
          limit: 10,
        })
        setReviews(reviewsData.items)

      } catch (err: any) {
        console.error('Failed to fetch creator profile:', err)
        setError(err.response?.data?.message || 'Failed to load creator profile')
        // If 404, redirect to marketplace
        if (err.response?.status === 404) {
          router.push('/projecthub')
        }
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [creatorId, router])

  // Follow/unfollow creator (placeholder)
  const toggleFollow = () => {
    setIsFollowing(!isFollowing)
  }

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading creator profile...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (error || !profile) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-2">Creator not found</h2>
        <p className="text-sm text-muted-foreground mb-4">{error || 'The creator you\'re looking for doesn\'t exist.'}</p>
        <Button asChild>
          <Link href="/projecthub">Back to marketplace</Link>
        </Button>
      </div>
    )
  }

  // ✅ Ensure we have a valid creatorId before rendering
  const safeCreatorId = profile.id || creatorId || ''

  // Calculate rating breakdown
  const ratingBreakdown = () => {
    const breakdown = [
      { stars: 5, count: 0, pct: 0 },
      { stars: 4, count: 0, pct: 0 },
      { stars: 3, count: 0, pct: 0 },
      { stars: 2, count: 0, pct: 0 },
      { stars: 1, count: 0, pct: 0 },
    ]
    
    if (reviews.length === 0) return breakdown
    
    reviews.forEach(r => {
      const idx = 5 - r.rating
      if (idx >= 0 && idx < 5) breakdown[idx].count++
    })
    
    breakdown.forEach(b => {
      b.pct = Math.round((b.count / reviews.length) * 100)
    })
    
    return breakdown
  }

  const ratingData = ratingBreakdown()

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/projecthub" className="hover:text-foreground">Marketplace</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/projecthub?tab=store" className="hover:text-foreground">Creators</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground">{profile.user?.firstName} {profile.user?.lastName}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* ── LEFT: profile card ── */}
        <div className="space-y-4">
          {/* Profile card */}
          <div className="rounded-2xl border bg-card p-6 text-center space-y-3">
            <div className="flex justify-center">
              <CreatorAvatar
                user={profile.user}
                creatorId={safeCreatorId}
                isVerified={profile.isVerified}
                size="lg"
                showBadge={false}
                className="h-20 w-20 text-2xl"
              />
            </div>

            <div>
              <div className="flex items-center justify-center gap-2 mb-1">
                <h1 className="text-lg font-bold text-foreground">
                  {profile.user?.firstName} {profile.user?.lastName}
                </h1>
                {profile.isVerified && (
                  <BadgeCheck className="h-5 w-5 text-emerald-500 flex-shrink-0" />
                )}
              </div>
              <p className="text-xs text-muted-foreground">{TRACK_LABELS[profile.tracks]}</p>
            </div>

            {profile.isVerified && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" /> Verified creator
              </span>
            )}

            {/* Rating */}
            <div className="flex items-center justify-center gap-1.5">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <span className="text-base font-bold text-foreground">{profile.averageRating.toFixed(1)}</span>
              <span className="text-xs text-muted-foreground">({profile.totalReviews} reviews)</span>
            </div>

            <Separator />

            {/* Stats */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Orders', value: profile.completedOrders },
                { label: 'Listings', value: listings.length },
                { label: 'Earnings', value: formatCurrency(profile.totalEarnings || 0) },
              ].map(s => (
                <div key={s.label} className="text-center">
                  <p className="text-base font-bold text-foreground">
                    {typeof s.value === 'number' && s.label === 'Earnings' 
                      ? formatCurrency(s.value) 
                      : s.value}
                  </p>
                  <p className="text-[10px] text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>

            <Separator />

            {/* Follow/Hire CTA */}
            <div className="space-y-2">
              {profile.availableForHire !== false ? (
                <>
                  <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-600">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    Available for hire
                  </div>
                  <div className="flex gap-2">
                    <Button className="flex-1" asChild>
                      <Link href={`/projecthub/requests/new`}>
                        <MessageSquare className="h-4 w-4 mr-2" /> Request project
                      </Link>
                    </Button>
                    <Button 
                      variant="outline" 
                      className="flex-1"
                      onClick={toggleFollow}
                    >
                      {isFollowing ? 'Following' : 'Follow'}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-muted-foreground/40" />
                  Not available right now
                </div>
              )}
            </div>
          </div>

          {/* Skills */}
          {profile.skills && profile.skills.length > 0 && (
            <div className="rounded-xl border bg-card p-4 space-y-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {profile.skills.map((s: string) => (
                  <span key={s} className="rounded-full border bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Info */}
          <div className="rounded-xl border bg-card p-4 space-y-2.5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Details</p>
            {[
              profile.createdAt && { icon: Clock, label: `Member since ${new Date(profile.createdAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}` },
              { icon: Award, label: `${profile.completedOrders} completed orders` },
              profile.responseTimeMins && { icon: MessageSquare, label: `Avg response: ${profile.responseTimeMins} min` },
            ].filter(Boolean).map((item: any) => (
              <div key={item.label} className="flex items-center gap-2 text-xs text-muted-foreground">
                <item.icon className="h-3.5 w-3.5 flex-shrink-0" />
                {item.label}
              </div>
            ))}
          </div>

          {/* Social links */}
          {profile.socialLinks && (
            <div className="rounded-xl border bg-card p-4 space-y-2.5">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Links</p>
              <div className="space-y-2">
                {profile.socialLinks.website && (
                  <a href={profile.socialLinks.website} target="_blank" rel="noreferrer"
                    className="flex items-center gap-2 text-xs text-primary hover:underline">
                    <Globe className="h-3.5 w-3.5" /> Personal website
                  </a>
                )}
                {profile.socialLinks.github && (
                  <a href={`https://github.com/${profile.socialLinks.github}`} target="_blank" rel="noreferrer"
                    className="flex items-center gap-2 text-xs text-primary hover:underline">
                    <Github className="h-3.5 w-3.5" /> GitHub profile
                  </a>
                )}
                {profile.socialLinks.linkedin && (
                  <a href={`https://linkedin.com/in/${profile.socialLinks.linkedin}`} target="_blank" rel="noreferrer"
                    className="flex items-center gap-2 text-xs text-primary hover:underline">
                    <Linkedin className="h-3.5 w-3.5" /> LinkedIn
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── RIGHT: main content ── */}
        <div className="lg:col-span-2 space-y-8">
          {/* Bio */}
          {profile.bio && (
            <section>
              <h2 className="text-sm font-semibold text-foreground mb-3">About</h2>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{profile.bio}</p>
            </section>
          )}

          <Separator />

          {/* Listings */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Projects for sale <span className="text-muted-foreground font-normal">({listings.length})</span>
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">Ready-made projects — instant download after purchase</p>
              </div>
              {listings.length > 3 && (
                <Link href={`/projecthub?tab=store&creator=${safeCreatorId}`}
                  className="text-xs text-primary hover:underline flex items-center gap-0.5">
                  See all <ChevronRight className="h-3 w-3" />
                </Link>
              )}
            </div>

            {listings.length === 0 ? (
              <EmptyState icon={Package} title="No listings yet" description="This creator hasn't published any projects yet." />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {listings.slice(0, 4).map(p => <ProjectCard key={p.id} project={p as HubProject} />)}
              </div>
            )}
          </section>

          <Separator />

          {/* Reviews */}
          {reviews.length > 0 && (
            <section>
              <div className="flex items-start justify-between gap-4 mb-5">
                <div>
                  <h2 className="text-sm font-semibold text-foreground mb-0.5">
                    Reviews <span className="text-muted-foreground font-normal">({profile.totalReviews})</span>
                  </h2>
                </div>

                {/* Rating breakdown */}
                <div className="space-y-1.5 min-w-[180px]">
                  {ratingData.map(r => (
                    <div key={r.stars} className="flex items-center gap-2 text-xs">
                      <span className="text-muted-foreground w-3">{r.stars}</span>
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400 flex-shrink-0" />
                      <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                        <div className="h-full rounded-full bg-amber-400" style={{ width: `${r.pct}%` }} />
                      </div>
                      <span className="text-muted-foreground w-6 text-right">{r.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-5">
                {reviews.map(review => (
                  <div key={review.id} className="flex items-start gap-3">
                    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground border">
                      {review.reviewerId.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-foreground">
                            User {review.reviewerId.slice(0, 6)}
                          </span>
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: review.rating }).map((_, i) => (
                              <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />
                            ))}
                          </div>
                        </div>
                        <span className="text-xs text-muted-foreground flex-shrink-0">{timeAgo(review.createdAt)}</span>
                      </div>
                      {review.projectId && (
                        <p className="text-[11px] text-muted-foreground mb-1">Project review</p>
                      )}
                      {review.comment && (
                        <p className="text-sm text-muted-foreground leading-relaxed">{review.comment}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {profile.totalReviews > reviews.length && (
                <button className="mt-4 text-xs text-primary hover:underline">
                  Load more reviews →
                </button>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  )
}