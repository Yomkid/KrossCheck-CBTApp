'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Settings,
  HelpCircle,
  LayoutDashboard,
  ClipboardList,
  BookText,
  FileQuestion,
  BarChart3,
  Users,
  Home,
  Building2,
  ChevronDown,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Icons } from '@/components/icons'
import { menuService, MenuItem } from '@/lib/services/menu.service'
import { handleApiError } from '@/lib/utils/error-handler'
import { useOrganizations } from "@/hooks/useOrganizations"
import { useAuth } from '@/contexts/AuthContext'
import Image from 'next/image'

// Icon mapping for API-driven menus
const iconComponents = {
  Home,
  LayoutDashboard,
  ClipboardList,
  BookText,
  FileQuestion,
  BarChart3,
  Users,
  Settings,
  HelpCircle,
  Building2,
}

// Helper function to get initials from organization name
const getInitials = (name: string) => {
  return name
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function DashboardSidebar() {
  const pathname = usePathname()
  const { orgs, activeOrg, switchOrg, loading: orgsLoading } = useOrganizations()
  const { user } = useAuth()

  const [menus, setMenus] = useState<MenuItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const init = async () => {
      await fetchMenus()
    }
    init()
  }, [activeOrg?.id]) // Refetch menus when active org changes

  const handleOrgSwitch = async (orgId: string) => {
    try {
      await switchOrg(orgId)
      await fetchMenus()
    } catch (e) {
      console.error('❌ Org switch failed:', e)
      setError('Failed to switch organization. Please try again.')
    }
  }

  const fetchMenus = async () => {
    try {
      setIsLoading(true)
      setError(null)
      const userMenus = await menuService.getUserMenus()
      setMenus(userMenus)
    } catch (e) {
      console.error('❌ Failed to fetch menus:', e)
      const apiError = handleApiError(e, 'Failed to load navigation menus')
      setError(apiError.message)
      // fallback to default menus
      setMenus(getDefaultMenus())
    } finally {
      setIsLoading(false)
    }
  }

  // Default menus in case API fails
  const getDefaultMenus = (): MenuItem[] => [
    {
      id: '1', 
      title: 'Dashboard', 
      path: '/dashboard', 
      icon: 'LayoutDashboard', 
      order: 1, 
      isVisible: true, 
      children: [],
      orgId: null,
      permissionId: null,
      parentId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: '2', 
      title: 'Exams', 
      path: '/dashboard/exams', 
      icon: 'ClipboardList', 
      order: 2, 
      isVisible: true, 
      children: [],
      orgId: null,
      permissionId: null,
      parentId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: '3', 
      title: 'Questions', 
      path: '/dashboard/questions', 
      icon: 'FileQuestion', 
      order: 3, 
      isVisible: true, 
      children: [],
      orgId: null,
      permissionId: null,
      parentId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
  ]

  const isActive = (menuPath: string) => {
    if (menuPath === '/dashboard') return pathname === menuPath
    return pathname.startsWith(menuPath)
  }

  const renderMenuItems = (items: MenuItem[], level = 0) =>
    items
      .filter((i) => i.isVisible)
      .sort((a, b) => a.order - b.order)
      .map((item) => {
        const Icon = iconComponents[item.icon as keyof typeof iconComponents] || LayoutDashboard
        const active = isActive(item.path)

        return (
          <li key={item.id}>
            <Link
              href={item.path}
              className={cn(
                'group flex items-center gap-x-3 rounded-md p-2 text-sm font-semibold transition-colors',
                active ? 'bg-blue-50 text-blue-600' : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600',
                level > 0 && 'ml-4 text-xs'
              )}
            >
              <Icon
                className={cn(
                  'h-6 w-6 shrink-0',
                  active ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600',
                  level > 0 && 'h-4 w-4'
                )}
              />
              <span>{item.title}</span>
            </Link>

            {item.children && item.children.length > 0 && (
              <ul className="ml-6 mt-1 space-y-1">{renderMenuItems(item.children, level + 1)}</ul>
            )}
          </li>
        )
      })

  if (isLoading) {
    return (
      <div className="hidden lg:fixed lg:inset-y-0 lg:w-72 lg:flex lg:flex-col border-r border-slate-200 bg-white p-6">
        <div className="h-8 w-24 bg-slate-200 rounded animate-pulse mb-4" />
        <div className="h-10 bg-slate-200 rounded mb-4 animate-pulse" />
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-6 bg-slate-200 rounded animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="hidden lg:fixed lg:inset-y-0 lg:w-72 lg:flex lg:flex-col border-r border-slate-200 bg-white px-6 pb-4">
      <div className="flex h-16 items-center">
        <Link href="/dashboard">
          <Icons.logo />
        </Link>
      </div>

      {error && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-3 py-2 rounded text-sm mb-4">
          {error}
        </div>
      )}

      {/* Org Selector */}
      {orgs.length > 0 && (
        <div className="mb-4">
          <label className="block text-xs text-slate-500 mb-1">Organization</label>
          <div className="relative">
            <select
              className="w-full border border-slate-300 rounded-md p-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white appearance-none"
              value={activeOrg?.id || ''}
              onChange={(e) => handleOrgSwitch(e.target.value)}
              disabled={orgsLoading}
            >
              {orgs.map((membership) => (
                <option key={membership.org.id} value={membership.org.id}>
                  {membership.org.name}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
          </div>
          
          {/* Organization logo/initial display */}
          {activeOrg && (
            <div className="flex items-center mt-2 p-2 bg-slate-50 rounded-md">
              {activeOrg.image ? (
                <Image
                  src={activeOrg.image}
                  alt={activeOrg.name}
                  width={32}
                  height={32}
                  className="rounded-full object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-bold">
                  {getInitials(activeOrg.name)}
                </div>
              )}
              <div className="ml-2">
                <p className="text-sm font-medium">{activeOrg.name}</p>
                {activeOrg.role && (
                  <p className="text-xs text-slate-500 capitalize">{activeOrg.role}</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Menus */}
      <nav className="flex flex-1 flex-col">
        <ul className="flex flex-1 flex-col gap-y-7">
          <li>
            <ul className="-mx-2 space-y-1">{renderMenuItems(menus)}</ul>
          </li>
          <li className="mt-auto">
            <ul className="-mx-2 space-y-1">
              <li>
                <Link
                  href="/dashboard/settings"
                  className={cn(
                    'group flex gap-x-3 rounded-md p-2 text-sm font-semibold transition-colors',
                    pathname === '/dashboard/settings'
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600'
                  )}
                >
                  <Settings className="h-6 w-6 shrink-0 text-slate-400 group-hover:text-blue-600" />
                  Settings
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/help"
                  className={cn(
                    'group flex gap-x-3 rounded-md p-2 text-sm font-semibold transition-colors',
                    pathname === '/dashboard/help'
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600'
                  )}
                >
                  <HelpCircle className="h-6 w-6 shrink-0 text-slate-400 group-hover:text-blue-600" />
                  Help & Support
                </Link>
              </li>
            </ul>
          </li>
        </ul>
      </nav>
    </div>
  )
}