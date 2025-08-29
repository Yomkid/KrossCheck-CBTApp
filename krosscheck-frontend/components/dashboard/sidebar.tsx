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
  // Add more icons as needed
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Icons } from '@/components/icons'
import { menuService, MenuItem } from '@/lib/services/menu.service'
import { handleApiError } from '@/lib/utils/error-handler'

// Extended icon mapping for dynamic icons from API
const iconComponents = {
  Home: Home,
  LayoutDashboard: LayoutDashboard,
  ClipboardList: ClipboardList,
  BookText: BookText,
  FileQuestion: FileQuestion,
  BarChart3: BarChart3,
  Users: Users,
  Settings: Settings,
  HelpCircle: HelpCircle,
  // Add more mappings as your API returns different icon names
}

export function DashboardSidebar() {
  const pathname = usePathname()
  const [menus, setMenus] = useState<MenuItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchMenus()
  }, [])

  const fetchMenus = async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      const userMenus = await menuService.getUserMenus()
      setMenus(userMenus)
      
    } catch (error: unknown) {
      console.error('Failed to fetch menus:', error)
      const apiError = handleApiError(error, 'Failed to load navigation menus')
      setError(apiError.message)
      
      // Fallback to default menus
      setMenus(getDefaultMenus())
    } finally {
      setIsLoading(false)
    }
  }

  // Default menus in case API is not ready or fails
  const getDefaultMenus = (): MenuItem[] => [
    { 
      id: '1', 
      title: 'Dashboard', 
      path: '/dashboard', 
      icon: 'LayoutDashboard', 
      orgId: null, 
      permissionId: null, 
      parentId: null, 
      order: 1, 
      isVisible: true, 
      createdAt: new Date().toISOString(), 
      updatedAt: new Date().toISOString(), 
      children: [] 
    },
    { 
      id: '2', 
      title: 'Exams', 
      path: '/dashboard/exams', 
      icon: 'ClipboardList', 
      orgId: null, 
      permissionId: null, 
      parentId: null, 
      order: 2, 
      isVisible: true, 
      createdAt: new Date().toISOString(), 
      updatedAt: new Date().toISOString(), 
      children: [] 
    },
    { 
      id: '3', 
      title: 'Question Bank', 
      path: '/dashboard/questions', 
      icon: 'FileQuestion', 
      orgId: null, 
      permissionId: null, 
      parentId: null, 
      order: 3, 
      isVisible: true, 
      createdAt: new Date().toISOString(), 
      updatedAt: new Date().toISOString(), 
      children: [] 
    },
    { 
      id: '4', 
      title: 'Content Library', 
      path: '/dashboard/content', 
      icon: 'BookText', 
      orgId: null, 
      permissionId: null, 
      parentId: null, 
      order: 4, 
      isVisible: true, 
      createdAt: new Date().toISOString(), 
      updatedAt: new Date().toISOString(), 
      children: [] 
    },
    { 
      id: '5', 
      title: 'Analytics', 
      path: '/dashboard/analytics', 
      icon: 'BarChart3', 
      orgId: null, 
      permissionId: null, 
      parentId: null, 
      order: 5, 
      isVisible: true, 
      createdAt: new Date().toISOString(), 
      updatedAt: new Date().toISOString(), 
      children: [] 
    },
    { 
      id: '6', 
      title: 'Students', 
      path: '/dashboard/students', 
      icon: 'Users', 
      orgId: null, 
      permissionId: null, 
      parentId: null, 
      order: 6, 
      isVisible: true, 
      createdAt: new Date().toISOString(), 
      updatedAt: new Date().toISOString(), 
      children: [] 
    },
  ]

  const isActive = (menuPath: string) => {
    if (menuPath === '/dashboard') return pathname === menuPath
    return pathname.startsWith(menuPath)
  }

  // Recursive function to render menu items and their children
  const renderMenuItems = (items: MenuItem[], level = 0) => {
    return items
      .filter(item => item.isVisible)
      .sort((a, b) => a.order - b.order)
      .map((item) => {
        const IconComponent = iconComponents[item.icon as keyof typeof iconComponents] || LayoutDashboard
        const active = isActive(item.path)
        const hasChildren = item.children && item.children.length > 0
        
        return (
          <li key={item.id}>
            <Link
              href={item.path}
              className={cn(
                'group flex gap-x-3 rounded-md p-2 text-sm leading-6 font-semibold transition-colors',
                active
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-slate-700 hover:text-blue-600 hover:bg-slate-100',
                level > 0 ? 'ml-4 text-xs' : ''
              )}
            >
              <IconComponent
                className={cn(
                  'h-6 w-6 shrink-0',
                  active ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600',
                  level > 0 ? 'h-4 w-4' : ''
                )}
              />
              <span className={cn(level > 0 ? 'text-xs' : '')}>
                {item.title}
              </span>
            </Link>
            
            {/* Render children if they exist */}
            {hasChildren && (
              <ul className="ml-6 mt-1 space-y-1">
                {renderMenuItems(item.children, level + 1)}
              </ul>
            )}
          </li>
        )
      })
  }

  if (isLoading) {
    return (
      <div className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-72 lg:flex-col">
        <div className="flex grow flex-col gap-y-5 overflow-y-auto border-r border-slate-200 bg-white px-6 pb-4">
          <div className="flex h-16 shrink-0 items-center">
            <Icons.logo />
          </div>
          <div className="space-y-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex items-center space-x-3">
                <div className="h-6 w-6 bg-slate-200 rounded animate-pulse"></div>
                <div className="h-4 bg-slate-200 rounded w-3/4 animate-pulse"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-72 lg:flex-col">
      <div className="flex grow flex-col gap-y-5 overflow-y-auto border-r border-slate-200 bg-white px-6 pb-4">
        {/* Logo */}
        <div className="flex h-16 shrink-0 items-center">
          <Link href="/dashboard" className="flex items-center space-x-2">
            <Icons.logo />
          </Link>
        </div>

        {/* Error Message (hidden by default, shows if API fails) */}
        {error && (
          <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-3 py-2 rounded-md text-sm">
            {error}
          </div>
        )}

        {/* Navigation */}
        <nav className="flex flex-1 flex-col">
          <ul role="list" className="flex flex-1 flex-col gap-y-7">
            <li>
              <ul role="list" className="-mx-2 space-y-1">
                {renderMenuItems(menus)}
              </ul>
            </li>

            {/* Support section (static) */}
            <li className="mt-auto">
              <ul role="list" className="-mx-2 space-y-1">
                <li>
                  <Link
                    href="/dashboard/settings"
                    className={cn(
                      'group flex gap-x-3 rounded-md p-2 text-sm font-semibold leading-6 transition-colors',
                      pathname === '/dashboard/settings'
                        ? 'bg-blue-50 text-blue-600'
                        : 'text-slate-700 hover:text-blue-600 hover:bg-slate-100'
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
                      'group flex gap-x-3 rounded-md p-2 text-sm font-semibold leading-6 transition-colors',
                      pathname === '/dashboard/help'
                        ? 'bg-blue-50 text-blue-600'
                        : 'text-slate-700 hover:text-blue-600 hover:bg-slate-100'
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
    </div>
  )
}