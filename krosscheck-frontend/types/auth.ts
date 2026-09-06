// types/auth.ts
export interface LoginRequest {
  email: string
  password: string
}

export interface SignupRequest {
  firstName: string
  lastName: string
  email: string
  phone?: string
  referralCode?: string
  password: string
  organization?: string
  studentId?: string // Added common signup fields
}

// ---- ORG + ROLE TYPES ----
export interface Organization {
  id: string          // must match backend
  name: string
  slug: string
  description?: string
  // image?: string
  logo?: string
  isSystem: boolean  // ✅ Required, not optional
  // role?: string
  isDefault?: boolean
  status?: string
  subscriptionStatus?: string
  createdAt?: string
  updatedAt?: string
}

export interface Role {
  id: string
  orgId?: string
  name: string
  description?: string
  isSystem?: boolean
  permissions?: string[]
}

// ---- MEMBERSHIP - MATCHES PRISMA EXACTLY ----
export interface Membership {
  org: {
    id: string
    name: string
    slug: string
    isSystem: boolean
    logo?: string | null
    description?: string | null
    status?: string
  }
  role: {
    id: string
    name: string
    isSystem: boolean
  }
  status: string  // MembershipStatus enum in Prisma
  isDefault?: boolean
}

// ---- USER PROFILE ----
export interface UserProfile {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  name: string  // Generated from firstName + lastName
  avatar?: string | null
  status?: string  // User status from schema
  emailVerified: boolean
  phone?: string | null
  timezone?: string
  locale?: string
  lastLoginAt?: string
  createdAt?: string
  updatedAt?: string
  
  // Computed fields from memberships
  roles?: Role[]  // All roles from memberships
  organizations?: Organization[]  // All orgs from memberships
  referralCode?: string
}


// ---- USER PROFILE ----
// export interface UserProfile {
//   phone: string
//   name: any
//   id: string
//   email: string
//   firstName: string
//   lastName: string
//   role?: string
//   roles?: Role[] // Support multiple roles if needed
//   studentId?: string
//   image?: string
//   organization?: string
//   organizations?: Organization[] // User's available organizations
//   emailVerified?: boolean
//   createdAt?: string
//   updatedAt?: string
// }

// ---- AUTH RESPONSE ----
export interface AuthResponse {
  memberships: any
  access_token?: string // Standard OAuth2 field
  token?: string        // Alternative field name
  refresh_token?: string // For token rotation
  expires_in?: number   // Token expiration in seconds
  message?: string
  user?: UserProfile
  org?: Organization
  role?: Role
}

// ---- USER STATE ----
export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  phone?: string
  timezone?: string
  locale?: string
  name: string
  emailVerified?: boolean
  createdAt?: string
  updatedAt?: string
  memberships?: Membership[]
  organizations?: Organization[]
  roles?: Role[]
  role?: string
  studentId?: string
  image?: string
  organization?: string
}

// ---- PROFILE RESPONSE FROM BACKEND ----
export interface ProfileResponse {
  user: {
    id: string
    email: string
    firstName: string | null
    lastName: string | null
    name: string
    emailVerified: boolean
    phone?: string | null
    timezone?: string
    locale?: string
    lastLoginAt?: string
    createdAt?: string
    updatedAt?: string
    avatar?: string | null
    status?: string
  }
  org?: {
    id: string
    name: string
    slug: string
    isSystem: boolean
  } | null
  role?: boolean  // This is a boolean in your backend (user.memberships.length > 0)
  memberships?: Array<{
    org: {
      id: string
      name: string
      slug: string
      isSystem: boolean
    }
    role: {
      id: string
      name: string
      isSystem: boolean
    }
    status: string
  }>
  sectors?: Array<{
    id: string
    name: string
    orgId: string | null
    type: string
  }>
  subscriptions?: any[]
  currentPlan?: any
  metrics?: any
  permissions?: Array<{
    id: string
    name: string
    orgId: string | null
  }>
  wallet?: any
}

// ---- PROFILE RESPONSE ----
// export interface ProfileResponse {
//   user: UserProfile
//   org?: Organization
//   role?: Role
//   memberships?: Array<{
//     org: Organization
//     role: Role
//     isDefault: boolean
//     status: string
//   }>
// }

// In types/auth.ts, update ProfileResponse
// export interface ProfileResponse {
//   user: UserProfile
//   org?: Organization
//   role?: any // Change from Role to any
//   memberships?: Array<{
//     org: Organization
//     role: Role
//     isDefault?: boolean
//     status: string
//   }>
//   permissions?: any[]
// }

// ---- REFRESH TOKEN RESPONSE ----
export interface RefreshTokenResponse {
  access_token: string
  token?: string
  refresh_token?: string
  expires_in?: number
}