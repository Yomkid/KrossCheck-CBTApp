// /src/app/projecthub/projects/[slug]/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, BookOpen, Code2, Layers, Download, Star,
  BadgeCheck, Clock, FileText, Package, ShieldCheck,
  Heart, Share2, Eye, ChevronRight, Users, Loader2,
  AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Separator } from '@/components/system/separator'
import { CategoryBadge } from '@/components/projecthub/CategoryBadge'
import { CreatorAvatar } from '@/components/projecthub/CreatorAvatar'
import { StarRating } from '@/components/projecthub/StarRating'
import { projecthubService } from '@/lib/services/projecthub.service'
import { useAuth } from '@/contexts/AuthContext'
import { formatCurrency, formatNumber, timeAgo, cn } from '@/lib/utils/projecthub'
import type { HubProject, HubReview, HubProjectFile } from '@/types/projecthub'
import { useAuthGuard } from '@/hooks/useAuthGuard'

const DELIVERABLE_ICONS: Record<string, React.ElementType> = {
  PDF: FileText,
  DOCX: FileText,
  ZIP: Package,
  GITHUB_LINK: Code2,
  EXTERNAL_LINK: Code2,
  OTHER: FileText,
}

const CATEGORY_ICON_MAP = { ACADEMIC: BookOpen, PRACTICAL: Code2, HYBRID: Layers }
const THUMB_BG = { ACADEMIC: 'bg-blue-50', PRACTICAL: 'bg-emerald-50', HYBRID: 'bg-amber-50' }
const THUMB_ICON_COLOR = { ACADEMIC: 'text-blue-200', PRACTICAL: 'text-emerald-200', HYBRID: 'text-amber-200' }

interface PageProps {
  params: {
    slug: string
  }
}

export default function ProjectDetailPage({ params }: PageProps) {
  const router = useRouter()
  const { user } = useAuth()
  const { isAuthenticated } = useAuthGuard()

  // State
  const [project, setProject] = useState<HubProject | null>(null)
  const [reviews, setReviews] = useState<HubReview[]>([])
  const [deliverables, setDeliverables] = useState<HubProjectFile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [buying, setBuying] = useState(false)
  const [wishlisted, setWishlisted] = useState(false)

  // Load project data
  useEffect(() => {
    const fetchProject = async () => {
      try {
        setLoading(true)

        // First, list projects to find by slug
        const response = await projecthubService.projects.list({
          limit: 100,
          status: 'PUBLISHED',
        })

        // Find project by slug
        const found = response.items.find(p => p.slug === params.slug)

        if (!found) {
          setError('Project not found')
          setLoading(false)
          return
        }

        // Get full project details
        const fullProject = await projecthubService.projects.getOne(found.id)
        setProject(fullProject)

        // Set deliverables
        if (fullProject.deliverables) {
          setDeliverables(fullProject.deliverables)
        }

        // Set reviews
        if (fullProject.reviews) {
          setReviews(fullProject.reviews)
        }

      } catch (err: any) {
        console.error('Failed to fetch project:', err)
        setError(err.response?.data?.message || 'Failed to load project')
      } finally {
        setLoading(false)
      }
    }

    fetchProject()
  }, [params.slug])

  // Handle buy now
  // const handleBuyNow = async () => {
  //   if (!isAuthenticated) {
  //     router.push(`/login?redirect=/projecthub/projects/${params.slug}`)
  //     return
  //   }

  //   if (!project) return

  //   setBuying(true)
  //   try {
  //     const result = await projecthubService.store.buy(project.id)
  //     // Redirect to checkout or order page
  //     router.push(`/projecthub/orders/${result.orderId}`)
  //   } catch (err: any) {
  //     console.error('Failed to purchase project:', err)
  //     alert(err.response?.data?.message || 'Failed to purchase. Please try again.')
  //     setBuying(false)
  //   }
  // }

  // Update the handleBuyNow function
  const handleBuyNow = async () => {
    if (!isAuthenticated) {
      router.push(`/login?redirect=/projecthub/projects/${params.slug}`)
      return
    }

    if (!project) return

    setBuying(true)
    try {
      // ✅ Redirect to checkout page with project ID
      router.push(`/projecthub/checkout?project=${project.id}`)
    } catch (err: any) {
      console.error('Failed to initiate purchase:', err)
      alert(err.response?.data?.message || 'Failed to initiate purchase. Please try again.')
      setBuying(false)
    }
  }

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading project...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (error || !project) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-lg font-semibold text-foreground mb-2">Project not found</h2>
        <p className="text-sm text-muted-foreground mb-4">{error || 'The project you\'re looking for doesn\'t exist.'}</p>
        <Button asChild>
          <Link href="/projecthub">Back to marketplace</Link>
        </Button>
      </div>
    )
  }

  const Icon = CATEGORY_ICON_MAP[project.category] || BookOpen
  const discount = project.originalPrice
    ? Math.round(((project.originalPrice - project.price) / project.originalPrice) * 100)
    : null

  // Determine if user is the creator
  const isCreator = project.creator?.id === user?.id

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/projecthub" className="hover:text-foreground transition-colors">Marketplace</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href={`/projecthub?tab=store&category=${project.category}`} className="hover:text-foreground transition-colors">
          {project.category.charAt(0) + project.category.slice(1).toLowerCase()}
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground line-clamp-1">{project.title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* ── LEFT: main content ── */}
        <div className="lg:col-span-2 space-y-6">
          {/* Hero thumbnail */}
          <div className={`relative flex items-center justify-center h-52 rounded-2xl ${THUMB_BG[project.category]}`}>
            {project.thumbnailUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={project.thumbnailUrl}
                alt={project.title}
                className="w-full h-full object-cover rounded-2xl"
              />
            ) : (
              <Icon className={`h-20 w-20 ${THUMB_ICON_COLOR[project.category]}`} />
            )}
            <div className="absolute top-3 left-3 flex items-center gap-2">
              <CategoryBadge category={project.category} size="md" />
              {project.institutionLevel && (
                <span className="text-xs border rounded-full px-2.5 py-0.5 bg-background/80 backdrop-blur text-muted-foreground">
                  {project.institutionLevel}
                </span>
              )}
            </div>
            {project.isFeatured && (
              <span className="absolute top-3 right-3 text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-2.5 py-0.5">
                ⭐ Featured
              </span>
            )}
          </div>

          {/* Title & meta */}
          <div>
            <h1 className="text-xl font-bold text-foreground leading-snug mb-3">
              {project.title}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              {project.averageRating && (
                <StarRating rating={project.averageRating} reviews={project.totalReviews} />
              )}
              <span className="flex items-center gap-1">
                <Download className="h-3.5 w-3.5" />
                {project.totalSales} sales
              </span>
              <span className="flex items-center gap-1">
                <Eye className="h-3.5 w-3.5" />
                {formatNumber(project.viewCount)} views
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                Updated {timeAgo(project.updatedAt)}
              </span>
              {project.status && (
                <span className={cn(
                  'text-xs font-medium px-2 py-0.5 rounded-full',
                  project.status === 'PUBLISHED'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-muted text-muted-foreground border border-border'
                )}>
                  {project.status}
                </span>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <h2 className="text-sm font-semibold text-foreground mb-2">About this project</h2>
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
              {project.description}
            </p>
          </div>

          <Separator />

          {/* What you receive */}
          {deliverables.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-foreground mb-3">What you'll receive</h2>
              <div className="space-y-2">
                {deliverables.map((d, i) => {
                  const DIcon = DELIVERABLE_ICONS[d.type] ?? FileText
                  return (
                    <div key={i} className="flex items-start gap-3 rounded-xl border bg-muted/30 p-3.5">
                      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10">
                        <DIcon className="h-4.5 w-4.5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">{d.label}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {d.isPreview ? 'Preview' : 'Full content'}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className="text-[10px] font-medium bg-muted border rounded px-1.5 py-0.5 text-muted-foreground">
                          {d.type}
                        </span>
                        {d.sizeBytes && (
                          <p className="text-[10px] text-muted-foreground mt-1">
                            {(d.sizeBytes / 1024 / 1024).toFixed(1)} MB
                          </p>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Tech stack */}
          {project.techStack && project.techStack.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-foreground mb-3">Tech stack</h2>
              <div className="flex flex-wrap gap-2">
                {project.techStack.map(t => (
                  <span key={t} className="rounded-lg border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Tags */}
          {project.tags && project.tags.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-foreground mb-3">Tags</h2>
              <div className="flex flex-wrap gap-2">
                {project.tags.map(t => (
                  <Link
                    key={t}
                    href={`/projecthub?tab=store&search=${encodeURIComponent(t)}`}
                    className="rounded-full border px-3 py-1 text-xs text-muted-foreground hover:border-foreground/30 hover:text-foreground transition-colors"
                  >
                    #{t}
                  </Link>
                ))}
              </div>
            </div>
          )}

          <Separator />

          {/* Reviews */}
          {reviews.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-foreground">
                  Reviews ({project.totalReviews})
                </h2>
                {project.averageRating && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-xl font-bold text-foreground">{project.averageRating.toFixed(1)}</span>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${i < Math.round(project.averageRating ?? 0) ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/30'}`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="space-y-5">
                {reviews.slice(0, 5).map(r => (
                  <div key={r.id} className="flex items-start gap-3">
                    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                      {r.reviewerId.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium text-foreground">
                          User {r.reviewerId.slice(0, 6)}
                        </span>
                        <span className="text-xs text-muted-foreground">{timeAgo(r.createdAt)}</span>
                      </div>
                      <div className="flex items-center gap-0.5 mb-1.5">
                        {Array.from({ length: r.rating }).map((_, i) => (
                          <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                      {r.comment && (
                        <p className="text-sm text-muted-foreground leading-relaxed">{r.comment}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── RIGHT: Buy panel ── */}
        <div className="lg:sticky lg:top-20">
          <div className="rounded-2xl border bg-card shadow-sm p-5 space-y-4">
            {/* Price */}
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-foreground">{formatCurrency(project.price)}</span>
                {project.originalPrice && (
                  <span className="text-sm text-muted-foreground line-through">
                    {formatCurrency(project.originalPrice)}
                  </span>
                )}
              </div>
              {discount && discount > 0 && (
                <span className="text-xs font-medium text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-full px-2 py-0.5">
                  {discount}% off
                </span>
              )}
            </div>

            {/* CTAs */}
            <div className="space-y-2">
              {isCreator ? (
                <Button className="w-full" size="lg" disabled>
                  You are the creator
                </Button>
              ) : (
                <Button
                  className="w-full"
                  size="lg"
                  onClick={handleBuyNow}
                  disabled={buying || project.status !== 'PUBLISHED'}
                >
                  {buying ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : project.status !== 'PUBLISHED' ? (
                    'Not available'
                  ) : (
                    `Buy now — ${formatCurrency(project.price)}`
                  )}
                </Button>
              )}
              <Button variant="outline" className="w-full gap-2" onClick={() => setWishlisted(!wishlisted)}>
                <Heart className={cn('h-4 w-4', wishlisted && 'fill-red-500 text-red-500')} />
                {wishlisted ? 'Saved' : 'Save to wishlist'}
              </Button>
            </div>

            <Separator />

            {/* Features */}
            <div className="space-y-2.5">
              {[
                { icon: ShieldCheck, text: 'Secure escrow payment', color: 'text-emerald-500' },
                { icon: Download, text: 'Instant download after payment', color: 'text-blue-500' },
                { icon: BadgeCheck, text: `${project.licenseType?.replace('_', ' ').toLowerCase() || 'standard'} license`, color: 'text-violet-500' },
                { icon: Users, text: 'Creator support included', color: 'text-amber-500' },
              ].map(f => (
                <div key={f.text} className="flex items-center gap-2.5 text-sm">
                  <f.icon className={`h-4 w-4 flex-shrink-0 ${f.color}`} />
                  <span className="text-muted-foreground capitalize">{f.text}</span>
                </div>
              ))}
            </div>

            <Separator />

            {/* Creator card */}
            {project.creator && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Creator</p>
                <Link
                  href={`/projecthub/creators/${project.creator.id}`}
                  className="flex items-center gap-3 group"
                >
                  <CreatorAvatar
                    user={project.creator.user}
                    creatorId={project.creator.id}
                    isVerified={project.creator.isVerified}
                    size="lg"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                      {project.creator.user?.firstName} {project.creator.user?.lastName}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <StarRating
                        rating={project.creator.averageRating ?? 0}
                        showCount={false}
                      />
                      {project.creator.isVerified && (
                        <span className="flex items-center gap-0.5 text-emerald-600">
                          <BadgeCheck className="h-3 w-3" /> Verified
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                </Link>
              </div>
            )}

            {/* Share */}
            <Button
              variant="ghost"
              size="sm"
              className="w-full gap-2 text-muted-foreground"
              onClick={() => {
                if (navigator.share) {
                  navigator.share({
                    title: project.title,
                    text: project.shortDescription || project.description,
                    url: window.location.href,
                  })
                }
              }}
            >
              <Share2 className="h-3.5 w-3.5" />
              Share this project
            </Button>
          </div>

          {/* Also request custom */}
          <div className="mt-3 rounded-xl border border-dashed bg-muted/30 p-4 text-center">
            <p className="text-xs text-muted-foreground mb-2">
              Want this customised for your school or specific requirements?
            </p>
            <Link
              href={`/projecthub/requests/new?topic=${encodeURIComponent(project.title)}`}
              className="text-xs font-medium text-primary hover:underline"
            >
              Post a custom request →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}