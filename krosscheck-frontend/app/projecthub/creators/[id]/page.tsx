// /src/app/projecthub/creators/[id]/page.tsx

'use client'

import { useState, useEffect, use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  BadgeCheck,
  Star,
  Globe,
  Github,
  Linkedin,
  Clock,
  MessageSquare,
  ShieldCheck,
  Award,
  Package,
  Layers,
  Loader2,
  AlertCircle,
  UserPlus,
  UserCheck,
  ChevronRight,
  BriefcaseBusiness,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Separator } from '@/components/system/separator'
import { ProjectCard } from '@/components/projecthub/ProjectCard'
import { CreatorAvatar } from '@/components/projecthub/CreatorAvatar'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { projecthubService } from '@/lib/services/projecthub.service'
import { formatCurrency, timeAgo } from '@/lib/utils/projecthub'
import type {
  HubCreatorProfile,
  HubProject as ServiceHubProject,
  HubReview,
} from '@/lib/services/projecthub.service'
import type { CreatorTrack, HubProject } from '@/types/projecthub'
import { useAuthGuard } from '@/hooks/useAuthGuard'

function isValidUUID(id: string): boolean {
  if (!id || typeof id !== 'string') return false
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
}

const TRACK_LABELS: Record<CreatorTrack, string> = {
  ACADEMIC: 'Academic Writer',
  PRACTICAL: 'Developer',
  BOTH: 'Writer & Developer',
}

interface PageProps {
  params: Promise<{ id: string }>
}

type ProfileWithCover = HubCreatorProfile & {
  coverImage?: string | null
}

export default function CreatorProfilePage({ params }: PageProps) {
  const router = useRouter()
  const { isAuthenticated } = useAuthGuard()
  const creatorId = use(params).id

  const [profile, setProfile] = useState<HubCreatorProfile | null>(null)
  const [listings, setListings] = useState<ServiceHubProject[]>([])
  const [reviews, setReviews] = useState<HubReview[]>([])
  const [suggested, setSuggested] = useState<HubCreatorProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isFollowing, setIsFollowing] = useState(false)
  const [activeTab, setActiveTab] = useState<'projects' | 'reviews' | 'about'>('projects')

  useEffect(() => {
    if (!creatorId || !isValidUUID(creatorId)) {
      setError(`Invalid creator ID: ${creatorId}`)
      setLoading(false)
      return
    }

    const fetchProfile = async () => {
      try {
        setLoading(true)
        setError(null)

        const profileData = await projecthubService.creator.getById(creatorId)
        setProfile(profileData)

        const [projectsData, reviewsData, creatorsData] = await Promise.all([
          projecthubService.projects.list({
            status: 'PUBLISHED',
            limit: 100,
          }),
          projecthubService.creator.getReviews(creatorId, { limit: 10 }),
          projecthubService.creator.list({ limit: 8 }),
        ])

        setListings(
          projectsData.items.filter((project) => project.creatorId === creatorId).slice(0, 6),
        )
        setReviews(reviewsData.items)
        setSuggested(creatorsData.items.filter((c) => c.id !== creatorId).slice(0, 3))
      } catch (err: any) {
        console.error('Failed to fetch creator profile:', err)
        setError(err.response?.data?.message || 'Failed to load creator profile')

        if (err.response?.status === 404) {
          router.push('/projecthub')
        }
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [creatorId, router])

  const toggleFollow = () => setIsFollowing((current) => !current)

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading creator profile...</p>
        </div>
      </div>
    )
  }

  if (error || !profile) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="max-w-sm text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <AlertCircle className="h-6 w-6 text-muted-foreground" />
          </div>
          <h2 className="text-xl font-semibold text-foreground">Creator not found</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {error || "The creator you're looking for doesn't exist."}
          </p>
          <Button className="mt-5" variant="outline" asChild>
            <Link href="/projecthub">Back to ProjectHub</Link>
          </Button>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="max-w-sm text-center">
          <h2 className="text-xl font-semibold text-foreground">Sign in to view this creator</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in to connect with creators and request projects.
          </p>
          <Button className="mt-5" asChild>
            <Link href={`/login?redirect=/projecthub/creators/${creatorId}`}>Sign in</Link>
          </Button>
        </div>
      </div>
    )
  }

  const safeCreatorId = profile.id || creatorId
  const creatorName = `${profile.user?.firstName || ''} ${profile.user?.lastName || ''}`.trim() || 'Creator'
  const profileWithCover = profile as ProfileWithCover
  const hasProjects = listings.length > 0
  const hasReviews = reviews.length > 0

  const ratingBreakdown = [5, 4, 3, 2, 1].map((stars) => {
    const count = reviews.filter((review) => review.rating === stars).length
    return {
      stars,
      count,
      pct: reviews.length ? Math.round((count / reviews.length) * 100) : 0,
    }
  })

  return (
    <div className="mx-auto w-full max-w-6xl pb-10">
      {/* Top navigation */}
      <div className="mb-3 flex items-center gap-2 px-1 text-xs text-muted-foreground">
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>
        <span>/</span>
        <Link href="/projecthub/creators" className="hover:text-foreground">
          Creators
        </Link>
        <span>/</span>
        <span className="truncate">{creatorName}</span>
      </div>

      {/* Center feed + right discovery sidebar (matches your existing app shell's own left nav) */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <main className="min-w-0 space-y-4">
          {/* Profile header card, constrained to the center column */}
          <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
            <div className="relative h-32 overflow-hidden sm:h-40">
              {profileWithCover.coverImage ? (
                <img
                  src={profileWithCover.coverImage}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="relative h-full w-full bg-gradient-to-br from-emerald-100 via-green-50 to-teal-100">
                  <div className="absolute -right-10 -top-20 h-64 w-64 rounded-full bg-emerald-200/50 blur-3xl" />
                  <div className="absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-white/70 blur-3xl" />
                  <div className="absolute bottom-0 left-0 h-px w-full bg-emerald-200/60" />
                </div>
              )}
            </div>

            <div className="relative px-4 pb-4 sm:px-6 sm:pb-5">
              {/* Avatar + action buttons stay side-by-side at every breakpoint */}
              <div className="flex items-end justify-between gap-2">
                <CreatorAvatar
                  user={profile.user}
                  creatorId={safeCreatorId}
                  isVerified={profile.isVerified}
                  size="xl"
                  showBadge={false}
                  className="-mt-12 flex-shrink-0 border-4 border-card bg-card shadow-sm sm:-mt-14"
                />

                <div className="flex flex-shrink-0 gap-1.5 pb-1 sm:gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={toggleFollow}
                    className="rounded-full px-3 text-xs sm:px-4 sm:text-sm"
                  >
                    {isFollowing ? (
                      <>
                        <UserCheck className="mr-1 h-3.5 w-3.5 sm:mr-1.5 sm:h-4 sm:w-4" /> Following
                      </>
                    ) : (
                      <>
                        <UserPlus className="mr-1 h-3.5 w-3.5 sm:mr-1.5 sm:h-4 sm:w-4" /> Follow
                      </>
                    )}
                  </Button>
                  {profile.availableForHire !== false && (
                    <Button size="sm" asChild className="rounded-full px-3 text-xs sm:px-4 sm:text-sm">
                      <Link href="/projecthub/requests/new">
                        <MessageSquare className="mr-1 h-3.5 w-3.5 sm:mr-1.5 sm:h-4 sm:w-4" /> Request project
                      </Link>
                    </Button>
                  )}
                </div>
              </div>

              <div className="mt-3">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    {creatorName}
                  </h1>
                  {profile.isVerified && (
                    <BadgeCheck className="h-5 w-5 text-emerald-500" aria-label="Verified creator" />
                  )}
                </div>

                <p className="mt-0.5 text-sm text-muted-foreground">
                  {TRACK_LABELS[profile.tracks]}
                </p>

                {profile.bio && (
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-foreground/80">
                    {profile.bio}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                  {profile.availableForHire !== false && (
                    <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" /> Available for hire
                    </span>
                  )}
                  {profile.responseTimeMins && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      Responds in ~{profile.responseTimeMins} min
                    </span>
                  )}
                  {profile.createdAt && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      Joined {new Date(profile.createdAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}
                    </span>
                  )}
                </div>
              </div>

              {/* Compact social proof — not dashboard stats */}
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-4 text-sm">
                <span>
                  <strong className="text-foreground">{profile.completedOrders}</strong>{' '}
                  <span className="text-muted-foreground">completed orders</span>
                </span>
                <span>
                  <strong className="text-foreground">{listings.length}</strong>{' '}
                  <span className="text-muted-foreground">projects</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <strong className="text-foreground">{profile.averageRating.toFixed(1)}</strong>
                  <span className="text-muted-foreground">({profile.totalReviews})</span>
                </span>
              </div>

              {/* Profile tabs */}
              <div className="-mb-4 mt-4 flex overflow-x-auto border-t scrollbar-none">
                {[
                  { id: 'projects' as const, label: 'Projects', count: listings.length },
                  { id: 'reviews' as const, label: 'Reviews', count: profile.totalReviews },
                  { id: 'about' as const, label: 'About' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative whitespace-nowrap px-5 py-4 text-sm font-medium transition-colors ${
                      activeTab === tab.id
                        ? 'text-foreground after:absolute after:inset-x-4 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {tab.label}
                    {typeof tab.count === 'number' && (
                      <span className="ml-1 text-xs text-muted-foreground">{tab.count}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {activeTab === 'projects' && (
            <section className="rounded-xl border bg-card p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-foreground">Projects</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Ready-made work published by {creatorName.split(' ')[0]}
                  </p>
                </div>
                {listings.length > 4 && (
                  <Link
                    href={`/projecthub?tab=store&creator=${safeCreatorId}`}
                    className="inline-flex items-center gap-0.5 text-xs font-medium text-primary hover:underline"
                  >
                    See all <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              {!hasProjects ? (
                <EmptyState
                  icon={Package}
                  title="No projects yet"
                  description="This creator hasn't published any projects yet."
                />
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {listings.slice(0, 4).map((project) => (
                    <ProjectCard key={project.id} project={project as HubProject} />
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'reviews' && (
            <section className="rounded-xl border bg-card p-4 sm:p-5">
              <div className="flex flex-col gap-5 sm:flex-row sm:justify-between">
                <div>
                  <h2 className="font-semibold text-foreground">Reviews</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Feedback from people who have worked with this creator
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-foreground">{profile.averageRating.toFixed(1)}</p>
                    <div className="flex justify-center">
                      {Array.from({ length: 5 }).map((_, index) => (
                        <Star key={index} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{profile.totalReviews} reviews</p>
                  </div>
                  {reviews.length > 0 && (
                    <div className="hidden w-44 space-y-1.5 sm:block">
                      {ratingBreakdown.map((rating) => (
                        <div key={rating.stars} className="flex items-center gap-1.5 text-[10px]">
                          <span className="w-2 text-muted-foreground">{rating.stars}</span>
                          <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full bg-amber-400" style={{ width: `${rating.pct}%` }} />
                          </div>
                          <span className="w-4 text-right text-muted-foreground">{rating.count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <Separator className="my-5" />

              {!hasReviews ? (
                <EmptyState
                  icon={Star}
                  title="No reviews yet"
                  description="Reviews will appear here after completed projects."
                />
              ) : (
                <div className="divide-y">
                  {reviews.map((review) => (
                    <article key={review.id} className="flex gap-3 py-4 first:pt-0 last:pb-0">
                      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border bg-muted text-xs font-semibold text-muted-foreground">
                        {review.reviewerId.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-sm font-semibold text-foreground">
                            User {review.reviewerId.slice(0, 6)}
                          </span>
                          <span className="text-xs text-muted-foreground">· {timeAgo(review.createdAt)}</span>
                        </div>
                        <div className="mt-1 flex items-center gap-0.5">
                          {Array.from({ length: review.rating }).map((_, index) => (
                            <Star key={index} className="h-3 w-3 fill-amber-400 text-amber-400" />
                          ))}
                        </div>
                        {review.comment && (
                          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                            {review.comment}
                          </p>
                        )}
                        {review.projectId && (
                          <p className="mt-2 text-[11px] text-muted-foreground">Project review</p>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'about' && (
            <section className="space-y-4">
              <div className="rounded-xl border bg-card p-4 sm:p-5">
                <h2 className="font-semibold text-foreground">About {creatorName.split(' ')[0]}</h2>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                  {profile.bio || 'This creator has not added a bio yet.'}
                </p>
              </div>

              {profile.skills?.length > 0 && (
                <div className="rounded-xl border bg-card p-4 sm:p-5">
                  <h2 className="font-semibold text-foreground">Skills & expertise</h2>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {profile.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border bg-muted/50 px-3 py-1.5 text-xs font-medium text-muted-foreground"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </main>

        {/* Right discovery sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-4">
          <section className="rounded-xl border bg-card p-4">
            <h2 className="text-sm font-semibold text-foreground">You might like</h2>
            <div className="mt-3 space-y-3">
              {suggested.length > 0 ? (
                suggested.map((creator) => {
                  const name =
                    `${creator.user?.firstName || ''} ${creator.user?.lastName || ''}`.trim() ||
                    'Creator'
                  return (
                    <Link
                      key={creator.id}
                      href={`/projecthub/creators/${creator.id}`}
                      className="-mx-1 flex items-center gap-2.5 rounded-lg px-1 py-1 hover:bg-muted"
                    >
                      <CreatorAvatar
                        user={creator.user}
                        creatorId={creator.id}
                        isVerified={creator.isVerified}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-foreground">{name}</p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {TRACK_LABELS[creator.tracks]}
                        </p>
                      </div>
                      {creator.averageRating > 0 && (
                        <span className="flex flex-shrink-0 items-center gap-0.5 text-[11px] text-muted-foreground">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {creator.averageRating.toFixed(1)}
                        </span>
                      )}
                    </Link>
                  )
                })
              ) : (
                <p className="text-xs text-muted-foreground">No other creators to show yet.</p>
              )}
            </div>
            <Separator className="my-3" />
            <Link
              href="/projecthub/creators"
              className="flex items-center justify-center gap-0.5 text-xs font-medium text-primary hover:underline"
            >
              See more <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </section>

          {profile.skills?.length > 0 && (
            <section className="rounded-xl border bg-card p-4">
              <h2 className="text-sm font-semibold text-foreground">Skills</h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {profile.skills.slice(0, 10).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full border bg-muted/50 px-2.5 py-1 text-[11px] text-muted-foreground"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-xl border bg-card p-4">
            <h2 className="text-sm font-semibold text-foreground">Creator details</h2>
            <div className="mt-3 space-y-3">
              {profile.isVerified && (
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 text-emerald-500" />
                  <div>
                    <p className="text-xs font-medium text-foreground">Verified creator</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">Identity and creator profile verified</p>
                  </div>
                </div>
              )}
              <div className="flex items-start gap-2.5">
                <BriefcaseBusiness className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs font-medium text-foreground">{profile.completedOrders} completed orders</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">Successful ProjectHub work</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Layers className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs font-medium text-foreground">{listings.length} published projects</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">Available in the marketplace</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Award className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs font-medium text-foreground">{formatCurrency(profile.totalEarnings || 0)} earned</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">From completed ProjectHub orders</p>
                </div>
              </div>
            </div>
          </section>

          {profile.socialLinks && (
            <section className="rounded-xl border bg-card p-4">
              <h2 className="text-sm font-semibold text-foreground">Links</h2>
              <div className="mt-3 space-y-2.5">
                {profile.socialLinks.website && (
                  
                    <a href={profile.socialLinks.website}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 text-xs text-primary hover:underline"
                  >
                    <Globe className="h-3.5 w-3.5" /> Website
                  </a>
                )}
                {profile.socialLinks.github && (
                  
                    <a href={`https://github.com/${profile.socialLinks.github}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 text-xs text-primary hover:underline"
                  >
                    <Github className="h-3.5 w-3.5" /> GitHub
                  </a>
                )}
                {profile.socialLinks.linkedin && (
                  
                    <a href={`https://linkedin.com/in/${profile.socialLinks.linkedin}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 text-xs text-primary hover:underline"
                  >
                    <Linkedin className="h-3.5 w-3.5" /> LinkedIn
                  </a>
                )}
              </div>
            </section>
          )}

          <section className="rounded-xl border bg-muted/30 p-4">
            <p className="text-sm font-semibold text-foreground">Looking for a creator?</p>
            <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
              Browse more verified creators or post a project request and let creators apply.
            </p>
            <div className="mt-3 space-y-2">
              <Button variant="outline" size="sm" className="w-full" asChild>
                <Link href="/projecthub/creators">Explore creators</Link>
              </Button>
              <Button size="sm" className="w-full" asChild>
                <Link href="/projecthub/requests/new">Post a request</Link>
              </Button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}