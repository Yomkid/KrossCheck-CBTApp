// lib/services/auth.service.ts
import apiClient from '@/lib/api/client'
import { LoginRequest, SignupRequest, User, Role, Organization } from '@/types/auth'

interface NormalizedOrgsResponse {
  list: Organization[]
  activeOrgId?: string
  activeOrg?: Organization
}

function normalizeOrgsMe(data: unknown): NormalizedOrgsResponse {
  if (!data) return { list: [] }
  const d = data as any
  let list: Organization[] = []

  if (Array.isArray(d.memberships)) {
    list = d.memberships.map((m: any) => ({
      id: m.org.id,
      name: m.org.name,
      slug: m.org.slug,
      description: m.org.description,
      image: m.org.logo ?? m.org.image,
      role: m.role?.name,
      isDefault: m.isDefault,
      createdAt: m.org.createdAt,
      updatedAt: m.org.updatedAt,
    }))
  } else if (Array.isArray(d.orgs)) {
    list = d.orgs
  } else if (Array.isArray(d.items)) {
    list = d.items
  }

  const activeOrgId = d.activeOrgId ?? d.active?.id ?? list.find(o => o.isDefault)?.id
  const activeOrg = list.find(o => o.id === activeOrgId)

  return { list, activeOrgId, activeOrg }
}

export const authService = {
  // 🔹 Login — backend returns access_token + user
  async login(credentials: LoginRequest): Promise<{ access_token: string; user: User }> {
    try {
      const res = await apiClient.post<{ access_token: string; user: User }>('/auth/login', credentials);
      return res.data;
    } catch (error: any) {
      // ⚠️ IMPORTANT: Don't create new errors that lose the response data
      // Just re-throw the original error so the response data is preserved
      throw error;
    }
  },

  // 🔹 Signup — backend returns access_token + user
  async signup(userData: SignupRequest): Promise<{ access_token: string; user: User }> {
    const res = await apiClient.post<{ access_token: string; user: User }>('/auth/register', userData)
    return res.data
  },

  async verifyEmail(token: string): Promise<{ message: string }> {
    const res = await apiClient.get(`/auth/verify-email?token=${token}`)
    return res.data
  },

  async resendVerificationEmail(email: string): Promise<{ message: string }> {
    const res = await apiClient.post('/auth/resend-verification', { email })
    return res.data
  },

  async requestPasswordReset(email: string): Promise<{ message: string }> {
    const res = await apiClient.post('/auth/request-password-reset', { email })
    return res.data
  },

  async resetPassword(token: string, password: string): Promise<{ message: string }> {
    const res = await apiClient.post('/auth/reset-password', { token, password })
    return res.data
  },

  async logout(userId: string): Promise<void> {
    try {
      await apiClient.post('/auth/logout', { userId })
    } catch (error) {
      console.warn('Logout API call failed, proceeding with cleanup:', error)
    }
  },

  // 🔹 Refresh returns new access_token
  async refreshToken(): Promise<{ access_token: string }> {
    try {
      const res = await apiClient.post<{ access_token: string }>('/auth/refresh')
      return res.data
    } catch (error: any) {
      if (error.response?.status === 401) {
        // Clear tokens on 401 from refresh
        this.clearAuthData()
      }
      throw error
    }
  },

  // 🔹 Switch org
  async switchOrganization(orgId: string): Promise<void> {
    await apiClient.post(`/auth/switch-org/${orgId}`)
  },

  // 🔹 Always use /auth/me for profile
  // async getProfile(): Promise<{
  //   user: User
  //   org?: Organization
  //   role?: Role
  //   memberships: any[]
  // }> {
  //   const res = await apiClient.get<{
  //     user: User
  //     org?: Organization
  //     role?: Role
  //     memberships?: any[]
  //   }>('/auth/me')

  //   return {
  //     ...res.data,
  //     memberships: res.data.memberships ?? [],
  //   }
  // },

  // In auth.service.ts, update the getProfile return type
  async getProfile(): Promise<{
    user: User
    org?: Organization
    role?: any // Change from Role to any since backend returns boolean
    memberships: any[]
    permissions?: any[]
  }> {
    const res = await apiClient.get<{
      user: User
      org?: Organization
      role?: any
      memberships?: any[]
      permissions?: any[]
    }>('/auth/me')

    return {
      ...res.data,
      memberships: res.data.memberships ?? [],
    }
  },

  async getUserOrganizations(): Promise<NormalizedOrgsResponse> {
    try {
      const res = await apiClient.get('/orgs/me')
      return normalizeOrgsMe(res.data)
    } catch (error) {
      console.error('Failed to fetch user organizations:', error)
      return { list: [] }
    }
  },

  isAuthenticated(): boolean {
    const token = localStorage.getItem('auth_token')
    return !!token
  },

  clearAuthData(): void {
    localStorage.removeItem('auth_token')
    localStorage.removeItem('user_data')
    localStorage.removeItem('org_data')
    localStorage.removeItem('role_data')
    localStorage.removeItem('memberships')
  },
}
