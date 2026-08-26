// lib/services/auth.service.ts
import apiClient from '@/lib/api/client'
import { LoginRequest, SignupRequest, User, Role, Organization } from '@/types/auth'

interface NormalizedOrgsResponse {
  list: Organization[]
  activeOrgId?: string
  activeOrg?: Organization
}

// Add these interfaces for the new methods
interface UpdateProfileData {
  firstName?: string
  lastName?: string
  phone?: string
  timezone?: string
  locale?: string
}

interface UpdatePasswordData {
  currentPassword: string
  newPassword: string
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
        this.clearAuthData()
      }
      throw error
    }
  },



  async switchOrganization(orgId: string): Promise<void> {
    const res = await apiClient.post(`/auth/switch-org/${orgId}`);
    console.log('🔄 Switch response:', res.data); // debug - see what backend returns

    if (res.data?.access_token) {
      localStorage.setItem('auth_token', res.data.access_token);
      console.log('✅ New token saved');
    } else {
      console.error('❌ No access_token in switch response:', res.data);
    }
  },


  // 🔹 Get user profile
  async getProfile(): Promise<{
    user: User;
    org?: {
      id: string;
      name: string;
      slug: string;
      isSystem: boolean;  // add this
    };
    role?: any;
    memberships: any[];
    permissions?: any[];
  }> {
    const res = await apiClient.get('/auth/me');
    return {
      ...res.data,
      memberships: res.data.memberships ?? [],
    };
  },

  // 🔹 NEW: Update user profile
  async updateProfile(data: UpdateProfileData): Promise<{ user: User; message: string }> {
    const res = await apiClient.patch<{ user: User; message: string }>('/auth/profile', data)
    return res.data
  },

  // 🔹 NEW: Update user password
  async updatePassword(data: UpdatePasswordData): Promise<{ message: string }> {
    const res = await apiClient.patch<{ message: string }>('/auth/password', data)
    return res.data
  },

  // 🔹 NEW: Upload avatar
  async uploadAvatar(file: File): Promise<{ avatarUrl: string; message: string }> {
    const formData = new FormData()
    formData.append('avatar', file)

    const res = await apiClient.post<{ avatarUrl: string; message: string }>(
      '/auth/avatar',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      }
    )
    return res.data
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
    localStorage.removeItem('user_permissions')
    localStorage.removeItem('menus')
  },
}