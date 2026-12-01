// components/dashboard/user-menu.tsx
'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  User,
  Settings,
  LogOut,
  HelpCircle,
  CreditCard,
  Bell,
  Building2,
  CheckCheck,
  Archive,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useNotifications } from '@/hooks/useNotifications'
import { Button } from '@/components/ui/button'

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
  const [activeTab, setActiveTab] = useState<'menu' | 'notifications'>('menu')
  const dropdownRef = useRef<HTMLDivElement>(null)
  const { logout, org: activeOrg, memberships } = useAuth()
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead, archive } =
    useNotifications()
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

  // Reset to menu tab when closing
  useEffect(() => {
    if (!isOpen) setActiveTab('menu')
  }, [isOpen])

  const handleLogout = async () => {
    await logout()
    const currentPath = window.location.pathname + window.location.search

    router.push(`/login?redirect=${encodeURIComponent(currentPath)}`)
  }

  const getInitials = () => {
    if (!user) return '?'
    const first = user.firstName?.[0] || ''
    const last = user.lastName?.[0] || ''
    return (first + last).toUpperCase() || user.email?.[0]?.toUpperCase() || '?'
  }

  const getDisplayName = () => {
    if (!user) return 'Guest'
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ')
    return fullName || user.email || 'User'
  }

  const getEmail = () => user?.email || 'No email'

  const getOrganizationName = () => {
    if (activeOrg?.name) return activeOrg.name
    if (memberships?.length) {
      const m = memberships.find((m) => m.isDefault) || memberships[0]
      if (m?.org?.name) return m.org.name
    }
    return null
  }

  const menuItems = [
    { label: 'Profile', href: '/dashboard/profile', icon: User },
    { label: 'Settings', href: '/dashboard/settings', icon: Settings },
    { label: 'Billing', href: '/dashboard/billing', icon: CreditCard },
    { label: 'Help & Support', href: '/dashboard/help', icon: HelpCircle },
  ]

  const orgName = getOrganizationName()

  return (
    <div className="relative" ref={dropdownRef}>
      {/* ── Trigger: avatar circle only, red dot if unread ── */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative flex items-center justify-center h-9 w-9 rounded-full bg-gradient-to-r from-blue-600 to-blue-400 shadow-sm hover:opacity-90 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        aria-label="Open user menu"
      >
        {user?.avatar ? (
          <img
            src={user.avatar}
            alt={getDisplayName()}
            className="h-9 w-9 rounded-full object-cover"
          />
        ) : (
          <span className="text-white text-sm font-medium select-none">{getInitials()}</span>
        )}

        {/* Red notification dot */}
        {/* {unreadCount > 0 && (
          <span className="absolute top-0 right-0 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white" />
        )} */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* ── Dropdown ── */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 rounded-xl shadow-xl bg-white ring-1 ring-black/5 overflow-hidden">
          {/* User info header */}
          <div className="px-4 py-3 bg-gradient-to-r from-slate-50 to-white border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-gradient-to-r from-blue-600 to-blue-400 flex items-center justify-center shadow-sm shrink-0">
                {user?.avatar ? (
                  <img src={user.avatar} alt="" className="h-9 w-9 rounded-full object-cover" />
                ) : (
                  <span className="text-white text-sm font-medium">{getInitials()}</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">{getDisplayName()}</p>
                <p className="text-xs text-slate-500 truncate">{getEmail()}</p>
                {orgName && (
                  <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                    <Building2 className="h-3 w-3 shrink-0" />
                    <span className="truncate">{orgName}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Tab switcher */}
          <div className="flex border-b border-slate-100">
            <button
              onClick={() => setActiveTab('menu')}
              className={`flex-1 py-2 text-xs font-medium transition-colors ${
                activeTab === 'menu'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Menu
            </button>
            <button
              onClick={() => setActiveTab('notifications')}
              className={`flex-1 py-2 text-xs font-medium transition-colors relative ${
                activeTab === 'notifications'
                  ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Notifications
              {unreadCount > 0 && (
                <span className="ml-1.5 inline-flex items-center justify-center h-4 min-w-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
          </div>

          {/* ── Menu Tab ── */}
          {activeTab === 'menu' && (
            <>
              <div className="py-1">
                {menuItems.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="flex items-center px-4 py-2.5 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors group"
                    onClick={() => setIsOpen(false)}
                  >
                    <item.icon className="mr-3 h-4 w-4 text-slate-400 group-hover:text-blue-500 transition-colors" />
                    {item.label}
                  </Link>
                ))}
              </div>
              <div className="border-t border-slate-100 py-1">
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors group"
                >
                  <LogOut className="mr-3 h-4 w-4 text-red-500" />
                  Sign out
                </button>
              </div>
            </>
          )}

          {/* ── Notifications Tab ── */}
          {activeTab === 'notifications' && (
            <div className="max-h-80 overflow-y-auto">
              {/* Header row */}
              <div className="flex items-center justify-between px-4 py-2 sticky top-0 bg-white border-b border-slate-100">
                <span className="text-xs text-slate-500">
                  {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
                </span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              {loading && <p className="px-4 py-6 text-sm text-slate-400 text-center">Loading…</p>}

              {!loading && notifications.length === 0 && (
                <div className="px-4 py-8 text-center">
                  <Bell className="h-8 w-8 text-slate-200 mx-auto mb-2" />
                  <p className="text-sm text-slate-400">No notifications yet</p>
                </div>
              )}

              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`flex gap-3 px-4 py-3 border-b border-slate-50 last:border-0 ${
                    n.status === 'UNREAD' ? 'bg-blue-50/40' : ''
                  }`}
                >
                  {/* Unread dot */}
                  <div className="mt-1.5 shrink-0">
                    {n.status === 'UNREAD' ? (
                      <span className="block h-2 w-2 rounded-full bg-blue-500" />
                    ) : (
                      <span className="block h-2 w-2 rounded-full bg-transparent" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{n.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-1 shrink-0">
                    {n.status === 'UNREAD' && (
                      <button
                        onClick={() => markAsRead(n.id)}
                        className="p-1 rounded hover:bg-green-100 transition-colors"
                        title="Mark as read"
                      >
                        <CheckCheck className="h-3.5 w-3.5 text-green-500" />
                      </button>
                    )}
                    <button
                      onClick={() => archive(n.id)}
                      className="p-1 rounded hover:bg-slate-100 transition-colors"
                      title="Archive"
                    >
                      <Archive className="h-3.5 w-3.5 text-slate-400" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
