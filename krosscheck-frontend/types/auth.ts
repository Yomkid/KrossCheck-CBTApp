// types/auth.ts
export interface LoginRequest {
  email: string
  password: string
}

export interface SignupRequest {
  firstName: string
  lastName: string
  email: string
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
  image?: string
  role?: string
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


// ---- USER PROFILE ----
export interface UserProfile {
  phone: string
  name: any
  id: string
  email: string
  firstName: string
  lastName: string
  role?: string
  roles?: Role[] // Support multiple roles if needed
  studentId?: string
  image?: string
  organization?: string
  organizations?: Organization[] // User's available organizations
  emailVerified?: boolean
  createdAt?: string
  updatedAt?: string
}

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
  role?: string
  studentId?: string
  image?: string
  organization?: string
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
export interface ProfileResponse {
  user: UserProfile
  org?: Organization
  role?: any // Change from Role to any
  memberships?: Array<{
    org: Organization
    role: Role
    isDefault?: boolean
    status: string
  }>
  permissions?: any[]
}

// ---- REFRESH TOKEN RESPONSE ----
export interface RefreshTokenResponse {
  access_token: string
  token?: string
  refresh_token?: string
  expires_in?: number
}