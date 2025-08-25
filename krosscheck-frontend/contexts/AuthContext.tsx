// contexts/AuthContext.tsx
'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { authService } from '@/lib/services/auth.service'
import { User } from '@/types/auth'

interface AuthContextType {
  user: User | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (userData: any) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const initializeAuth = () => {
      console.log('🔄 AuthProvider initializing...')
      const token = localStorage.getItem('auth_token')
      const userData = localStorage.getItem('user_data')
      
      console.log('📦 Stored token:', token ? 'Exists' : 'Missing')
      console.log('📦 Stored user data:', userData ? 'Exists' : 'Missing')

      if (token && userData) {
        try {
          const parsedUser = JSON.parse(userData)
          console.log('✅ Restoring user from storage:', parsedUser.email)
          setUser(parsedUser)
        } catch (error) {
          console.error('❌ Error parsing user data:', error)
          localStorage.removeItem('user_data')
        }
      } else if (token && !userData) {
        console.log('⚠️ Token exists but no user data. User might need to re-login.')
      }
      
      setIsLoading(false)
      console.log('🏁 Auth initialization complete')
    }

    initializeAuth()
  }, [])

  const login = async (email: string, password: string) => {
    try {
      console.log('🔐 Attempting login for:', email)
      const response = await authService.login({ email, password })
      
      setUser({
        ...response.user,
        image: response.user.image ?? '',
        studentId: response.user.studentId ?? '',
      })
      
      localStorage.setItem('auth_token', response.access_token)
      localStorage.setItem('user_data', JSON.stringify(response.user))
      
      console.log('✅ Login successful, token stored')
      
    } catch (error) {
      console.error('❌ Login failed:', error)
      localStorage.removeItem('auth_token')
      localStorage.removeItem('user_data')
      setUser(null)
      throw error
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
      localStorage.setItem('user_data', JSON.stringify(response.user))
    } catch (error) {
      localStorage.removeItem('auth_token')
      localStorage.removeItem('user_data')
      setUser(null)
      throw error
    }
  }

  const logout = async () => {
    try {
      console.log('🚪 Logging out...')
      if (user?.id) {
        await authService.logout(user.id)
      }
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      setUser(null)
      localStorage.removeItem('auth_token')
      localStorage.removeItem('user_data')
      console.log('✅ Logout complete')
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