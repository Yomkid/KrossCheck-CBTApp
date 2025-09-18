'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { authService } from '@/lib/services/auth.service'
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
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (userData: any) => Promise<void>
  logout: () => Promise<void>
  switchOrg: (orgId: string) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [org, setOrg] = useState<{ id: string; name: string } | null>(null)
  const [role, setRole] = useState<Role | null>(null)
  const [memberships, setMemberships] = useState<Membership[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)

  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem('auth_token')
      if (!token) {
        setIsLoading(false)
        return
      }

      try {
        const profile: ProfileResponse = await authService.getProfile()

        setUser(profile.user)
        if (profile.org) {
          setOrg({ id: profile.org.id, name: profile.org.name })
        }
        if (profile.role) setRole(profile.role)
        if (profile.memberships) {
          setMemberships(
            profile.memberships.map(m => ({
              orgId: m.org.id,
              orgName: m.org.name,
              role: m.role,
              isDefault: m.isDefault,
              status: m.status
            }))
          )
        }

        // Persist to localStorage
        localStorage.setItem('auth_token', token)
        localStorage.setItem('user_data', JSON.stringify(profile.user))
        localStorage.setItem('org_data', JSON.stringify(profile.org))
        localStorage.setItem('role_data', JSON.stringify(profile.role))
        localStorage.setItem('memberships', JSON.stringify(profile.memberships || []))
      } catch (err) {
        console.error('Failed to initialize auth:', err)
        localStorage.clear()
      } finally {
        setIsLoading(false)
      }
    }
    initializeAuth()
  }, [])

  const login = async (email: string, password: string) => {
    const res = await authService.login({ email, password })
    if (!res.user) throw new Error('No user returned')

    setUser(res.user)
    if (res.org) setOrg({ id: res.org.id, name: res.org.name })
    if (res.role) setRole(res.role)
    if (res.memberships) {
      setMemberships(
        res.memberships.map((m: { org: { id: any; name: any }; role: any; isDefault: any; status: any }) => ({
          orgId: m.org.id,
          orgName: m.org.name,
          role: m.role,
          isDefault: m.isDefault,
          status: m.status
        }))
      )
    }


    localStorage.setItem('auth_token', res.access_token || res.token!)
    localStorage.setItem('user_data', JSON.stringify(res.user))
    localStorage.setItem('org_data', JSON.stringify(res.org))
    localStorage.setItem('role_data', JSON.stringify(res.role))
    localStorage.setItem('memberships', JSON.stringify(res.memberships || []))
  }

  const signup = async (userData: any) => {
    const res = await authService.signup(userData)
    if (!res.user) throw new Error('No user returned')

    setUser(res.user)
    if (res.org) setOrg({ id: res.org.id, name: res.org.name })
    if (res.role) setRole(res.role)
    if (res.memberships) {
      setMemberships(
        res.memberships.map((m: { org: { id: any; name: any }; role: any; isDefault: any; status: any }) => ({
          orgId: m.org.id,
          orgName: m.org.name,
          role: m.role,
          isDefault: m.isDefault,
          status: m.status
        }))
      )
    }


    localStorage.setItem('auth_token', res.access_token || res.token!)
    localStorage.setItem('user_data', JSON.stringify(res.user))
    localStorage.setItem('org_data', JSON.stringify(res.org))
    localStorage.setItem('role_data', JSON.stringify(res.role))
    localStorage.setItem('memberships', JSON.stringify(res.memberships || []))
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
      localStorage.clear()
    }
  }

  const switchOrg = async (orgId: string) => {
    const res = await authService.switchOrganization(orgId)

    if (res.user) setUser(res.user)
    if (res.org) setOrg({ id: res.org.id, name: res.org.name })
    if (res.role) setRole(res.role)
    if (res.memberships) setMemberships(res.memberships)

    localStorage.setItem('auth_token', res.access_token || res.token!)
    localStorage.setItem('user_data', JSON.stringify(res.user))
    localStorage.setItem('org_data', JSON.stringify(res.org))
    localStorage.setItem('role_data', JSON.stringify(res.role))
    localStorage.setItem('memberships', JSON.stringify(res.memberships || []))
  }

  return (
    <AuthContext.Provider
      value={{ user, org, role, memberships, isLoading, login, signup, logout, switchOrg }}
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
