// /src/types/projecthub.ts

// ============================================================
// ENUMS
// ============================================================

export type ProjectType = 'ACADEMIC' | 'PRACTICAL' | 'HYBRID'
export type ProjectHubStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
export type RequestStatus = 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED'
export type BidStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN'
export type OrderStatus = 'PENDING' | 'IN_PROGRESS' | 'SUBMITTED' | 'REVISION' | 'COMPLETED' | 'DISPUTED' | 'CANCELLED' | 'REFUNDED'
export type EscrowStatus = 'HELD' | 'RELEASED' | 'REFUNDED' | 'PARTIALLY_RELEASED'
export type DeliverableType = 'PDF' | 'DOCX' | 'ZIP' | 'GITHUB_LINK' | 'EXTERNAL_LINK' | 'OTHER'
export type LicenseType = 'EXCLUSIVE' | 'NON_EXCLUSIVE' | 'PORTFOLIO'
export type CreatorTrack = 'ACADEMIC' | 'PRACTICAL' | 'BOTH'
export type HubVerificationStatus = 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED'
export type Difficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'

// ============================================================
// SHARED TYPES
// ============================================================

export interface UserMini {
  id: string
  firstName: string | null
  lastName: string | null
  avatar: string | null
  email?: string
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

// ============================================================
// CREATOR PROFILE TYPES
// ============================================================

export interface HubCreatorProfile {
  id: string
  userId: string
  orgId: string | null
  bio: string | null
  skills: string[]
  tracks: CreatorTrack
  isVerified: boolean
  verifiedAt: string | null
  verificationFee: number | null
  averageRating: number
  totalReviews: number
  totalEarnings: number
  completedOrders: number
  portfolioLinks: string[]
  socialLinks: {
    github?: string
    linkedin?: string
    website?: string
  } | null
  availableForHire: boolean
  responseTimeMins: number | null
  createdAt: string
  updatedAt: string
  user?: UserMini
  verification?: HubCreatorVerification
  listings?: HubProject[]
}

// ============================================================
// VERIFICATION TYPES
// ============================================================

export interface HubCreatorVerification {
  id: string
  creatorId: string
  status: HubVerificationStatus
  plagiarismScore: number | null
  reviewerNotes: string | null
  reviewedBy: string | null
  reviewedAt: string | null
  rejectionReason: string | null
  resubmittedAt: string | null
  feePaid: boolean
  feePaidAt: string | null
  feeAmount: number | null
  createdAt: string
  updatedAt: string
  submittedSamples: HubVerificationSample[]
  creator?: HubCreatorProfile
}

export interface HubVerificationSample {
  id: string
  verificationId: string
  fileUrl: string
  type: DeliverableType
  description: string | null
  createdAt: string
}

// ============================================================
// PROJECT (STORE LISTING) TYPES
// ============================================================

export interface HubProject {
  id: string
  orgId: string | null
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
  language: string
  status: ProjectHubStatus
  isFeatured: boolean
  totalSales: number
  averageRating: number | null
  totalReviews: number
  viewCount: number
  previewFileUrl: string | null
  thumbnailUrl: string | null
  publishedAt: string | null
  createdAt: string
  updatedAt: string
  creator?: Pick<HubCreatorProfile, 'id' | 'isVerified' | 'averageRating'> & { user?: UserMini }
  deliverables?: HubProjectFile[]
  reviews?: HubReview[]
  topics?: HubProjectTopic[]
  _count?: {
    deliverables?: number
    reviews?: number
  }
}

export interface HubProjectFile {
  id: string
  projectId: string
  label: string
  fileUrl: string
  type: DeliverableType
  sizeBytes: number | null
  isPreview: boolean
  createdAt: string
}

export interface HubProjectTopic {
  projectId: string
  topicId: string
  project: HubProject
  topic: HubTopic
}

// ============================================================
// TOPIC TYPES
// ============================================================

export interface HubTopic {
  id: string
  orgId: string | null
  title: string
  slug: string
  description: string | null
  category: ProjectType
  tags: string[]
  institutionLevel: string | null
  techStack: string[]
  difficulty: Difficulty | null
  isTrending: boolean
  viewCount: number
  requestCount: number
  createdBy: string
  createdAt: string
  updatedAt: string
  _count?: { projects: number; requests: number }
  projects?: HubProjectTopic[]
  requests?: HubRequest[]
}

// ============================================================
// REQUEST (JOB BOARD) TYPES
// ============================================================

export interface HubRequest {
  id: string
  orgId: string | null
  userId: string
  topicId: string | null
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
  selectedBidId: string | null
  assignedAt: string | null
  expiresAt: string | null
  createdAt: string
  updatedAt: string
  topic?: Pick<HubTopic, 'id' | 'title'> | null
  bids?: HubBid[]
  order?: HubOrder
  _count?: { bids: number }
}

// ============================================================
// BID TYPES
// ============================================================

export interface HubBid {
  id: string
  requestId: string
  creatorId: string
  price: number
  deliveryDays: number
  proposal: string
  sampleUrl: string | null
  status: BidStatus
  createdAt: string
  updatedAt: string
  request?: HubRequest
  creator?: Pick<HubCreatorProfile, 'id' | 'isVerified' | 'averageRating' | 'completedOrders'> & { user?: UserMini }
}

// ============================================================
// ORDER TYPES
// ============================================================

export interface HubOrder {
  id: string
  orgId: string | null
  buyerId: string
  creatorId: string
  projectId: string | null
  requestId: string | null
  agreedPrice: number
  platformFee: number
  creatorShare: number
  deadline: string
  status: OrderStatus
  revisionCount: number
  maxRevisions: number
  lastRevisionNote: string | null
  completedAt: string | null
  cancelledAt: string | null
  cancelReason: string | null
  threadId: string | null
  createdAt: string
  updatedAt: string
  // ✅ Make slug optional since API might not return it
  project?: Pick<HubProject, 'id' | 'title' | 'thumbnailUrl'> & { slug?: string } | null
  request?: Pick<HubRequest, 'id' | 'title'> | null
  creator?: Pick<HubCreatorProfile, 'id' | 'isVerified' | 'averageRating' | 'completedOrders'> & { user?: UserMini }
  payment?: HubPayment | null
  milestones?: HubMilestone[]
  deliverables?: HubOrderDeliverable[]
  reviews?: HubReview[]
  dispute?: HubDispute | null
  downloadFiles?: HubProjectFile[]
  _count?: { deliverables: number }
}

// ============================================================
// ORDER DELIVERABLE TYPES
// ============================================================

export interface HubOrderDeliverable {
  id: string
  orderId: string
  label: string
  fileUrl: string
  type: DeliverableType
  sizeBytes: number | null
  revisionRound: number
  isFinal: boolean
  note: string | null
  submittedAt: string
}

// ============================================================
// MILESTONE TYPES
// ============================================================

export interface HubMilestone {
  id: string
  orderId: string
  title: string
  description: string | null
  dueDate: string | null
  order: number
  isCompleted: boolean
  completedAt: string | null
  note: string | null
  createdAt: string
}

// ============================================================
// PAYMENT TYPES
// ============================================================

export interface HubPayment {
  id: string
  orderId: string
  amount: number
  platformFee: number
  creatorShare: number
  currency: string
  status: EscrowStatus
  provider: string | null
  providerRef: string | null
  providerMeta: any | null
  heldAt: string
  releasedAt: string | null
  refundedAt: string | null
  partialAmount: number | null
  createdAt: string
  updatedAt: string
  order?: HubOrder
}

// ============================================================
// DISPUTE TYPES
// ============================================================

export interface HubDispute {
  id: string
  orderId: string
  raisedBy: string
  reason: string
  description: string
  evidence: string[] | null
  status: 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'CLOSED'
  resolution: string | null
  resolvedBy: string | null
  resolvedAt: string | null
  outcome: 'REFUND_BUYER' | 'RELEASE_CREATOR' | 'PARTIAL' | 'NO_ACTION' | null
  createdAt: string
  updatedAt: string
  order?: HubOrder
}

// ============================================================
// REVIEW TYPES
// ============================================================

export interface HubReview {
  id: string
  orderId: string
  reviewerId: string
  targetId: string
  rating: number
  comment: string | null
  isPublic: boolean
  projectId: string | null
  createdAt: string
  order?: HubOrder
  target?: HubCreatorProfile
  project?: HubProject
}

// ============================================================
// MESSAGE (PROJECT ROOM) TYPES
// ============================================================

export interface ProjectMessage {
  id: string
  threadId: string
  userId: string
  content: string
  createdAt: string
  updatedAt: string
  user?: UserMini
  attachments?: {
    id: string
    fileUrl: string
    fileName: string
    fileSize: number
  }[]
}

// ============================================================
// DASHBOARD TYPES
// ============================================================

export interface BuyerDashboard {
  stats: {
    activeOrders: number
    completedOrders: number
    totalSpent: number
  }
  recentOrders: HubOrder[]
}

export interface CreatorDashboard {
  stats: {
    activeOrders: number
    completedOrders: number
    pendingBids: number
    totalListings: number
    totalEarnings: number
    averageRating: number
    isVerified: boolean
  }
  recentOrders: HubOrder[]
}

// ============================================================
// INPUT DTOs (Request Bodies)
// ============================================================

export interface CreateCreatorProfileInput {
  bio?: string
  skills?: string[]
  tracks?: CreatorTrack
  portfolioLinks?: string[]
  socialLinks?: { github?: string; linkedin?: string; website?: string }
}

export interface UpdateCreatorProfileInput {
  bio?: string
  skills?: string[]
  tracks?: CreatorTrack
  portfolioLinks?: string[]
  socialLinks?: { github?: string; linkedin?: string; website?: string }
  availableForHire?: boolean
}

export interface VerificationSampleInput {
  fileUrl: string
  type: DeliverableType
  description?: string
}

export interface SubmitVerificationInput {
  samples: VerificationSampleInput[]
}

export interface ProjectFileInput {
  label: string
  fileUrl: string
  type: DeliverableType
  sizeBytes?: number
  isPreview?: boolean
}

export interface CreateProjectInput {
  title: string
  description: string
  shortDescription?: string
  category: ProjectType
  tags?: string[]
  price: number
  originalPrice?: number
  licenseType?: LicenseType
  institutionLevel?: string
  techStack?: string[]
  chapters?: number
  pageCount?: number
  language?: string
  previewFileUrl?: string
  thumbnailUrl?: string
  files?: ProjectFileInput[]
  topicIds?: string[]
}

export interface UpdateProjectInput {
  title?: string
  description?: string
  shortDescription?: string
  tags?: string[]
  price?: number
  originalPrice?: number
  licenseType?: LicenseType
  institutionLevel?: string
  techStack?: string[]
  chapters?: number
  pageCount?: number
  previewFileUrl?: string
  thumbnailUrl?: string
}

export interface CreateTopicInput {
  title: string
  description?: string
  category: ProjectType
  tags?: string[]
  institutionLevel?: string
  techStack?: string[]
  difficulty?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'
}

export interface CreateRequestInput {
  title: string
  description: string
  requirements?: string
  budget: number
  deadline: string
  category: ProjectType
  institutionLevel?: string
  techStack?: string[]
  deliverableTypes?: DeliverableType[]
  isPrivate?: boolean
  topicId?: string
}

export interface CreateBidInput {
  requestId: string
  price: number
  deliveryDays: number
  proposal: string
  sampleUrl?: string
}

export interface UpdateBidInput {
  price?: number
  deliveryDays?: number
  proposal?: string
  sampleUrl?: string
}

export interface DeliverableFileInput {
  label: string
  fileUrl: string
  type: DeliverableType
  sizeBytes?: number
}

export interface SubmitDeliverableInput {
  files: DeliverableFileInput[]
  note?: string
}

export interface CreateMilestoneInput {
  title: string
  description?: string
  dueDate?: string
  order: number
}

export interface CreateDisputeInput {
  reason: string
  description: string
  evidence?: string[]
}

export interface CreateReviewInput {
  rating: number
  comment?: string
  isPublic?: boolean
}

// ============================================================
// QUERY PARAMS
// ============================================================

export interface ProjectQueryInput {
  search?: string
  category?: ProjectType
  status?: ProjectHubStatus
  institutionLevel?: string
  minPrice?: number
  maxPrice?: number
  tag?: string
  isFeatured?: boolean
  creatorId?: string
  page?: number
  limit?: number
  sortBy?: 'price' | 'rating' | 'sales' | 'createdAt'
  sortOrder?: 'asc' | 'desc'
}

export interface RequestQueryInput {
  search?: string
  category?: ProjectType
  status?: string
  institutionLevel?: string
  minBudget?: number
  maxBudget?: number
  topicId?: string
  page?: number
  limit?: number
}

export interface TopicQueryInput {
  search?: string
  category?: ProjectType
  institutionLevel?: string
  isTrending?: boolean
  page?: number
  limit?: number
}

export interface OrderQueryInput {
  status?: string
  role?: 'buyer' | 'creator'
  page?: number
  limit?: number
}

// ============================================================
// CONSTANTS
// ============================================================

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

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
}

export const LEVEL_OPTIONS = ['ND', 'HND', 'BSc', 'MSc', 'PhD']