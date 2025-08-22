'use client'

import React, { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '@/lib/services/auth.service';
import { User, AuthResponse } from '@/types/auth';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (userData: any) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      if (token) {
        // Verify token is still valid
        const response = await authService.refreshToken();
        setUser({
          ...response.user,
          image: response.user.image ?? '',
          studentId: response.user.studentId ?? ''
        });
        localStorage.setItem('auth_token', response.access_token);
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem('auth_token');
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const response = await authService.login({ email, password });
    setUser(response.user);
    localStorage.setItem('auth_token', response.access_token);
  };

  const signup = async (userData: any) => {
    const response = await authService.signup(userData);
    setUser(response.user);
    localStorage.setItem('auth_token', response.access_token);
  };

  const logout = async () => {
    if (user?.id) {
      await authService.logout(user.id);
    }
    setUser(null);
    localStorage.removeItem('auth_token');
  };

  const refreshToken = async () => {
    const response = await authService.refreshToken();
    setUser(response.user);
    localStorage.setItem('auth_token', response.access_token);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      isLoading, 
      login, 
      signup, 
      logout, 
      refreshToken 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}