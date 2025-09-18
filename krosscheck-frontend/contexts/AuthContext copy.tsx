// contexts/AuthContext.tsx
'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { authService } from '@/lib/services/auth.service'
import {
  UserProfile,
  Role,
  ProfileResponse,
  Organization,
  AuthResponse
} from '@/types/auth'

interface AuthContextType {
  user: UserProfile | null
  org: Organization | null
  role: Role | null
  memberships: Array<{
    org: Organization
    role: Role
    isDefault: boolean
    status: string
  }>
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (userData: any) => Promise<void>
  logout: () => Promise<void>
  switchOrg: (orgId: string) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [org, setOrg] = useState<Organization | null>(null)
  const [role, setRole] = useState<Role | null>(null)
  const [memberships, setMemberships] = useState<AuthContextType['memberships']>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)

  // Initialize auth on mount
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const profile = await authService.getProfile()
        updateAuthState(profile)
      } catch (err) {
        console.error('Failed to initialize auth:', err)
        authService.clearAuthData()
        setUser(null)
        setOrg(null)
        setRole(null)
        setMemberships([])
      } finally {
        setIsLoading(false)
      }
    }
    initializeAuth()
  }, [])

  // Centralized state updater
  const updateAuthState = (profile: ProfileResponse) => {
    setUser(profile.user)
    setOrg(profile.org || null)
    setRole(profile.role || null)
    setMemberships(profile.memberships || [])

    localStorage.setItem('user_data', JSON.stringify(profile.user))
    localStorage.setItem('org_data', JSON.stringify(profile.org))
    localStorage.setItem('role_data', JSON.stringify(profile.role))
    localStorage.setItem('memberships_data', JSON.stringify(profile.memberships))
  }

  const login = async (email: string, password: string) => {
    const response = (await authService.login({ email, password })) as AuthResponse
    if (!response.user) throw new Error('No user returned from login')
    const token = response.access_token || response.token
    if (!token) throw new Error('No auth token received')
    localStorage.setItem('auth_token', token)

    const profile = await authService.getProfile()
    updateAuthState(profile)
  }

  const signup = async (userData: any) => {
    const response = (await authService.signup(userData)) as AuthResponse
    if (!response.user) throw new Error('No user returned from signup')
    const token = response.access_token || response.token
    if (!token) throw new Error('No auth token received')
    localStorage.setItem('auth_token', token)

    const profile = await authService.getProfile()
    updateAuthState(profile)
  }

  const logout = async () => {
    try {
      if (user?.id) await authService.logout(user.id)
    } catch (err) {
      console.warn('Logout API failed, proceeding client-side', err)
    } finally {
      setUser(null)
      setOrg(null)
      setRole(null)
      setMemberships([])
      localStorage.clear()
    }
  }

  const switchOrg = async (orgId: string) => {
    try {
      const response = await authService.switchOrganization(orgId)
      const token = response.access_token || response.token
      if (!token) throw new Error('No token received from switchOrg')
      localStorage.setItem('auth_token', token)

      // Refresh profile after switch
      const profile = await authService.getProfile()
      updateAuthState(profile)
    } catch (err) {
      console.error('Failed to switch organization:', err)
      throw err
    }
  }

  return (
    <AuthContext.Provider
      value={{ user, org, role, memberships, isLoading, login, signup, logout, switchOrg }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
