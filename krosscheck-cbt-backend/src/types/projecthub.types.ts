export enum ProjectType {
    ACADEMIC = 'ACADEMIC',
    PRACTICAL = 'PRACTICAL',
    HYBRID = 'HYBRID',
}

export enum ProjectHubStatus {
    DRAFT = 'DRAFT',
    PUBLISHED = 'PUBLISHED',
    ARCHIVED = 'ARCHIVED',
}

export enum RequestStatus {
    OPEN = 'OPEN',
    ASSIGNED = 'ASSIGNED',
    IN_PROGRESS = 'IN_PROGRESS',
    COMPLETED = 'COMPLETED',
    CANCELLED = 'CANCELLED',
    EXPIRED = 'EXPIRED',
}

export enum BidStatus {
    PENDING = 'PENDING',
    ACCEPTED = 'ACCEPTED',
    REJECTED = 'REJECTED',
    WITHDRAWN = 'WITHDRAWN',
}

export enum OrderStatus {
    PENDING = 'PENDING',
    IN_PROGRESS = 'IN_PROGRESS',
    SUBMITTED = 'SUBMITTED',
    REVISION = 'REVISION',
    COMPLETED = 'COMPLETED',
    DISPUTED = 'DISPUTED',
    CANCELLED = 'CANCELLED',
    REFUNDED = 'REFUNDED',
}

export enum EscrowStatus {
    HELD = 'HELD',
    RELEASED = 'RELEASED',
    REFUNDED = 'REFUNDED',
    PARTIALLY_RELEASED = 'PARTIALLY_RELEASED',
}

export enum DeliverableType {
    PDF = 'PDF',
    DOCX = 'DOCX',
    ZIP = 'ZIP',
    GITHUB_LINK = 'GITHUB_LINK',
    EXTERNAL_LINK = 'EXTERNAL_LINK',
    OTHER = 'OTHER',
}

export enum LicenseType {
    EXCLUSIVE = 'EXCLUSIVE',
    NON_EXCLUSIVE = 'NON_EXCLUSIVE',
    PORTFOLIO = 'PORTFOLIO',
}

export enum CreatorTrack {
    ACADEMIC = 'ACADEMIC',
    PRACTICAL = 'PRACTICAL',
    BOTH = 'BOTH',
}

export enum HubVerificationStatus {
    PENDING = 'PENDING',
    UNDER_REVIEW = 'UNDER_REVIEW',
    APPROVED = 'APPROVED',
    REJECTED = 'REJECTED',
}

export const PLATFORM_FEE_PERCENT = 20; // 20% platform cut
export const CREATOR_SHARE_PERCENT = 80; // 80% to creator
export const AUTO_RELEASE_DAYS = 3;      // Auto-release escrow after 3 days
export const MAX_REVISIONS_DEFAULT = 3;
export const MAX_BIDS_PER_REQUEST = 20;
export const REQUEST_EXPIRY_DAYS = 30;
export const VERIFICATION_FEE_NGN = 5000;

// Contact info detection patterns (block external contact sharing in project room threads)
export const CONTACT_PATTERNS = [
    /(\+?234|0)[789]\d{9}/,                        // Nigerian phone numbers
    /\b\d{10,11}\b/,                               // Generic 10-11 digit numbers
    /whatsapp/i,
    /telegram/i,
    /t\.me\//i,
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/,// Email addresses
    /(instagram|twitter|facebook|snapchat)\.com/i,
];
