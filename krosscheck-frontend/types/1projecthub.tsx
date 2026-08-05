export type ProjectType = 'ACADEMIC' | 'PRACTICAL' | 'HYBRID'
export type ProjectHubStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
export type RequestStatus = 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED'
export type BidStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN'
export type OrderStatus = 'PENDING' | 'IN_PROGRESS' | 'SUBMITTED' | 'REVISION' | 'COMPLETED' | 'DISPUTED' | 'CANCELLED' | 'REFUNDED'
export type EscrowStatus = 'HELD' | 'RELEASED' | 'REFUNDED' | 'PARTIALLY_RELEASED'
export type DeliverableType = 'PDF' | 'DOCX' | 'ZIP' | 'GITHUB_LINK' | 'EXTERNAL_LINK' | 'OTHER'
export type LicenseType = 'EXCLUSIVE' | 'NON_EXCLUSIVE' | 'PORTFOLIO'
export type CreatorTrack = 'ACADEMIC' | 'PRACTICAL' | 'BOTH'

export interface UserMini {
  id: string
  firstName: string | null
  lastName: string | null
  avatar: string | null
}

export interface HubCreatorProfile {
  id: string
  userId: string
  bio: string | null
  skills: string[]
  tracks: CreatorTrack
  isVerified: boolean
  averageRating: number
  totalReviews: number
  totalEarnings: number
  completedOrders: number
  portfolioLinks: string[]
  availableForHire: boolean
  createdAt: string
  updatedAt: string
  user?: UserMini
}

export interface HubProject {
  id: string
  creatorId: string
  title: string
  slug: string
  description: string
  shortDescription: string | null
  category: ProjectType
  tags: string[]
  price: number
  originalPrice: number | null
  licenseType: LicenseType
  institutionLevel: string | null
  techStack: string[]
  chapters: number | null
  pageCount: number | null
  status: ProjectHubStatus
  isFeatured: boolean
  totalSales: number
  averageRating: number | null
  totalReviews: number
  viewCount: number
  thumbnailUrl: string | null
  publishedAt: string | null
  createdAt: string
  updatedAt: string
  creator?: Pick<HubCreatorProfile, 'id' | 'isVerified' | 'averageRating'> & { user?: UserMini }
}

export interface HubTopic {
  id: string
  title: string
  slug: string
  description: string | null
  category: ProjectType
  tags: string[]
  institutionLevel: string | null
  techStack: string[]
  difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | null
  isTrending: boolean
  viewCount: number
  requestCount: number
  createdAt: string
  _count?: { projects: number; requests: number }
}

export interface HubRequest {
  id: string
  userId: string
  title: string
  description: string
  requirements: string | null
  budget: number
  deadline: string
  category: ProjectType
  institutionLevel: string | null
  techStack: string[]
  deliverableTypes: DeliverableType[]
  status: RequestStatus
  isPrivate: boolean
  expiresAt: string | null
  createdAt: string
  topic?: Pick<HubTopic, 'id' | 'title'> | null
  _count?: { bids: number }
}

export interface PaginatedResponse<T> {
  items: T[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
}

export type MarketplaceTab = 'store' | 'topics' | 'requests'

export const CATEGORY_LABELS: Record<ProjectType, string> = {
  ACADEMIC: 'Academic',
  PRACTICAL: 'Practical',
  HYBRID: 'Hybrid',
}

export const CATEGORY_COLORS: Record<ProjectType, { bg: string; text: string; border: string }> = {
  ACADEMIC: { bg: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-200' },
  PRACTICAL: { bg: 'bg-emerald-50', text: 'text-emerald-800', border: 'border-emerald-200' },
  HYBRID: { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-200' },
}

export const DIFFICULTY_LABELS = {
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
} as const

export const LEVEL_OPTIONS = ['ND', 'HND', 'BSc', 'MSc', 'PhD']