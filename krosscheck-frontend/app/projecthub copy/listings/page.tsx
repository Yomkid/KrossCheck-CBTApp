import Link from 'next/link'
import {
  Plus, Layers, Eye, Download, Star,
  MoreHorizontal, Pencil, ToggleLeft, ToggleRight, Trash2,
  TrendingUp, Package,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/system/dropdown-menu'
import { CategoryBadge } from '@/components/projecthub/CategoryBadge'
import { StarRating } from '@/components/projecthub/StarRating'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { formatCurrency, formatNumber, timeAgo, cn } from '@/lib/utils/projecthub'
import type { HubProject } from '@/types/1projecthub'

const MOCK_MY_LISTINGS: HubProject[] = [
  {
    id: 'p1', creatorId: 'c1', slug: 'face-recognition-attendance-system',
    title: 'Face Recognition Attendance System with Full BSc Writeup',
    description: '', shortDescription: 'Complete FYP with writeup',
    category: 'HYBRID', tags: ['Python', 'OpenCV', 'BSc'],
    price: 18000, originalPrice: 24000, licenseType: 'NON_EXCLUSIVE',
    institutionLevel: 'BSc', techStack: ['Python', 'OpenCV', 'Flask'],
    chapters: 5, pageCount: 78, status: 'PUBLISHED', isFeatured: true,
    totalSales: 47, averageRating: 4.9, totalReviews: 23, viewCount: 412,
    thumbnailUrl: null, publishedAt: '2024-10-01T00:00:00Z',
    createdAt: '2024-09-28T00:00:00Z', updatedAt: '2024-11-01T00:00:00Z',
  },
  {
    id: 'p2', creatorId: 'c1', slug: 'student-result-management-system',
    title: 'Student Result Management System + Full Writeup',
    description: '', shortDescription: 'React + Node.js result system',
    category: 'HYBRID', tags: ['React', 'Node.js', 'BSc'],
    price: 22000, originalPrice: null, licenseType: 'NON_EXCLUSIVE',
    institutionLevel: 'BSc', techStack: ['React', 'Node.js', 'MongoDB'],
    chapters: 5, pageCount: 92, status: 'PUBLISHED', isFeatured: true,
    totalSales: 11, averageRating: 5.0, totalReviews: 11, viewCount: 198,
    thumbnailUrl: null, publishedAt: '2024-10-10T00:00:00Z',
    createdAt: '2024-10-05T00:00:00Z', updatedAt: '2024-11-05T00:00:00Z',
  },
  {
    id: 'p3', creatorId: 'c1', slug: 'ai-spam-detection-system-report',
    title: 'AI-Powered Spam Detection System + Chapter 1–5 Report',
    description: '', shortDescription: 'ML spam classifier with report',
    category: 'HYBRID', tags: ['Python', 'ML', 'BSc'],
    price: 25000, originalPrice: null, licenseType: 'NON_EXCLUSIVE',
    institutionLevel: 'BSc', techStack: ['Python', 'TensorFlow', 'Flask'],
    chapters: 5, pageCount: 88, status: 'PUBLISHED', isFeatured: false,
    totalSales: 9, averageRating: 4.9, totalReviews: 9, viewCount: 167,
    thumbnailUrl: null, publishedAt: '2024-10-25T00:00:00Z',
    createdAt: '2024-10-20T00:00:00Z', updatedAt: '2024-11-08T00:00:00Z',
  },
  {
    id: 'p4', creatorId: 'c1', slug: 'library-management-system-draft',
    title: 'Library Management System with Borrowing & Fines',
    description: '', shortDescription: 'PHP library system draft',
    category: 'PRACTICAL', tags: ['PHP', 'MySQL'],
    price: 14000, originalPrice: null, licenseType: 'NON_EXCLUSIVE',
    institutionLevel: 'HND', techStack: ['PHP', 'MySQL', 'Bootstrap'],
    chapters: null, pageCount: null, status: 'DRAFT', isFeatured: false,
    totalSales: 0, averageRating: null, totalReviews: 0, viewCount: 0,
    thumbnailUrl: null, publishedAt: null,
    createdAt: '2024-11-10T00:00:00Z', updatedAt: '2024-11-12T00:00:00Z',
  },
]

const STATUS_TABS = [
  { value: 'all', label: 'All listings' },
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'DRAFT', label: 'Drafts' },
  { value: 'ARCHIVED', label: 'Archived' },
]

interface PageProps {
  searchParams: { status?: string }
}

export default function ListingsPage({ searchParams }: PageProps) {
  const filter = searchParams.status ?? 'all'
  const listings = filter === 'all'
    ? MOCK_MY_LISTINGS
    : MOCK_MY_LISTINGS.filter(l => l.status === filter)

  const totals = {
    sales: MOCK_MY_LISTINGS.reduce((s, l) => s + l.totalSales, 0),
    views: MOCK_MY_LISTINGS.reduce((s, l) => s + l.viewCount, 0),
    revenue: MOCK_MY_LISTINGS.reduce((s, l) => s + l.price * l.totalSales, 0),
    published: MOCK_MY_LISTINGS.filter(l => l.status === 'PUBLISHED').length,
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">My listings</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage your project store listings</p>
        </div>
        <Button asChild>
          <Link href="/projecthub/listings/new">
            <Plus className="h-4 w-4 mr-2" /> New listing
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Published', value: totals.published.toString(), icon: Layers },
          { label: 'Total sales', value: totals.sales.toString(), icon: Download },
          { label: 'Total views', value: formatNumber(totals.views), icon: Eye },
          { label: 'Revenue', value: formatCurrency(totals.revenue * 0.8), icon: TrendingUp },
        ].map(s => (
          <div key={s.label} className="rounded-xl border bg-card p-4 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 flex-shrink-0">
              <s.icon className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-lg font-bold text-foreground">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Status filter tabs */}
      <div className="flex items-center gap-1 rounded-xl bg-muted p-1 w-fit">
        {STATUS_TABS.map(tab => (
          <Link
            key={tab.value}
            href={tab.value === 'all' ? '/projecthub/listings' : `/projecthub/listings?status=${tab.value}`}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-medium transition-all',
              filter === tab.value
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {tab.label}
            {tab.value !== 'all' && (
              <span className="ml-1.5 text-[10px] text-muted-foreground">
                ({MOCK_MY_LISTINGS.filter(l => l.status === tab.value).length})
              </span>
            )}
          </Link>
        ))}
      </div>

      {/* Listings */}
      {listings.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No listings here"
          description={filter === 'DRAFT' ? 'Start a new listing to see it here.' : 'No listings match this filter.'}
          action={
            <Button asChild size="sm">
              <Link href="/projecthub/listings/new">Create a listing</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {listings.map(listing => (
            <div
              key={listing.id}
              className="flex items-center gap-4 rounded-xl border bg-card p-4 hover:border-foreground/20 transition-colors"
            >
              {/* Thumbnail placeholder */}
              <div className={cn(
                'flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl text-2xl',
                listing.category === 'ACADEMIC' ? 'bg-blue-50'
                  : listing.category === 'PRACTICAL' ? 'bg-emerald-50'
                  : 'bg-amber-50',
              )}>
                <Layers className={cn(
                  'h-6 w-6',
                  listing.category === 'ACADEMIC' ? 'text-blue-300'
                    : listing.category === 'PRACTICAL' ? 'text-emerald-300'
                    : 'text-amber-300',
                )} />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-medium text-foreground line-clamp-1">{listing.title}</p>
                  {listing.isFeatured && (
                    <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-1.5 py-px flex-shrink-0">
                      ⭐ Featured
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <CategoryBadge category={listing.category} />
                  {listing.institutionLevel && <span>{listing.institutionLevel}</span>}
                  {listing.averageRating && (
                    <StarRating rating={listing.averageRating} reviews={listing.totalReviews} />
                  )}
                  <span className="flex items-center gap-1">
                    <Download className="h-3 w-3" /> {listing.totalSales} sales
                  </span>
                  <span className="flex items-center gap-1">
                    <Eye className="h-3 w-3" /> {formatNumber(listing.viewCount)} views
                  </span>
                </div>
              </div>

              {/* Price + status */}
              <div className="text-right flex-shrink-0 space-y-1">
                <p className="text-sm font-bold text-foreground">{formatCurrency(listing.price)}</p>
                <span className={cn(
                  'inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium',
                  listing.status === 'PUBLISHED'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : listing.status === 'DRAFT'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-muted text-muted-foreground border-border',
                )}>
                  {listing.status.charAt(0) + listing.status.slice(1).toLowerCase()}
                </span>
              </div>

              {/* Revenue */}
              <div className="text-right flex-shrink-0 hidden lg:block">
                <p className="text-xs text-muted-foreground">Revenue</p>
                <p className="text-sm font-semibold text-foreground">
                  {formatCurrency(listing.price * listing.totalSales * 0.8)}
                </p>
              </div>

              {/* Actions */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <Link href={`/projecthub/listings/${listing.id}`} className="flex items-center gap-2">
                      <Pencil className="h-3.5 w-3.5" /> Edit listing
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={`/projecthub/projects/${listing.slug}`} className="flex items-center gap-2">
                      <Eye className="h-3.5 w-3.5" /> View public page
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="flex items-center gap-2">
                    {listing.status === 'PUBLISHED' ? (
                      <><ToggleLeft className="h-3.5 w-3.5" /> Unpublish</>
                    ) : (
                      <><ToggleRight className="h-3.5 w-3.5 text-emerald-600" /> <span className="text-emerald-600">Publish</span></>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="flex items-center gap-2 text-destructive focus:text-destructive">
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}