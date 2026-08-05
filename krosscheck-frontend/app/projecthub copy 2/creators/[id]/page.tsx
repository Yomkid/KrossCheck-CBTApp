import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ChevronRight, BadgeCheck, Star, Download, Package,
  Globe, Github, Linkedin, MapPin, Clock, MessageSquare,
  ShieldCheck, Award, BookOpen, Code2, Layers,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/system/separator'
import { ProjectCard } from '@/components/projecthub/ProjectCard'
import { StarRating } from '@/components/projecthub/StarRating'
import { CreatorAvatar } from '@/components/projecthub/CreatorAvatar'
import { CategoryBadge } from '@/components/projecthub/CategoryBadge'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { MOCK_PROJECTS } from '@/lib/api/mock-data'
import { formatCurrency, formatNumber, timeAgo, cn } from '@/lib/utils/projecthub'
import type { ProjectType } from '@/types/1projecthub'

// Mock creator data keyed by id
const MOCK_CREATORS: Record<string, any> = {
  c1: {
    id: 'c1',
    userId: 'u1',
    bio: 'Final year project specialist with 3+ years of experience helping Nigerian university students build award-winning projects. I handle both the technical implementation and academic writeup — so you get a complete, ready-to-submit project. My projects have helped 200+ students across UNILAG, LASU, OAU, and Yabatech.',
    skills: ['Python', 'OpenCV', 'Flask', 'React', 'Node.js', 'MySQL', 'Academic writing', 'Research methodology'],
    tracks: 'BOTH',
    isVerified: true,
    verifiedAt: '2024-09-01T00:00:00Z',
    averageRating: 4.9,
    totalReviews: 34,
    totalEarnings: 284000,
    completedOrders: 29,
    totalListings: 3,
    portfolioLinks: ['https://github.com/adewale-dev', 'https://adewale.dev'],
    socialLinks: { github: 'adewale-dev', linkedin: 'adewale-okonkwo', website: 'https://adewale.dev' },
    availableForHire: true,
    responseTimeMins: 45,
    memberSince: '2024-08-15T00:00:00Z',
    user: { id: 'u1', firstName: 'Adewale', lastName: 'Okonkwo', avatar: null },
  },
}

const MOCK_REVIEWS = [
  { id: 'rv1', rating: 5, reviewerName: 'Tunde J.', comment: 'Exactly what I needed. The writeup was very detailed and the code ran without issues. My supervisor was impressed. Delivered 2 days early!', createdAt: '2024-10-20T00:00:00Z', projectTitle: 'Face Recognition Attendance System' },
  { id: 'rv2', rating: 5, reviewerName: 'Amaka N.', comment: 'Very professional. Communicated clearly at every stage and delivered on time. The setup guide was especially helpful.', createdAt: '2024-10-15T00:00:00Z', projectTitle: 'Student Result Management System' },
  { id: 'rv3', rating: 4, reviewerName: 'Bola K.', comment: 'Good project overall. Took a day to understand the code structure but everything was well organised and the writeup was thorough.', createdAt: '2024-09-28T00:00:00Z', projectTitle: 'AI Spam Detection System' },
  { id: 'rv4', rating: 5, reviewerName: 'Sola A.', comment: 'Best creator on the platform. I requested 2 revisions and both were handled within hours. 10/10 would recommend.', createdAt: '2024-09-18T00:00:00Z', projectTitle: 'Hospital Appointment System' },
]

const TRACK_LABELS: Record<string, string> = {
  ACADEMIC: 'Academic writer',
  PRACTICAL: 'Developer',
  BOTH: 'Writer & Developer',
}

const RATING_BREAKDOWN = [
  { stars: 5, count: 28, pct: 82 },
  { stars: 4, count: 5,  pct: 15 },
  { stars: 3, count: 1,  pct: 3  },
  { stars: 2, count: 0,  pct: 0  },
  { stars: 1, count: 0,  pct: 0  },
]

export default async function CreatorProfilePage({ params }: { params: { id: string } }) {
  const creator = MOCK_CREATORS[params.id] ?? MOCK_CREATORS['c1']
  if (!creator) notFound()

  const listings = MOCK_PROJECTS
    .filter(p => p.creatorId === params.id || true) // mock: show all
    .filter(p => p.status === 'PUBLISHED')
    .slice(0, 6)

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/projecthub" className="hover:text-foreground">Marketplace</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/projecthub?tab=store" className="hover:text-foreground">Creators</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground">{creator.user.firstName} {creator.user.lastName}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* ── LEFT: profile card ── */}
        <div className="space-y-4">
          {/* Profile card */}
          <div className="rounded-2xl border bg-card p-6 text-center space-y-3">
            <div className="flex justify-center">
              <CreatorAvatar
                user={creator.user}
                creatorId={creator.id}
                isVerified={creator.isVerified}
                size="lg"
                showBadge={false}
                className="h-20 w-20 text-2xl"
              />
            </div>

            <div>
              <div className="flex items-center justify-center gap-2 mb-1">
                <h1 className="text-lg font-bold text-foreground">
                  {creator.user.firstName} {creator.user.lastName}
                </h1>
                {creator.isVerified && (
                  <BadgeCheck className="h-5 w-5 text-emerald-500 flex-shrink-0" />
                )}
              </div>
              <p className="text-xs text-muted-foreground">{TRACK_LABELS[creator.tracks]}</p>
            </div>

            {creator.isVerified && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" /> Verified creator
              </span>
            )}

            {/* Rating */}
            <div className="flex items-center justify-center gap-1.5">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <span className="text-base font-bold text-foreground">{creator.averageRating.toFixed(1)}</span>
              <span className="text-xs text-muted-foreground">({creator.totalReviews} reviews)</span>
            </div>

            <Separator />

            {/* Stats */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Orders', value: creator.completedOrders },
                { label: 'Listings', value: creator.totalListings },
                { label: 'Response', value: creator.responseTimeMins ? `${creator.responseTimeMins}m` : 'Fast' },
              ].map(s => (
                <div key={s.label} className="text-center">
                  <p className="text-base font-bold text-foreground">{s.value}</p>
                  <p className="text-[10px] text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>

            <Separator />

            {/* Hire CTA */}
            <div className="space-y-2">
              {creator.availableForHire ? (
                <>
                  <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-600">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    Available for hire
                  </div>
                  <Button className="w-full" asChild>
                    <Link href={`/projecthub/requests/new`}>
                      <MessageSquare className="h-4 w-4 mr-2" /> Request project
                    </Link>
                  </Button>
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
          <div className="rounded-xl border bg-card p-4 space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Skills</p>
            <div className="flex flex-wrap gap-1.5">
              {creator.skills.map((s: string) => (
                <span key={s} className="rounded-full border bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">{s}</span>
              ))}
            </div>
          </div>

          {/* Info */}
          <div className="rounded-xl border bg-card p-4 space-y-2.5">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Details</p>
            {[
              { icon: Clock, label: `Member since ${new Date(creator.memberSince).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}` },
              { icon: Award, label: `${creator.completedOrders} completed orders` },
              creator.responseTimeMins && { icon: MessageSquare, label: `Avg response: ${creator.responseTimeMins} min` },
            ].filter(Boolean).map((item: any) => (
              <div key={item.label} className="flex items-center gap-2 text-xs text-muted-foreground">
                <item.icon className="h-3.5 w-3.5 flex-shrink-0" />
                {item.label}
              </div>
            ))}
          </div>

          {/* Social links */}
          {(creator.socialLinks?.github || creator.socialLinks?.linkedin || creator.socialLinks?.website) && (
            <div className="rounded-xl border bg-card p-4 space-y-2.5">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Links</p>
              <div className="space-y-2">
                {creator.socialLinks?.website && (
                  <a href={creator.socialLinks.website} target="_blank" rel="noreferrer"
                    className="flex items-center gap-2 text-xs text-primary hover:underline">
                    <Globe className="h-3.5 w-3.5" /> Personal website
                  </a>
                )}
                {creator.socialLinks?.github && (
                  <a href={`https://github.com/${creator.socialLinks.github}`} target="_blank" rel="noreferrer"
                    className="flex items-center gap-2 text-xs text-primary hover:underline">
                    <Github className="h-3.5 w-3.5" /> GitHub profile
                  </a>
                )}
                {creator.socialLinks?.linkedin && (
                  <a href={`https://linkedin.com/in/${creator.socialLinks.linkedin}`} target="_blank" rel="noreferrer"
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
          <section>
            <h2 className="text-sm font-semibold text-foreground mb-3">About</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{creator.bio}</p>
          </section>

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
                <Link href={`/projecthub?tab=store&creator=${creator.id}`}
                  className="text-xs text-primary hover:underline flex items-center gap-0.5">
                  See all <ChevronRight className="h-3 w-3" />
                </Link>
              )}
            </div>

            {listings.length === 0 ? (
              <EmptyState icon={Package} title="No listings yet" description="This creator hasn't published any projects yet." />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {listings.slice(0, 4).map(p => <ProjectCard key={p.id} project={p} />)}
              </div>
            )}
          </section>

          <Separator />

          {/* Reviews */}
          <section>
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h2 className="text-sm font-semibold text-foreground mb-0.5">
                  Reviews <span className="text-muted-foreground font-normal">({creator.totalReviews})</span>
                </h2>
              </div>

              {/* Rating breakdown */}
              <div className="space-y-1.5 min-w-[180px]">
                {RATING_BREAKDOWN.map(r => (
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
              {MOCK_REVIEWS.map(review => (
                <div key={review.id} className="flex items-start gap-3">
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground border">
                    {review.reviewerName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground">{review.reviewerName}</span>
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: review.rating }).map((_, i) => (
                            <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />
                          ))}
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground flex-shrink-0">{timeAgo(review.createdAt)}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground mb-1">Re: {review.projectTitle}</p>
                    <p className="text-sm text-muted-foreground leading-relaxed">{review.comment}</p>
                  </div>
                </div>
              ))}
            </div>

            {creator.totalReviews > MOCK_REVIEWS.length && (
              <button className="mt-4 text-xs text-primary hover:underline">
                Load more reviews →
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}