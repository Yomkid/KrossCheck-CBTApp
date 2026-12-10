'use client'

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authService } from '@/lib/services/auth.service'
import { menuService, MenuItem, MenusResponse, EMPTY_MENUS } from '@/lib/services/menu.service'
import { UserProfile, ProfileResponse, Role, User } from '@/types/auth'
import apiClient from '@/lib/api/client'
import { PhoneCollectionModal } from '@/components/PhoneCollectionModal'
import { getStoredReferralCode, clearStoredReferralCode } from '@/lib/referral-attribution'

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

interface Membership {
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
  isDefault?: boolean
}

export interface ManagementContext {
  scope: 'platform' | 'organization'
  organization: {
    id: string
    name: string
    slug: string
    isSystem: boolean
  }
  membership: {
    roleId: string
    roleName: string
  }
  access: {
    canAccessManagement: boolean
    isSystemAdmin: boolean
    sections: Record<string, boolean>
    permissions: string[]
  }
}

interface AuthContextType {
  user: UserProfile | null
  org: {
    id: string
    name: string
    slug: string
    isSystem: boolean
  } | null
  role: Role | null
  memberships: Membership[]
  menus: MenusResponse
  // Flat array of permission name strings derived from auth/me permissions array.
  // e.g. ['MENU_SYSTEM_CREATE', 'MENU_ORG_UPDATE', ...]
  permissions: string[]
  managementContext: ManagementContext | null
  managementContextLoading: boolean
  refreshManagementContext: () => Promise<void>
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (userData: any) => Promise<void>
  logout: () => Promise<void>
  switchOrg: (orgId: string) => Promise<void>
  refreshProfile: () => Promise<void>
  completeOAuthLogin: (token: string) => Promise<void>
  refreshMenus: () => Promise<void>
  updateProfile: (data: UpdateProfileData) => Promise<{ message: string }>
  updatePassword: (data: UpdatePasswordData) => Promise<{ message: string }>
  uploadAvatar: (file: File) => Promise<{ message: string }>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [org, setOrg] = useState<{
    id: string
    name: string
    slug: string
    isSystem: boolean
  } | null>(null)
  const [role, setRole] = useState<Role | null>(null)
  const [memberships, setMemberships] = useState<Membership[]>([])
  const [menus, setMenus] = useState<MenusResponse>(EMPTY_MENUS)
  // Flat permission name strings — populated from auth/me permissions array
  const [permissions, setPermissions] = useState<string[]>([])
  const [managementContext, setManagementContext] = useState<ManagementContext | null>(null)
  const [managementContextLoading, setManagementContextLoading] = useState<boolean>(false)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [showPhoneModal, setShowPhoneModal] = useState(false)
  const [phoneModalSkipped, setPhoneModalSkipped] = useState(false)

  // ── Helpers ────────────────────────────────────────────────────────────────

  const safeParse = (key: string, fallback: any) => {
    try {
      const item = localStorage.getItem(key)
      return item ? JSON.parse(item) : fallback
    } catch {
      return fallback
    }
  }

  const isValidOrg = (
    orgObj: any
  ): orgObj is { id: string; name: string; slug: string; isSystem: boolean } => {
    return orgObj && typeof orgObj === 'object' && orgObj.id && orgObj.name
  }

  const normalizeUser = (userData: any): UserProfile => {
    if (userData.name) return userData
    return {
      id: userData.id,
      email: userData.email,
      firstName: userData.firstName,
      lastName: userData.lastName,
      name: `${userData.firstName || ''} ${userData.lastName || ''}`.trim(),
      emailVerified: userData.emailVerified || false,
      createdAt: userData.createdAt || '',
      updatedAt: userData.updatedAt || '',
      roles: userData.roles || [],
      organizations: userData.organizations || [],
      phone: userData.phone || '',
      referralCode: userData.referralCode || '',
    }
  }

  // ── applyProfile ───────────────────────────────────────────────────────────
  // Reads the raw auth/me response and populates all context state.
  // Returns the resolved orgId so refreshMenus can be called immediately after.

  const applyProfile = (profile: any): string | undefined => {
    console.log('🔍 [AUTH] RAW PROFILE FROM BACKEND:', profile)

    const normalizedUser = normalizeUser(profile.user)
    setUser(normalizedUser)
    localStorage.setItem('user_data', JSON.stringify(normalizedUser))

    // ── Org ──────────────────────────────────────────────────────────────────
    let resolvedOrgId: string | undefined

    if (profile.org?.id && profile.org?.name) {
      const validOrg = {
        id: profile.org.id,
        name: profile.org.name,
        slug: profile.org.slug || '',
        isSystem: profile.org.isSystem || false,
      }
      setOrg(validOrg)
      localStorage.setItem('org_data', JSON.stringify(validOrg))
      resolvedOrgId = validOrg.id
    }

    // ── Role ─────────────────────────────────────────────────────────────────
    let userRole = null

    if (typeof profile.role === 'boolean') {
      if (profile.memberships?.length > 0) {
        const currentMembership = profile.memberships.find(
          (m: any) => m.org && m.org.id === profile.org?.id
        )
        userRole = currentMembership?.role || profile.memberships[0]?.role
      }
    } else if (profile.role && typeof profile.role === 'object') {
      userRole = profile.role
    }

    setRole(userRole)
    localStorage.setItem('role_data', JSON.stringify(userRole))

    // ── Permissions ──────────────────────────────────────────────────────────
    // auth/me returns permissions as an array of objects: [{ id, name, ... }]
    // We flatten to a string[] of names for easy .includes() checks in the UI.
    if (Array.isArray(profile.permissions)) {
      const permNames: string[] = profile.permissions.map((p: any) =>
        typeof p === 'string' ? p : p.name
      )
      setPermissions(permNames)
      localStorage.setItem('user_permissions', JSON.stringify(permNames))
      console.log('🔍 [AUTH] Permission names:', permNames)
    } else {
      setPermissions([])
      localStorage.setItem('user_permissions', JSON.stringify([]))
    }

    // ── Memberships ──────────────────────────────────────────────────────────
    if (profile.memberships) {
      setMemberships(profile.memberships)
      localStorage.setItem('memberships', JSON.stringify(profile.memberships))
    }

    // ── Misc cached extras ───────────────────────────────────────────────────
    if (profile.wallet) localStorage.setItem('auth_me_wallet', JSON.stringify(profile.wallet))
    if (profile.metrics) localStorage.setItem('auth_me_metrics', JSON.stringify(profile.metrics))
    if (profile.sectors) localStorage.setItem('auth_me_sectors', JSON.stringify(profile.sectors))

    return resolvedOrgId
  }

  // ── refreshMenus ───────────────────────────────────────────────────────────
  // The backend resolves the active org from the JWT — no orgId param needed.

  const refreshMenus = async () => {
    try {
      const structured = await menuService.getMenusStructured()
      setMenus(structured)
      localStorage.setItem('menus', JSON.stringify(structured))
    } catch (err) {
      console.error('Failed to fetch menus:', err)
      setMenus(EMPTY_MENUS)
    }
  }

  // Check if phone is needed
  const needsPhone = useCallback(() => {
    if (!user) return false
    if (phoneModalSkipped) return false
    return !user.phone || user.phone.trim() === ''
  }, [user, phoneModalSkipped])

  // ── Management access context ─────────────────────────────────────────────
  // The backend is the authority for management access.
  // A 403 is expected for ordinary learners and must not affect authentication.

  const refreshManagementContext = async () => {
    const token = localStorage.getItem('auth_token')

    if (!token) {
      setManagementContext(null)
      setManagementContextLoading(false)
      return
    }

    setManagementContextLoading(true)

    try {
      const response = await apiClient.get('/management/context')
      const payload = response.data?.data ?? response.data

      if (
        payload?.access?.canAccessManagement === true &&
        payload?.organization?.id &&
        payload?.access?.sections
      ) {
        setManagementContext(payload as ManagementContext)
      } else {
        setManagementContext(null)
      }
    } catch (error: any) {
      setManagementContext(null)

      if (error.response?.status !== 403) {
        console.error('Failed to fetch management context:', error)
      }
    } finally {
      setManagementContextLoading(false)
    }
  }

  // ── refreshProfile ─────────────────────────────────────────────────────────

  const refreshProfile = async () => {
    try {
      const profile = await authService.getProfile()
      applyProfile(profile)

      // Check if phone is needed after profile loads
      const needs = !profile.user?.phone || profile.user.phone.trim() === ''
      if (needs && !phoneModalSkipped && !isLoading) {
        setShowPhoneModal(true)
      }

      await refreshMenus()
      await refreshManagementContext()
    } catch (err: any) {
      if (err.response?.status === 401) logout()
      else console.error('Failed to refresh profile:', err)
    }
  }

  const completeOAuthLogin = async (token: string) => {
    setIsLoading(true)

    // Store the token using KrossCheck's existing authentication key.
    localStorage.setItem('auth_token', token)

    try {
      // Fetch and validate the authenticated user's profile.
      const profile = await authService.getProfile()

      applyProfile(profile)

      // Preserve the existing phone collection behaviour.
      const needsPhone = !profile.user?.phone || profile.user.phone.trim() === ''

      const hasSkippedPhoneModal = localStorage.getItem('phone_modal_skipped') === 'true'

      if (needsPhone && !hasSkippedPhoneModal) {
        setShowPhoneModal(true)
      }

      await refreshMenus()
      await refreshManagementContext()
    } catch (error) {
      authService.clearAuthData()

      setUser(null)
      setOrg(null)
      setRole(null)
      setMemberships([])
      setMenus(EMPTY_MENUS)
      setPermissions([])
      setManagementContext(null)

      localStorage.removeItem('user_data')
      localStorage.removeItem('org_data')
      localStorage.removeItem('role_data')
      localStorage.removeItem('memberships')
      localStorage.removeItem('menus')
      localStorage.removeItem('user_permissions')

      throw error
    } finally {
      setIsLoading(false)
    }
  }

  // Handle modal actions
  const handlePhoneModalSkip = () => {
    setPhoneModalSkipped(true)
    setShowPhoneModal(false)
    localStorage.setItem('phone_modal_skipped', 'true')
  }

  const handlePhoneModalClose = () => {
    setShowPhoneModal(false)
    // Refresh to update user data
    refreshProfile()
  }

  // On mount, check if user has skipped before
  useEffect(() => {
    const skipped = localStorage.getItem('phone_modal_skipped') === 'true'
    setPhoneModalSkipped(skipped)
  }, [])

  // ── switchOrg ──────────────────────────────────────────────────────────────

  const switchOrg = async (orgId: string) => {
    setIsLoading(true)
    setManagementContext(null)
    try {
      const res = await apiClient.post(`/auth/switch-org/${orgId}`)
      if (res.data?.access_token) {
        localStorage.setItem('auth_token', res.data.access_token)
      }
      if (res.data?.org) {
        const newOrg = {
          id: res.data.org.id,
          name: res.data.org.name,
          slug: res.data.org.slug || '',
          isSystem: res.data.org.isSystem || false,
        }
        setOrg(newOrg)
        localStorage.setItem('org_data', JSON.stringify(newOrg))
      }
      if (res.data?.memberships) {
        setMemberships(res.data.memberships)
        localStorage.setItem('memberships', JSON.stringify(res.data.memberships))
      }
      if (res.data?.role) {
        setRole(res.data.role)
        localStorage.setItem('role_data', JSON.stringify(res.data.role))
      }
      // Re-fetch profile so permissions + menus are updated for the new org
      await refreshProfile()
    } catch (error: any) {
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  // ── Mount: restore cache then refresh from server ──────────────────────────

  useEffect(() => {
    const token = localStorage.getItem('auth_token')
    if (!token) {
      setIsLoading(false)
      return
    }

    const cachedUser = safeParse('user_data', null)
    const cachedOrg = safeParse('org_data', null)
    const cachedRole = safeParse('role_data', null)
    const cachedMemberships = safeParse('memberships', [])
    const cachedMenus = safeParse('menus', EMPTY_MENUS)
    const cachedPermissions = safeParse('user_permissions', [])

    if (cachedUser && typeof cachedUser === 'object') setUser(cachedUser)
    if (isValidOrg(cachedOrg)) setOrg(cachedOrg)
    if (cachedRole) setRole(cachedRole)
    if (Array.isArray(cachedMemberships)) setMemberships(cachedMemberships)
    if (cachedMenus?.globalMenus !== undefined) setMenus(cachedMenus)
    if (Array.isArray(cachedPermissions)) setPermissions(cachedPermissions)

    refreshProfile().finally(() => setIsLoading(false))
  }, [])

  // ── Auth actions ───────────────────────────────────────────────────────────

  const login = async (email: string, password: string) => {
    setIsLoading(true)
    try {
      const { access_token } = await authService.login({ email, password })
      localStorage.setItem('auth_token', access_token)
      await refreshProfile()
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        'Login failed. Please check your credentials.'
      throw new Error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const signup = async (userData: any) => {
    const referralCode = getStoredReferralCode()
    const { access_token } = await authService.signup({ ...userData, referralCode })
    localStorage.setItem('auth_token', access_token)
    if (referralCode) clearStoredReferralCode()
    await refreshProfile()
  }

  const logout = async () => {
    try {
      if (user?.id) await authService.logout(user.id)
    } catch (err) {
      console.warn('Logout API failed:', err)
    } finally {
      setUser(null)
      setOrg(null)
      setRole(null)
      setMemberships([])
      setMenus(EMPTY_MENUS)
      setPermissions([])
      setManagementContext(null)
      authService.clearAuthData()
    }
    localStorage.removeItem('auth_me_wallet')
    localStorage.removeItem('auth_me_metrics')
    localStorage.removeItem('auth_me_sectors')
  }

  const updateProfile = async (data: UpdateProfileData): Promise<{ message: string }> => {
    const response = await authService.updateProfile(data)
    await refreshProfile()
    return { message: response.message }
  }

  const updatePassword = async (data: UpdatePasswordData): Promise<{ message: string }> => {
    return authService.updatePassword(data)
  }

  const uploadAvatar = async (file: File): Promise<{ message: string }> => {
    const response = await authService.uploadAvatar(file)
    await refreshProfile()
    return { message: response.message }
  }

  // ── Provider ───────────────────────────────────────────────────────────────

  return (
    <AuthContext.Provider
      value={{
        user,
        org,
        role,
        memberships,
        menus,
        permissions,
        managementContext,
        managementContextLoading,
        refreshManagementContext,
        isLoading,
        login,
        signup,
        logout,
        switchOrg,
        refreshProfile,
        completeOAuthLogin,
        refreshMenus,
        updateProfile,
        updatePassword,
        uploadAvatar,
      }}
    >
      {children}

      <PhoneCollectionModal
        open={showPhoneModal}
        onClose={handlePhoneModalClose}
        onSkip={handlePhoneModalSkip}
      />
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
