// components/dashboard/user-menu.tsx
'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { User, Settings, LogOut, HelpCircle, ChevronDown, CreditCard, Bell, Building2 } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'

// Define the user shape that UserMenu accepts (matches what DashboardHeader provides)
interface PartialUser {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  avatar?: string | null
}

interface UserMenuProps {
  user: PartialUser | null
}

export function UserMenu({ user }: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const { logout, org: activeOrg, memberships } = useAuth()
  const router = useRouter()

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = async () => {
    await logout()
    const currentPath =
  window.location.pathname + window.location.search

router.push(
  `/login?redirect=${encodeURIComponent(currentPath)}`
)
  }

  // Helper functions for safe user data access
  const getDisplayName = () => {
    if (!user) return 'Guest'
    
    const firstName = user.firstName || ''
    const lastName = user.lastName || ''
    const fullName = [firstName, lastName].filter(Boolean).join(' ')
    
    return fullName || user.email || 'User'
  }

  const getInitials = () => {
    if (!user) return '?'
    
    const first = user.firstName?.[0] || ''
    const last = user.lastName?.[0] || ''
    const initials = (first + last).toUpperCase()
    
    return initials || user.email?.[0]?.toUpperCase() || '?'
  }

  const getEmail = () => {
    return user?.email || 'No email'
  }

  // Get organization name from AuthContext
  const getOrganizationName = () => {
    // First try to get from activeOrg
    if (activeOrg?.name) {
      return activeOrg.name
    }
    
    // Fallback to memberships if available
    if (memberships && memberships.length > 0) {
      const defaultMembership = memberships.find(m => m.isDefault) || memberships[0]
      // Handle both new and old membership formats
      if (defaultMembership?.org?.name) {
        return defaultMembership.org.name
      }
      // @ts-ignore - fallback for legacy format
      if (defaultMembership?.orgName) {
        // @ts-ignore
        return defaultMembership.orgName
      }
    }
    
    return null
  }

  const menuItems = [
    {
      label: 'Profile',
      href: '/dashboard/profile',
      icon: User,
    },
    {
      label: 'Settings',
      href: '/dashboard/settings',
      icon: Settings,
    },
    {
      label: 'Billing',
      href: '/dashboard/billing',
      icon: CreditCard,
    },
    {
      label: 'Notifications',
      href: '/dashboard/notifications',
      icon: Bell,
    },
    {
      label: 'Help & Support',
      href: '/dashboard/help',
      icon: HelpCircle,
    },
  ]

  const orgName = getOrganizationName()

  return (
    <div className="relative" ref={dropdownRef}>
      <Button
        variant="ghost"
        className="flex items-center space-x-2 p-2 hover:bg-slate-100/80 transition-all duration-200 rounded-xl"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center space-x-2">
          <div className="h-8 w-8 rounded-full bg-gradient-to-r from-blue-600 to-blue-400 flex items-center justify-center shadow-sm">
            <span className="text-white text-sm font-medium">
              {getInitials()}
            </span>
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-sm font-medium text-slate-800">
              {getDisplayName()}
            </p>
            <p className="text-xs text-slate-600">{getEmail()}</p>
          </div>
        </div>
        <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </Button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 rounded-xl shadow-xl bg-white ring-1 ring-black ring-opacity-5 divide-y divide-slate-100 overflow-hidden">
          {/* User info */}
          <div className="px-4 py-3 bg-gradient-to-r from-slate-50 to-white">
            <p className="text-sm font-semibold text-slate-900">
              {getDisplayName()}
            </p>
            <p className="text-sm text-slate-600 truncate">{getEmail()}</p>
            {orgName && (
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                <Building2 className="h-3 w-3 text-slate-400" />
                {orgName}
              </p>
            )}
          </div>

          {/* Menu items */}
          <div className="py-1">
            {menuItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="flex items-center px-4 py-2.5 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors duration-150 group"
                onClick={() => setIsOpen(false)}
              >
                <item.icon className="mr-3 h-4 w-4 text-slate-400 group-hover:text-blue-500 transition-colors" />
                {item.label}
              </Link>
            ))}
          </div>

          {/* Logout */}
          <div className="py-1">
            <button
              onClick={handleLogout}
              className="flex w-full items-center px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors duration-150 group"
            >
              <LogOut className="mr-3 h-4 w-4 text-red-500 group-hover:text-red-600" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}