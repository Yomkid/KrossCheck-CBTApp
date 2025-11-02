'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { authService } from '@/lib/services/auth.service'
import { menuService, MenuItem } from '@/lib/services/menu.service'
import { UserProfile, ProfileResponse, Role } from '@/types/auth'

interface Membership {
  orgId: string
  orgName: string
  role: Role
  isDefault: boolean
  status: string
}

interface AuthContextType {
  user: UserProfile | null
  org: { id: string; name: string } | null
  role: Role | null
  memberships: Membership[]
  menus: MenuItem[]
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (userData: any) => Promise<void>
  logout: () => Promise<void>
  switchOrg: (orgId: string) => Promise<void>
  refreshProfile: () => Promise<void>
  refreshMenus: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [org, setOrg] = useState<{ id: string; name: string } | null>(null)
  const [role, setRole] = useState<Role | null>(null)
  const [memberships, setMemberships] = useState<Membership[]>([])
  const [menus, setMenus] = useState<MenuItem[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)

  // Helper to safely parse localStorage data
  const safeParse = (key: string, fallback: any) => {
    try {
      const item = localStorage.getItem(key)
      return item ? JSON.parse(item) : fallback
    } catch {
      return fallback
    }
  }

  // Helper to check if org object is valid
  const isValidOrg = (orgObj: any): orgObj is { id: string; name: string } => {
    return orgObj && typeof orgObj === 'object' && orgObj.id && orgObj.name
  }

  // helper to apply profile everywhere
  // const applyProfile = (profile: ProfileResponse) => {
  //   console.log('🔍 Applying profile:', profile) // Debug log

  //   setUser(profile.user)

  //   // FIX: Properly handle org data
  //   if (profile.org && profile.org.id && profile.org.name) {
  //     const validOrg = { id: profile.org.id, name: profile.org.name }
  //     setOrg(validOrg)
  //     localStorage.setItem('org_data', JSON.stringify(validOrg))
  //   } else {
  //     setOrg(null)
  //     localStorage.setItem('org_data', 'null') // Store as string 'null'
  //   }

  //   setRole(profile.role ?? null)
  //   localStorage.setItem('role_data', JSON.stringify(profile.role ?? null))

  //   if (profile.memberships) {
  //     const validMemberships = profile.memberships
  //       .filter(m => m.org && m.org.id && m.org.name)
  //       .map(m => ({
  //         orgId: m.org.id,
  //         orgName: m.org.name,
  //         role: m.role,
  //         isDefault: m.isDefault,
  //         status: m.status,
  //       }))
  //     setMemberships(validMemberships)
  //     localStorage.setItem('memberships', JSON.stringify(validMemberships))
  //   } else {
  //     setMemberships([])
  //     localStorage.setItem('memberships', '[]')
  //   }

  //   // persist user data
  //   localStorage.setItem('user_data', JSON.stringify(profile.user))
  // }

  // const applyProfile = (profile: any) => { // Use 'any' temporarily to avoid type issues
  //   console.log('🔍 Applying profile:', profile)

  //   setUser(profile.user)

  //   // Set org
  //   if (profile.org && profile.org.id && profile.org.name) {
  //     const validOrg = { id: profile.org.id, name: profile.org.name }
  //     setOrg(validOrg)
  //     localStorage.setItem('org_data', JSON.stringify(validOrg))
  //   }

  //   // FIX: Handle the role data correctly
  //   let userRole = null

  //   // If role is a boolean (true/false), get the actual role from memberships
  //   if (typeof profile.role === 'boolean') {
  //     // Get role from memberships for the current org
  //     if (profile.memberships && profile.memberships.length > 0) {
  //       // Find membership that matches current org
  //       const currentMembership = profile.memberships.find((m: any) =>
  //         m.org.id === profile.org?.id
  //       )
  //       userRole = currentMembership?.role || profile.memberships[0]?.role
  //     }
  //   } else if (profile.role && typeof profile.role === 'object') {
  //     // If role is already an object, use it directly
  //     userRole = profile.role
  //   }

  //   console.log('🔍 Setting role:', userRole)
  //   setRole(userRole)
  //   localStorage.setItem('role_data', JSON.stringify(userRole))

  //   // Set memberships
  //   if (profile.memberships) {
  //     const validMemberships = profile.memberships
  //       .filter((m: any) => m.org && m.org.id && m.org.name)
  //       .map((m: any) => ({
  //         orgId: m.org.id,
  //         orgName: m.org.name,
  //         role: m.role,
  //         isDefault: m.isDefault || false, // Add default value
  //         status: m.status || 'ACTIVE',
  //       }))
  //     setMemberships(validMemberships)
  //     localStorage.setItem('memberships', JSON.stringify(validMemberships))
  //   }

  //   // Store permissions if available
  //   if (profile.permissions) {
  //     localStorage.setItem('user_permissions', JSON.stringify(profile.permissions))
  //   }

  //   localStorage.setItem('user_data', JSON.stringify(profile.user))
  // }


  const applyProfile = (profile: any) => {
    console.log('🔍 [AUTH] RAW PROFILE FROM BACKEND:', profile)

    setUser(profile.user)

    // Set org
    if (profile.org && profile.org.id && profile.org.name) {
      const validOrg = { id: profile.org.id, name: profile.org.name }
      setOrg(validOrg)
      localStorage.setItem('org_data', JSON.stringify(validOrg))
    }

    // FIX: Handle the role data correctly
    let userRole = null

    console.log('🔍 [AUTH] Profile role type:', typeof profile.role, 'value:', profile.role)
    console.log('🔍 [AUTH] Memberships:', profile.memberships)

    // If role is a boolean (true/false), get the actual role from memberships
    if (typeof profile.role === 'boolean') {
      console.log('🔍 [AUTH] Role is boolean, extracting from memberships')
      // Get role from memberships for the current org
      if (profile.memberships && profile.memberships.length > 0) {
        // Find membership that matches current org
        const currentMembership = profile.memberships.find((m: any) =>
          m.org.id === profile.org?.id
        )
        userRole = currentMembership?.role || profile.memberships[0]?.role
        console.log('🔍 [AUTH] Extracted role from memberships:', userRole)
      }
    } else if (profile.role && typeof profile.role === 'object') {
      // If role is already an object, use it directly
      userRole = profile.role
      console.log('🔍 [AUTH] Using direct role object:', userRole)
    }

    console.log('🔍 [AUTH] Final role being set:', userRole)
    setRole(userRole)
    localStorage.setItem('role_data', JSON.stringify(userRole))

    // Log permissions for debugging
    if (profile.permissions) {
      console.log('🔍 [AUTH] User permissions:', profile.permissions)
      const permissionNames = profile.permissions.map((p: any) => p.name)
      console.log('🔍 [AUTH] Permission names:', permissionNames)
      console.log('🔍 [AUTH] Has TRANSACTION_STATS_VIEW:', permissionNames.includes('TRANSACTION_STATS_VIEW'))
      console.log('🔍 [AUTH] Has TRANSACTION_READ:', permissionNames.includes('TRANSACTION_READ'))
    }

    // Set memberships
    if (profile.memberships) {
      const validMemberships = profile.memberships
        .filter((m: any) => m.org && m.org.id && m.org.name)
        .map((m: any) => ({
          orgId: m.org.id,
          orgName: m.org.name,
          role: m.role,
          isDefault: m.isDefault || false,
          status: m.status || 'ACTIVE',
        }))
      setMemberships(validMemberships)
      localStorage.setItem('memberships', JSON.stringify(validMemberships))
    }

    // Store permissions if available
    if (profile.permissions) {
      localStorage.setItem('user_permissions', JSON.stringify(profile.permissions))
    }

    localStorage.setItem('user_data', JSON.stringify(profile.user))
  }

  // fetch fresh profile
  const refreshProfile = async () => {
    try {
      const profile = await authService.getProfile()
      applyProfile(profile)
      await refreshMenus()
    } catch (err: any) {
      if (err.response?.status === 401) {
        console.error('Session expired, logging out')
        logout()
      } else {
        console.error('Failed to refresh profile (keeping session):', err)
      }
    }
  }

  // fetch menus for active org
  const refreshMenus = async () => {
    try {
      if (!org?.id) {
        console.log('No org ID available for fetching menus')
        setMenus([])
        return
      }

      const orgMenus = await menuService.getUserMenus(org.id)
      const safeMenus = Array.isArray(orgMenus) ? orgMenus : []
      setMenus(safeMenus)
      localStorage.setItem('menus', JSON.stringify(safeMenus))
    } catch (err) {
      console.error('❌ Failed to fetch menus:', err)
      setMenus([])
      localStorage.setItem('menus', JSON.stringify([]))
    }
  }

  // initialize on mount
  useEffect(() => {
    const token = localStorage.getItem('auth_token')
    if (!token) {
      setIsLoading(false)
      return
    }

    // FIX: Safely restore cached data with proper null checks
    const cachedUser = safeParse('user_data', null)
    const cachedOrg = safeParse('org_data', null)
    const cachedRole = safeParse('role_data', null)
    const cachedMemberships = safeParse('memberships', [])
    const cachedMenus = safeParse('menus', [])

    console.log('🔄 Restoring cached data:', {
      cachedUser,
      cachedOrg,
      cachedRole,
      cachedMemberships,
      cachedMenus
    })

    // Only set if valid
    if (cachedUser && typeof cachedUser === 'object') setUser(cachedUser)
    if (isValidOrg(cachedOrg)) setOrg(cachedOrg)
    if (cachedRole) setRole(cachedRole)
    if (Array.isArray(cachedMemberships)) setMemberships(cachedMemberships)
    if (Array.isArray(cachedMenus)) setMenus(cachedMenus)

    refreshProfile().finally(() => setIsLoading(false))
  }, [])

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const { access_token } = await authService.login({ email, password });
      localStorage.setItem('auth_token', access_token);
      await refreshProfile();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        'Login failed. Please check your credentials.';
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (userData: any) => {
    const { access_token } = await authService.signup(userData)
    localStorage.setItem('auth_token', access_token)
    await refreshProfile()
  }

  const logout = async () => {
    try {
      if (user?.id) {
        await authService.logout(user.id)
      }
    } catch (err) {
      console.warn('Logout API failed:', err)
    } finally {
      setUser(null)
      setOrg(null)
      setRole(null)
      setMemberships([])
      setMenus([])
      authService.clearAuthData()
    }
  }

  const switchOrg = async (orgId: string) => {
    await authService.switchOrganization(orgId)
    await refreshProfile()
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        org,
        role,
        memberships,
        menus,
        isLoading,
        login,
        signup,
        logout,
        switchOrg,
        refreshProfile,
        refreshMenus,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}