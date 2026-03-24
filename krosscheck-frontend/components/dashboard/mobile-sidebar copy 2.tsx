// components/dashboard/mobile-sidebar.tsx
'use client'

import { useState, useEffect } from 'react'
import {
  Home, LayoutDashboard, ClipboardList, BookText, FileQuestion, BarChart3,
  Users, Settings, HelpCircle, Building2, ChevronDown, ChevronRight,
  GraduationCap, BookOpen, Library, CreditCard, Layers, Banknote, FolderOpen,
  FileText, FileCheck, FilePlus, FileStack, FileCog, Wallet, Receipt, DollarSign,
  ShoppingCart, Store, PiggyBank, Coins, ChartPie, UserCircle, UserCog,
  Search, Bell, Globe, Shield, Lock, Unlock, FileArchive, FileSearch,
  FileSpreadsheet, FileSignature, ArrowLeft, ArrowRight, ArrowUp, ArrowDown,
  RefreshCw, Repeat, Shuffle, Video, Image, Music, Mic, Phone, MessageSquare,
  Mail, Inbox, Send, Star, Heart, Calendar, Clock, Map, Compass, Flag,
  Trophy, Gift, Lightbulb, PenTool, School, Presentation, Notebook, Pencil, Edit3,
  CheckCircle, ClipboardCheck, ClipboardSignature,
  ChevronsUp,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Icons } from '@/components/icons'
import { menuService, MenuItem } from '@/lib/services/menu.service'
import { handleApiError } from '@/lib/utils/error-handler'
import { useAuth } from '@/contexts/AuthContext'
import { OrgSelector } from './org-selector'
import { AgentMenuItems } from './AgentMenuItems'
import FeedbackFormModal from './FeedbackFormModal'

interface MobileSidebarProps {
  isOpen: boolean
  onClose: () => void
}

interface MenuState {
  [key: string]: boolean
}

// Map API menu icons to Lucide icons
const iconComponents = {
  Home, LayoutDashboard, ClipboardList, BookText, FileQuestion, BarChart3,
  Users, Settings, HelpCircle, Building2, ChevronDown, ChevronRight,
  GraduationCap, BookOpen, Library, CreditCard, Layers, Banknote, FolderOpen,
  FileText, FileCheck, FilePlus, FileStack, FileCog, Wallet, Receipt, DollarSign,
  ShoppingCart, Store, PiggyBank, Coins, ChartPie, UserCircle, UserCog,
  Search, Bell, Globe, Shield, Lock, Unlock, FileArchive, FileSearch,
  FileSpreadsheet, FileSignature, ArrowLeft, ArrowRight, ArrowUp, ArrowDown,
  RefreshCw, Repeat, Shuffle, Video, Image, Music, Mic, Phone, MessageSquare,
  Mail, Inbox, Send, Star, Heart, Calendar, Clock, Map, Compass, Flag,
  Trophy, Gift, Lightbulb, PenTool, School, Presentation, Notebook, Pencil, Edit3,
  CheckCircle, ClipboardCheck, ClipboardSignature,
  ChevronsUp,
}

export function MobileSidebar({ isOpen, onClose }: MobileSidebarProps) {
  const pathname = usePathname()
  const { org: activeOrg, memberships, switchOrg, isLoading: authLoading } = useAuth()

  const [menus, setMenus] = useState<MenuItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [orgsLoading, setOrgsLoading] = useState(false)
  const [expandedMenus, setExpandedMenus] = useState<MenuState>({})
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false)

  const handleFeedbackClick = (e: React.MouseEvent) => {
    e.preventDefault()
    setIsFeedbackModalOpen(true)
  }

  // Refetch menus whenever active org changes
  useEffect(() => {
    if (isOpen) {
      fetchMenus()
    }
  }, [activeOrg?.id, isOpen])

  // Auto-expand menus that contain the current active path
  useEffect(() => {
    if (menus.length > 0) {
      const newExpandedState: MenuState = {}

      const findAndExpandParent = (items: MenuItem[], targetPath: string) => {
        for (const item of items) {
          if (item.children && item.children.length > 0) {
            const hasActiveChild = item.children.some(child =>
              child.path && pathname.startsWith(child.path)
            )

            if (hasActiveChild) {
              newExpandedState[item.id] = true
            }

            findAndExpandParent(item.children, targetPath)
          }
        }
      }

      findAndExpandParent(menus, pathname)
      setExpandedMenus(newExpandedState)
    }
  }, [menus, pathname])

  const handleOrgSwitch = async (orgId: string) => {
    try {
      setOrgsLoading(true)
      await switchOrg(orgId)
      await fetchMenus()
    } catch (e) {
      console.error('❌ Org switch failed:', e)
      setError('Failed to switch organization. Please try again.')
    } finally {
      setOrgsLoading(false)
    }
  }

  const fetchMenus = async () => {
    try {
      setIsLoading(true)
      setError(null)
      const userMenus = await menuService.getUserMenus(activeOrg?.id || undefined)
      console.log("👉 mobile menus from API:", userMenus)
      setMenus(userMenus)
    } catch (e) {
      console.error('❌ Failed to fetch menus:', e)
      const apiError = handleApiError(e, 'Failed to load navigation menus')
      setError(apiError.message)
      setMenus(getDefaultMenus())
    } finally {
      setIsLoading(false)
    }
  }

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
      updatedAt: new Date().toISOString(),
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
      updatedAt: new Date().toISOString(),
    },
  ]

  const isActive = (menuPath: string) => {
    if (!menuPath) return false
    if (menuPath === '/dashboard') return pathname === menuPath
    return pathname.startsWith(menuPath)
  }

  const toggleMenu = (menuId: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    setExpandedMenus(prev => ({
      ...prev,
      [menuId]: !prev[menuId]
    }))
  }

  const hasActiveChild = (children: MenuItem[]): boolean => {
    return children.some(child => {
      if (child.path && isActive(child.path)) return true
      if (child.children && child.children.length > 0) return hasActiveChild(child.children)
      return false
    })
  }

  const MenuItemComponent = ({ item, level = 0 }: { item: MenuItem; level?: number }) => {
    const Icon = iconComponents[item.icon as keyof typeof iconComponents] || LayoutDashboard
    const active = item.path ? isActive(item.path) : false
    const hasChildren = item.children && item.children.length > 0
    const isExpanded = expandedMenus[item.id] || false
    const hasActiveChildren = hasChildren && hasActiveChild(item.children!)

    const handleClick = (e: React.MouseEvent) => {
      if (hasChildren) {
        e.preventDefault()
        toggleMenu(item.id)
      }
    }

    return (
      <li className="w-full">
        <div className="w-full">
          {/* Main Menu Item */}
          {item.path && !hasChildren ? (
            <Link
              href={item.path}
              className={cn(
                'group flex w-full items-center gap-x-3 rounded-md p-3 text-base font-medium transition-colors',
                active ? 'bg-blue-50 text-blue-600' : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600',
                level > 0 && 'pl-10 text-sm',
                level > 1 && 'pl-16'
              )}
              onClick={onClose}
            >
              <Icon
                className={cn(
                  'h-6 w-6 shrink-0',
                  active ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600',
                  level > 0 && 'h-5 w-5'
                )}
              />
              <span className="flex-1 truncate">{item.title}</span>
            </Link>
          ) : (
            <button
              onClick={handleClick}
              className={cn(
                'group flex w-full items-center gap-x-3 rounded-md p-3 text-base font-medium transition-colors text-left',
                active || hasActiveChildren ? 'bg-blue-50 text-blue-600' : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600',
                level > 0 && 'pl-10 text-sm',
                level > 1 && 'pl-16'
              )}
            >
              <Icon
                className={cn(
                  'h-6 w-6 shrink-0',
                  active || hasActiveChildren ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600',
                  level > 0 && 'h-5 w-5'
                )}
              />
              <span className="flex-1 truncate">{item.title}</span>
              {hasChildren && (
                <ChevronDown
                  className={cn(
                    'h-5 w-5 shrink-0 transition-transform duration-200',
                    isExpanded ? 'rotate-0' : '-rotate-90',
                    active || hasActiveChildren ? 'text-blue-600' : 'text-slate-400'
                  )}
                />
              )}
            </button>
          )}
        </div>

        {/* Children */}
        {hasChildren && isExpanded && (
          <ul className="mt-1 space-y-1 w-full">
            {item.children!
              .filter(child => child.isVisible)
              .sort((a, b) => a.order - b.order)
              .map((child) => (
                <MenuItemComponent key={child.id} item={child} level={level + 1} />
              ))}
          </ul>
        )}
      </li>
    )
  }

  const renderMenuItems = (items: MenuItem[], level = 0) => {
    // Filter out children that have parentId - only show top-level items
    const topLevelItems = items.filter(item => !item.parentId || level > 0)

    return topLevelItems
      .filter((i) => i.isVisible)
      .sort((a, b) => a.order - b.order)
      .map((item) => (
        <MenuItemComponent key={item.id} item={item} level={level} />
      ))
  }

  if (!isOpen) return null

  const globalMenus = menus.filter((m) => !m.orgId)
  const orgMenus = menus.filter((m) => m.orgId)

  return (
    <>
      <div className="fixed inset-0 z-50 lg:hidden">
        {/* Backdrop */}
        <div className="fixed inset-0 bg-black bg-opacity-25" onClick={onClose} />

        {/* Sidebar */}
        <div className="fixed inset-y-0 left-0 w-full max-w-xs bg-white shadow-xl flex flex-col">
          {/* Header - Fixed */}
          <div className="flex-shrink-0">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <Link href="/dashboard" className="flex items-center space-x-2" onClick={onClose}>
                <Icons.logo />
              </Link>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="h-6 w-6" />
              </Button>
            </div>

            {error && (
              <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-2 rounded text-sm mx-4 mt-4">
                {error}
              </div>
            )}

            {/* Org Selector */}
            <div className="px-4 pt-4">
              <OrgSelector />
            </div>
          </div>

          {/* Navigation - Scrollable */}
          <nav
            className="flex-1 px-4 py-4 overflow-y-auto overflow-x-hidden"
            style={{
              scrollbarWidth: 'thin',
              scrollbarColor: '#cbd5e1 transparent'
            }}
          >
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-10 bg-slate-200 rounded animate-pulse" />
                ))}
              </div>
            ) : (
              <ul className="flex flex-col gap-y-6 w-full">
                {/* Global Menus */}
                {globalMenus.length > 0 && (
                  <li className="w-full">
                    <ul className="space-y-1 w-full">{renderMenuItems(globalMenus)}</ul>
                    {/* Agent Menu Items - Add here */}
                    <AgentMenuItems />
                  </li>
                )}

                {/* Org Menus */}
                {orgMenus.length > 0 && (
                  <li className="w-full">
                    <h4 className="px-2 text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
                      {activeOrg ? activeOrg.name : 'Organization'}
                    </h4>
                    <ul className="space-y-1 w-full">{renderMenuItems(orgMenus)}</ul>
                  </li>
                )}
              </ul>
            )}
          </nav>

          {/* Footer - Fixed */}
          <div className="flex-shrink-0 px-4 pb-1 border-t border-slate-200 pt-1">
            <ul className="space-y-1 w-full">
              {/* Feedback Item */}
              <li>
                <button
                  onClick={handleFeedbackClick}
                  className={cn(
                    'group flex w-full gap-x-3 rounded-md p-3 text-base font-medium transition-colors',
                    'text-slate-700 hover:bg-slate-100 hover:text-blue-600'
                  )}
                >
                  <MessageSquare className="h-6 w-6 shrink-0 text-slate-400 group-hover:text-blue-600" />
                  <span className="truncate">Give Feedback</span>
                </button>
              </li>
            </ul>
          </div>

          <style jsx>{`
            nav::-webkit-scrollbar {
              width: 6px;
            }
            nav::-webkit-scrollbar-track {
              background: transparent;
            }
            nav::-webkit-scrollbar-thumb {
              background: #cbd5e1;
              border-radius: 3px;
            }
            nav::-webkit-scrollbar-thumb:hover {
              background: #94a3b8;
            }
          `}</style>
        </div>
      </div>

      {/* Feedback Modal */}
      <FeedbackFormModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
      />
    </>
  )
}