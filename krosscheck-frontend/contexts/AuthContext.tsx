'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { authService } from '@/lib/services/auth.service'
import { User, AuthResponse } from '@/types/auth'

interface AuthContextType {
  user: User | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (userData: any) => Promise<void>
  logout: () => Promise<void>
  refreshToken: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // contexts/AuthContext.tsx
  useEffect(() => {
    // Try to restore user on first load with proper error handling
    const initializeAuth = async () => {
      const token = localStorage.getItem('auth_token')

      if (!token) {
        setIsLoading(false)
        return
      }

      try {
        // Verify token is still valid by making a simple API call
        const response = await authService.refreshToken()
        setUser({
          ...response.user,
          image: response.user.image ?? '',
          studentId: response.user.studentId ?? '',
        })
        localStorage.setItem('auth_token', response.access_token)
      } catch (err) {
        console.warn('Token validation failed:', err)
        // Clear invalid token
        localStorage.removeItem('auth_token')
        setUser(null)
      } finally {
        setIsLoading(false)
      }
    }

    initializeAuth()
  }, [])


  const login = async (email: string, password: string) => {
    try {
      const response = await authService.login({ email, password })
      setUser({
        ...response.user,
        image: response.user.image ?? '',
        studentId: response.user.studentId ?? '',
      })
      localStorage.setItem('auth_token', response.access_token)
    } catch (error) {
      // Clear any existing token on login failure
      localStorage.removeItem('auth_token')
      setUser(null)
      throw error // Re-throw to handle in the login page
    }
  }

  const signup = async (userData: any) => {
    try {
      const response = await authService.signup(userData)
      setUser({
        ...response.user,
        image: response.user.image ?? '',
        studentId: response.user.studentId ?? '',
      })
      localStorage.setItem('auth_token', response.access_token)
    } catch (error) {
      localStorage.removeItem('auth_token')
      setUser(null)
      throw error
    }
  }

  const logout = async () => {
    try {
      if (user?.id) {
        await authService.logout(user.id)
      }
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      // Always clear local state regardless of API call success
      setUser(null)
      localStorage.removeItem('auth_token')
    }
  }

  const refreshToken = async () => {
    try {
      const response = await authService.refreshToken()
      setUser({
        ...response.user,
        image: response.user.image ?? '',
        studentId: response.user.studentId ?? '',
      })
      localStorage.setItem('auth_token', response.access_token)
      // No return value to match Promise<void>
    } catch (err) {
      console.warn('Refresh token failed', err)
      setUser(null)
      localStorage.removeItem('auth_token')
      throw err
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        signup,
        logout,
        refreshToken,
      }}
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