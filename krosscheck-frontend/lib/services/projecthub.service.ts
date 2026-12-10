// /src/lib/api/services/projecthub.service.ts
import apiClient from '@/lib/api/client'
import type { AnalyticsData } from '@/types/projecthub-analytics'

// ============================================================
// ENUMS & CONSTANTS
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

// ============================================================
// SHARED TYPES
// ============================================================

export interface PaginatedResponse<T> {
    items: T[]
    pagination: {
        page: number
        limit: number
        total: number
        pages: number
    }
}

export interface UserMini {
    id: string
    firstName: string | null
    lastName: string | null
    avatar: string | null
}

// ============================================================
// CREATOR TYPES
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
    topics?: { topic: HubTopic }[]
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
    difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | null
    isTrending: boolean
    viewCount: number
    requestCount: number
    createdBy: string
    createdAt: string
    updatedAt: string
    _count?: { projects: number; requests: number }
    projects?: { project: HubProject }[]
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
    // ✅ Use a flexible type that matches what the API actually returns
    creator?: {
        id: string
        isVerified: boolean
        averageRating: number
        completedOrders?: number  // Optional - API might not return it
        user?: UserMini
    }
    request?: HubRequest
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
    project?: Pick<HubProject, 'id' | 'title' | 'thumbnailUrl'> & { slug?: string } | null
    request?: Pick<HubRequest, 'id' | 'title'> | null
    // ✅ Use the same flexible type
    creator?: {
        id: string
        isVerified: boolean
        averageRating: number
        completedOrders?: number
        user?: UserMini
    }
    payment?: HubPayment | null
    milestones?: HubMilestone[]
    deliverables?: HubOrderDeliverable[]
    reviews?: HubReview[]
    dispute?: HubDispute | null
    downloadFiles?: HubProjectFile[]
    _count?: { deliverables: number }
}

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
}

// ============================================================
// MESSAGE TYPES
// ============================================================

export interface ProjectMessage {
    id: string
    threadId: string
    userId: string
    content: string
    createdAt: string
    updatedAt: string
    user?: UserMini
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

export interface HubSettingsData {
    id: string | null
    orgId: string | null
    platformFeePercent: number
    verificationFee: number
    autoReleaseAfterDays: number
    maxRevisions: number
    maxBidsPerRequest: number
    requestExpiryDays: number
    allowPublicStore: boolean
    allowOpenRequests: boolean
    createdAt: string | null
    updatedAt: string | null
}

export interface UpdateHubSettingsInput {
    platformFeePercent?: number
    verificationFee?: number
    autoReleaseAfterDays?: number
    maxRevisions?: number
    maxBidsPerRequest?: number
    requestExpiryDays?: number
    allowPublicStore?: boolean
    allowOpenRequests?: boolean
}



// ============================================================
// INPUT DTOs (request bodies)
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

export interface ReviewVerificationInput {
    status: 'APPROVED' | 'REJECTED'
    reviewerNotes?: string
    rejectionReason?: string
    plagiarismScore?: number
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

export interface ResolveDisputeInput {
    outcome: 'REFUND_BUYER' | 'RELEASE_CREATOR' | 'PARTIAL' | 'NO_ACTION'
    resolution: string
    partialAmount?: number
}

export interface CreateReviewInput {
    rating: number
    comment?: string
    isPublic?: boolean
}

export interface ProjectQueryInput {
    search?: string
    category?: ProjectType
    status?: ProjectHubStatus
    institutionLevel?: string
    minPrice?: number
    maxPrice?: number
    tag?: string
    isFeatured?: boolean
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

export interface HubFeaturedPlacement {
    id: string
    projectId: string
    creatorId: string
    startedAt: string
    expiresAt: string
    amountPaid: number
    source: 'PURCHASE' | 'SUBSCRIPTION_CREDIT'
    paymentReference: string | null
    createdAt: string
    project?: { id: string; title: string; thumbnailUrl: string | null }
}

export interface HubPublicSettings {
    featuredListingPricePerDay: number
    maxFeaturedDurationDays: number
}

// ============================================================
// SERVICE
// ============================================================

export const projecthubService = {

    // add as a new top-level key on the projecthubService object:
    featured: {
        purchase(projectId: string, days: number) {
            return apiClient
                .post<{ success: boolean; expiresAt: string; amountPaid: number; usedCredit: boolean }>(
                    `/projecthub/projects/${projectId}/feature`,
                    { days },
                )
                .then((r) => r.data)
        },
        getMine() {
            return apiClient.get<HubFeaturedPlacement[]>('/projecthub/creator/featured').then((r) => r.data)
        },
    },
    publicSettings: {
        get() {
            return apiClient.get<HubPublicSettings>('/projecthub/settings/public').then((r) => r.data)
        },
    },

    // ──────────────────────────────────────────────────────────
    // CREATOR PROFILE
    // ──────────────────────────────────────────────────────────
    creator: {
        /** Create your creator profile (one-time) */
        create(dto: CreateCreatorProfileInput) {
            return apiClient
                .post<HubCreatorProfile>('/projecthub/creator/profile', dto)
                .then((r) => r.data)
        },

        /** Get your own creator profile */
        getMe() {
            return apiClient
                .get<HubCreatorProfile>('/projecthub/creator/profile/me')
                .then((r) => r.data)
        },

        /** Update your creator profile */
        update(dto: UpdateCreatorProfileInput) {
            return apiClient
                .put<HubCreatorProfile>('/projecthub/creator/profile', dto)
                .then((r) => r.data)
        },

        /** List all verified creators */
        list(params?: { search?: string; track?: string; page?: number; limit?: number }) {
            return apiClient
                .get<PaginatedResponse<HubCreatorProfile>>('/projecthub/creators', { params })
                .then((r) => r.data)
        },

        /** Get a public creator profile by ID */
        getById(id: string) {
            return apiClient
                .get<HubCreatorProfile>(`/projecthub/creators/${id}`)
                .then((r) => r.data)
        },

        /** Get reviews for a creator */
        getReviews(id: string, params?: { page?: number; limit?: number }) {
            return apiClient
                .get<PaginatedResponse<HubReview>>(`/projecthub/creators/${id}/reviews`, { params })
                .then((r) => r.data)
        },
    },

    // ──────────────────────────────────────────────────────────
    // VERIFICATION
    // ──────────────────────────────────────────────────────────
    verification: {
        /** Submit samples for creator verification */
        submit(dto: SubmitVerificationInput) {
            return apiClient
                .post<HubCreatorVerification>('/projecthub/creator/verification/submit', dto)
                .then((r) => r.data)
        },

        /** [ADMIN] List pending verifications */
        listPending(params?: { page?: number; limit?: number }) {
            return apiClient
                .get<PaginatedResponse<HubCreatorVerification>>('/projecthub/admin/verifications', { params })
                .then((r) => r.data)
        },

        /** [ADMIN] Approve or reject a verification */
        review(creatorId: string, dto: ReviewVerificationInput) {
            return apiClient
                .patch<{ success: boolean; status: string }>(
                    `/projecthub/admin/verifications/${creatorId}/review`,
                    dto,
                )
                .then((r) => r.data)
        },
    },

    // ──────────────────────────────────────────────────────────
    // MARKETPLACE — PROJECT STORE
    // ──────────────────────────────────────────────────────────
    projects: {
        /** Browse published projects */
        list(params?: ProjectQueryInput) {
            return apiClient
                .get<PaginatedResponse<HubProject>>('/projecthub/projects', { params })
                .then((r) => r.data)
        },

        /** Get a single project */
        getOne(id: string) {
            return apiClient
                .get<HubProject>(`/projecthub/projects/${id}`)
                .then((r) => r.data)
        },

        /** [CREATOR] Create a project listing */
        create(dto: CreateProjectInput) {
            return apiClient
                .post<HubProject>('/projecthub/projects', dto)
                .then((r) => r.data)
        },

        /** [CREATOR] Update project details */
        update(id: string, dto: UpdateProjectInput) {
            return apiClient
                .put<HubProject>(`/projecthub/projects/${id}`, dto)
                .then((r) => r.data)
        },

        /** [CREATOR] Publish or unpublish a project */
        publish(id: string, publish: boolean) {
            return apiClient
                .patch<HubProject>(`/projecthub/projects/${id}/publish`, { publish })
                .then((r) => r.data)
        },

        /** [CREATOR] Get my own listings */
        getMine(status?: ProjectHubStatus) {
            return apiClient
                .get<HubProject[]>('/projecthub/projects/mine/list', {
                    params: status ? { status } : undefined,
                })
                .then((r) => r.data)
        },
    },

    // ──────────────────────────────────────────────────────────
    // TOPIC IDEAS HUB
    // ──────────────────────────────────────────────────────────
    topics: {
        /** Browse topics */
        list(params?: TopicQueryInput) {
            return apiClient
                .get<PaginatedResponse<HubTopic>>('/projecthub/topics', { params })
                .then((r) => r.data)
        },

        /** Get a topic with linked projects */
        getOne(id: string) {
            return apiClient
                .get<HubTopic>(`/projecthub/topics/${id}`)
                .then((r) => r.data)
        },

        /** [ADMIN/CREATOR] Create a topic idea */
        create(dto: CreateTopicInput) {
            return apiClient
                .post<HubTopic>('/projecthub/topics', dto)
                .then((r) => r.data)
        },
    },

    // ──────────────────────────────────────────────────────────
    // JOB BOARD — OPEN REQUESTS
    // ──────────────────────────────────────────────────────────
    requests: {
        /** [BUYER] Post a new project request */
        create(dto: CreateRequestInput) {
            return apiClient
                .post<HubRequest>('/projecthub/requests', dto)
                .then((r) => r.data)
        },

        /** [VERIFIED CREATOR] Browse the open job feed */
        feed(params?: RequestQueryInput) {
            return apiClient
                .get<PaginatedResponse<HubRequest>>('/projecthub/requests/feed', { params })
                .then((r) => r.data)
        },

        /** [BUYER] Get my posted requests */
        getMine(status?: string) {
            return apiClient
                .get<HubRequest[]>('/projecthub/requests/mine', {
                    params: status ? { status } : undefined,
                })
                .then((r) => r.data)
        },

        /** Get a specific request */
        getOne(id: string) {
            return apiClient
                .get<HubRequest>(`/projecthub/requests/${id}`)
                .then((r) => r.data)
        },

        /** [BUYER] Cancel an open request */
        cancel(id: string) {
            return apiClient
                .patch<HubRequest>(`/projecthub/requests/${id}/cancel`, {})
                .then((r) => r.data)
        },
    },

    // ──────────────────────────────────────────────────────────
    // BIDS
    // ──────────────────────────────────────────────────────────
    bids: {
        /** [VERIFIED CREATOR] Submit a bid */
        submit(dto: CreateBidInput) {
            return apiClient
                .post<HubBid>('/projecthub/bids', dto)
                .then((r) => r.data)
        },

        /** [CREATOR] Update a pending bid */
        update(id: string, dto: UpdateBidInput) {
            return apiClient
                .put<HubBid>(`/projecthub/bids/${id}`, dto)
                .then((r) => r.data)
        },

        /** [CREATOR] Withdraw a pending bid */
        withdraw(id: string) {
            return apiClient
                .patch<HubBid>(`/projecthub/bids/${id}/withdraw`, {})
                .then((r) => r.data)
        },

        /** [BUYER] Accept a bid (creates the order) */
        accept(bidId: string) {
            return apiClient
                .post<HubOrder>('/projecthub/bids/accept', { bidId })
                .then((r) => r.data)
        },
    },

    // ──────────────────────────────────────────────────────────
    // DIRECT PURCHASE
    // ──────────────────────────────────────────────────────────
    store: {
        /** [BUYER] Buy a ready-made project */
        buy(projectId: string, paymentProvider?: string) {
            return apiClient
                .post<{ orderId: string; amount: number; message: string }>(
                    '/projecthub/orders/buy',
                    { projectId, paymentProvider },
                )
                .then((r) => r.data)
        },
    },

    // ──────────────────────────────────────────────────────────
    // PAYMENTS & ESCROW
    // ──────────────────────────────────────────────────────────
    payments: {
        /** Initiate escrow payment for an order */
        initiate(orderId: string, provider: 'PAYSTACK' | 'WALLET') {
            return apiClient
                .post<{
                    paymentId: string
                    amount: number
                    currency: string
                    breakdown: { platformFee: number; creatorShare: number }
                    message: string
                    authorizationUrl?: string
                    reference?: string
                }>('/projecthub/payments/initiate', { orderId, provider })
                .then((r) => r.data)
        },

        /** Verify payment after Paystack callback */
        verify(reference: string) {
            return apiClient
                .post<{ success: boolean; orderId: string }>(
                    '/projecthub/payments/verify',
                    { reference },
                )
                .then((r) => r.data)
        },
    },

    // ──────────────────────────────────────────────────────────
    // ORDERS
    // ──────────────────────────────────────────────────────────
    orders: {
        /** Get all my orders */
        list(params?: { status?: string; role?: 'buyer' | 'creator'; page?: number; limit?: number }) {
            return apiClient
                .get<PaginatedResponse<HubOrder>>('/projecthub/orders', { params })
                .then((r) => r.data)
        },

        /** Get a specific order */
        getOne(id: string) {
            return apiClient
                .get<HubOrder>(`/projecthub/orders/${id}`)
                .then((r) => r.data)
        },

        // ── Deliverables ──
        /** [CREATOR] Submit deliverables */
        submitDeliverable(orderId: string, dto: SubmitDeliverableInput) {
            return apiClient
                .post<{ success: boolean; message: string }>(
                    `/projecthub/orders/${orderId}/deliverables`,
                    dto,
                )
                .then((r) => r.data)
        },

        /** [BUYER] Request revisions */
        requestRevision(orderId: string, reason: string) {
            return apiClient
                .post<{ success: boolean; message: string }>(
                    `/projecthub/orders/${orderId}/revisions`,
                    { reason },
                )
                .then((r) => r.data)
        },

        /** [BUYER] Approve delivery and release escrow */
        approveDelivery(orderId: string, note?: string) {
            return apiClient
                .post<{ success: boolean; message: string }>(
                    `/projecthub/orders/${orderId}/approve`,
                    { note },
                )
                .then((r) => r.data)
        },

        // ── Milestones ──
        /** Add a milestone */
        createMilestone(orderId: string, dto: CreateMilestoneInput) {
            return apiClient
                .post<HubMilestone>(`/projecthub/orders/${orderId}/milestones`, dto)
                .then((r) => r.data)
        },

        /** [CREATOR] Complete a milestone */
        completeMilestone(orderId: string, milestoneId: string, note?: string) {
            return apiClient
                .patch<HubMilestone>(
                    `/projecthub/orders/${orderId}/milestones/${milestoneId}/complete`,
                    { note },
                )
                .then((r) => r.data)
        },

        // ── Reviews ──
        /** [BUYER] Leave a review after completion */
        createReview(orderId: string, dto: CreateReviewInput) {
            return apiClient
                .post<HubReview>(`/projecthub/orders/${orderId}/reviews`, dto)
                .then((r) => r.data)
        },

        // ── Disputes ──
        /** [BUYER] Raise a dispute */
        createDispute(orderId: string, dto: CreateDisputeInput) {
            return apiClient
                .post<HubDispute>(`/projecthub/orders/${orderId}/disputes`, dto)
                .then((r) => r.data)
        },
    },

    // ──────────────────────────────────────────────────────────
    // PROJECT ROOM (IN-PLATFORM CHAT)
    // ──────────────────────────────────────────────────────────
    messages: {
        /** Send a message in the project room */
        send(orderId: string, content: string, attachmentUrls?: string[]) {
            return apiClient
                .post<ProjectMessage>(`/projecthub/orders/${orderId}/messages`, {
                    content,
                    attachmentUrls,
                })
                .then((r) => r.data)
        },

        /** Get all messages for an order */
        list(orderId: string) {
            return apiClient
                .get<{ messages: ProjectMessage[]; total: number }>(
                    `/projecthub/orders/${orderId}/messages`,
                )
                .then((r) => r.data)
        },
    },

    // ──────────────────────────────────────────────────────────
    // ADMIN
    // ──────────────────────────────────────────────────────────
    admin: {
        /** [ADMIN] List open disputes */
        listDisputes(params?: { page?: number; limit?: number }) {
            return apiClient
                .get<PaginatedResponse<HubDispute>>('/projecthub/admin/disputes', { params })
                .then((r) => r.data)
        },

        /** [ADMIN] Resolve a dispute */
        resolveDispute(disputeId: string, dto: ResolveDisputeInput) {
            return apiClient
                .patch<{ success: boolean; outcome: string }>(
                    `/projecthub/admin/disputes/${disputeId}/resolve`,
                    dto,
                )
                .then((r) => r.data)
        },

        /** [ADMIN] List pending verifications */
        listVerifications(params?: { page?: number; limit?: number }) {
            return apiClient
                .get<PaginatedResponse<HubCreatorVerification>>(
                    '/projecthub/admin/verifications',
                    { params },
                )
                .then((r) => r.data)
        },

        /** [ADMIN] Review a creator verification */
        reviewVerification(creatorId: string, dto: ReviewVerificationInput) {
            return apiClient
                .patch<{ success: boolean; status: string }>(
                    `/projecthub/admin/verifications/${creatorId}/review`,
                    dto,
                )
                .then((r) => r.data)
        },

        /** [ADMIN] Get comprehensive dashboard stats */
        getDashboardStats() {
            return apiClient
                .get<{
                    success: boolean;
                    data: {
                        stats: {
                            creators: {
                                total: number;
                                verified: number;
                                pendingVerification: number;
                                verificationRate: number;
                            };
                            projects: {
                                total: number;
                                published: number;
                                draftRate: number;
                            };
                            requests: {
                                total: number;
                                open: number;
                                fulfillmentRate: number;
                            };
                            orders: {
                                total: number;
                                completed: number;
                                completionRate: number;
                            };
                            revenue: {
                                total: number;
                                platformFees: number;
                                averageOrderValue: number;
                            };
                            disputes: {
                                open: number;
                                resolutionRate: number;
                            };
                            bids: {
                                total: number;
                                active: number;
                                conversionRate: number;
                            };
                        };
                        monthlyRevenue: Array<{
                            month: string;
                            total: number;
                            fees: number;
                        }>;
                        recentActivity: {
                            recentOrders: HubOrder[];
                            recentVerifications: HubCreatorVerification[];
                            recentDisputes: HubDispute[];
                        };
                        topCreators: Array<{
                            id: string;
                            name: string;
                            avatar: string | null;
                            earnings: number;
                            completedOrders: number;
                            rating: number;
                            isVerified: boolean;
                        }>;
                        popularProjects: Array<{
                            id: string;
                            title: string;
                            price: number;
                            sales: number;
                            rating: number | null;
                            creator: string;
                        }>;
                        feeDistribution: {
                            average: number;
                            min: number;
                            max: number;
                        };
                    };
                    timestamp: string;
                }>('/projecthub/admin/dashboard/stats')
                .then((r) => r.data.data);
        },

        /** [ADMIN] Get comprehensive analytics data */
        getAnalytics(timeframe: '7d' | '30d' | '90d' | '1y' | 'all' = '30d') {
            return apiClient
                .get<{
                    success: boolean;
                    data: AnalyticsData;
                    timeframe: string;
                    timestamp: string;
                }>('/projecthub/admin/analytics', {
                    params: { timeframe }
                })
                .then((r) => r.data.data);
        },

    },
    // add under the existing `admin: {...}` object:
    settings: {
        get() {
            return apiClient.get<HubSettingsData>('/projecthub/admin/settings').then((r) => r.data)
        },
        update(dto: UpdateHubSettingsInput) {
            return apiClient.put<HubSettingsData>('/projecthub/admin/settings', dto).then((r) => r.data)
        },
    },

    // ──────────────────────────────────────────────────────────
    // DASHBOARDS
    // ──────────────────────────────────────────────────────────
    dashboard: {
        /** Buyer stats and recent orders */
        buyer() {
            return apiClient
                .get<BuyerDashboard>('/projecthub/dashboard/buyer')
                .then((r) => r.data)
        },

        /** Creator stats and recent orders */
        creator() {
            return apiClient
                .get<CreatorDashboard>('/projecthub/dashboard/creator')
                .then((r) => r.data)
        },
    },


    // ──────────────────────────────────────────────────────────
    // CREATOR MANAGEMENT
    // ──────────────────────────────────────────────────────────

    listCreators(params?: {
        search?: string;
        isVerified?: boolean;
        minEarnings?: number;
        maxEarnings?: number;
        sortBy?: string;
        sortOrder?: 'asc' | 'desc';
        page?: number;
        limit?: number;
    }) {
        return apiClient
            .get<PaginatedResponse<HubCreatorProfile>>('/projecthub/admin/creators', { params })
            .then((r) => r.data);
    },

    getCreator(id: string) {
        return apiClient
            .get<HubCreatorProfile>(`/projecthub/admin/creators/${id}`)
            .then((r) => r.data);
    },

    updateCreator(id: string, dto: any) {
        return apiClient
            .put<HubCreatorProfile>(`/projecthub/admin/creators/${id}`, dto)
            .then((r) => r.data);
    },

    deleteCreator(id: string) {
        return apiClient
            .delete<{ success: boolean; message: string }>(`/projecthub/admin/creators/${id}`)
            .then((r) => r.data);
    },

    // ──────────────────────────────────────────────────────────
    // PROJECT MANAGEMENT
    // ──────────────────────────────────────────────────────────

    listProjects(params?: {
        search?: string;
        category?: ProjectType;
        status?: ProjectHubStatus;
        minPrice?: number;
        maxPrice?: number;
        creatorId?: string;
        sortBy?: string;
        sortOrder?: 'asc' | 'desc';
        page?: number;
        limit?: number;
    }) {
        return apiClient
            .get<PaginatedResponse<HubProject>>('/projecthub/admin/projects', { params })
            .then((r) => r.data);
    },

    getProject(id: string) {
        return apiClient
            .get<HubProject>(`/projecthub/admin/projects/${id}`)
            .then((r) => r.data);
    },

    updateProject(id: string, dto: any) {
        return apiClient
            .put<HubProject>(`/projecthub/admin/projects/${id}`, dto)
            .then((r) => r.data);
    },

    deleteProject(id: string) {
        return apiClient
            .delete<{ success: boolean; message: string }>(`/projecthub/admin/projects/${id}`)
            .then((r) => r.data);
    },

    // ──────────────────────────────────────────────────────────
    // REQUEST MANAGEMENT
    // ──────────────────────────────────────────────────────────

    listRequests(params?: {
        search?: string;
        category?: ProjectType;
        status?: RequestStatus;
        minBudget?: number;
        maxBudget?: number;
        userId?: string;
        sortBy?: string;
        sortOrder?: 'asc' | 'desc';
        page?: number;
        limit?: number;
    }) {
        return apiClient
            .get<PaginatedResponse<HubRequest>>('/projecthub/admin/requests', { params })
            .then((r) => r.data);
    },

    getRequest(id: string) {
        return apiClient
            .get<HubRequest>(`/projecthub/admin/requests/${id}`)
            .then((r) => r.data);
    },

    updateRequest(id: string, dto: any) {
        return apiClient
            .put<HubRequest>(`/projecthub/admin/requests/${id}`, dto)
            .then((r) => r.data);
    },

    deleteRequest(id: string) {
        return apiClient
            .delete<{ success: boolean; message: string }>(`/projecthub/admin/requests/${id}`)
            .then((r) => r.data);
    },

    // ──────────────────────────────────────────────────────────
    // USER MANAGEMENT
    // ──────────────────────────────────────────────────────────

    listUsers(params?: {
        search?: string;
        role?: string;
        isActive?: boolean;
        page?: number;
        limit?: number;
    }) {
        return apiClient
            .get<PaginatedResponse<any>>('/projecthub/admin/users', { params })
            .then((r) => r.data);
    },

    toggleUserStatus(userId: string, isActive: boolean) {
        return apiClient
            .patch<any>(`/projecthub/admin/users/${userId}/toggle`, { isActive })
            .then((r) => r.data);
    },
}
