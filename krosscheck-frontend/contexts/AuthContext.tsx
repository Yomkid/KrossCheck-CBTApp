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

  // helper to apply profile everywhere
  const applyProfile = (profile: ProfileResponse) => {
    setUser(profile.user)
    if (profile.org) setOrg({ id: profile.org.id, name: profile.org.name })
    else setOrg(null)

    setRole(profile.role ?? null)

    if (profile.memberships) {
      setMemberships(
        profile.memberships.map(m => ({
          orgId: m.org.id,
          orgName: m.org.name,
          role: m.role,
          isDefault: m.isDefault,
          status: m.status,
        }))
      )
    } else {
      setMemberships([])
    }

    // persist in localStorage
    localStorage.setItem('user_data', JSON.stringify(profile.user))
    localStorage.setItem('org_data', JSON.stringify(profile.org ?? {}))
    localStorage.setItem('role_data', JSON.stringify(profile.role ?? {}))
    localStorage.setItem('memberships', JSON.stringify(profile.memberships ?? []))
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
  // fetch menus for active org
  const refreshMenus = async () => {
    try {
      if (!org?.id) {
        setMenus([])
        return
      }

      const orgMenus = await menuService.getUserMenus(org.id)

      // ✅ Ensure it's always an array before saving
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

    // restore cached data before hitting API
    const cachedUser = localStorage.getItem('user_data')
    const cachedOrg = localStorage.getItem('org_data')
    const cachedRole = localStorage.getItem('role_data')
    const cachedMenus = localStorage.getItem('menus')

    if (cachedUser) setUser(JSON.parse(cachedUser))
    if (cachedOrg) setOrg(JSON.parse(cachedOrg))
    if (cachedRole) setRole(JSON.parse(cachedRole))
    if (cachedMenus) setMenus(JSON.parse(cachedMenus))

    refreshProfile().finally(() => setIsLoading(false))
  }, [])

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const { access_token } = await authService.login({ email, password });
      localStorage.setItem('auth_token', access_token);
      await refreshProfile();
    } catch (error: any) {
      // ⚠️ FIX: Extract the actual backend error message
      const errorMessage = error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        'Login failed. Please check your credentials.';

      // Throw a new error with the actual message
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
        await authService.logout(user.id) // ✅ pass userId here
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
