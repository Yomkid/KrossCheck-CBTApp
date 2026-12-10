'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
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
  CheckCircle, ClipboardCheck, ClipboardSignature, ChevronsUp, X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Icons } from '@/components/icons'
import { MenuItem } from '@/lib/services/menu.service'
import { useAuth } from '@/contexts/AuthContext'
import { OrgSelector } from './org-selector'
import { AgentMenuItems } from './AgentMenuItems'
import FeedbackFormModal from './FeedbackFormModal'

interface MobileSidebarProps { isOpen: boolean; onClose: () => void }
interface MenuState { [key: string]: boolean }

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
  CheckCircle, ClipboardCheck, ClipboardSignature, ChevronsUp,
}

export function MobileSidebar({ isOpen, onClose }: MobileSidebarProps) {
  const pathname = usePathname()

  // ✅ Read structured menu buckets directly
  const {
    org: activeOrg,
    menus,
    managementContext,
    isLoading: authLoading,
  } = useAuth()

  const [expandedMenus, setExpandedMenus] = useState<MenuState>({})
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false)

  // ✅ Use pre-split buckets — backend already filtered per permissions
  const globalMenus = menus.globalMenus ?? []
  const orgMenus = menus.orgMenus ?? []
  const systemMenus = menus.systemMenus ?? []

  useEffect(() => {
    const allVisible = [...globalMenus, ...orgMenus, ...systemMenus]
    if (allVisible.length === 0) return
    const next: MenuState = {}
    const expand = (items: MenuItem[]) => {
      for (const item of items) {
        if (item.children?.length) {
          if (item.children.some(c => c.path && pathname.startsWith(c.path))) {
            next[item.id] = true
          }
          expand(item.children)
        }
      }
    }
    expand(allVisible)
    setExpandedMenus(next)
  }, [menus, pathname])

  const isActive = (p: string) => {
    if (!p) return false
    if (p === '/dashboard') return pathname === p
    return pathname.startsWith(p)
  }

  const toggleMenu = (id: string, e?: React.MouseEvent) => {
    if (e) { e.preventDefault(); e.stopPropagation() }
    setExpandedMenus(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const hasActiveChild = (children: MenuItem[]): boolean =>
    children.some(c =>
      (c.path && isActive(c.path)) ||
      (c.children?.length && hasActiveChild(c.children))
    )

  const MenuItemComponent = ({ item, level = 0 }: { item: MenuItem; level?: number }) => {
    const Icon = iconComponents[item.icon as keyof typeof iconComponents] || LayoutDashboard
    const active = item.path ? isActive(item.path) : false
    const hasChildren = !!item.children?.length
    const isExpanded = expandedMenus[item.id] || false
    const childActive = hasChildren && hasActiveChild(item.children!)

    return (
      <li className="w-full">
        {item.path && !hasChildren ? (
          <Link
            href={item.path}
            onClick={onClose}
            className={cn(
              'group flex w-full items-center gap-x-3 rounded-md p-3 text-base font-medium transition-colors',
              active ? 'bg-blue-50 text-blue-600' : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600',
              level > 0 && 'pl-10 text-sm',
              level > 1 && 'pl-16',
            )}
          >
            <Icon className={cn('h-6 w-6 shrink-0', active ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600', level > 0 && 'h-5 w-5')} />
            <span className="flex-1 truncate">{item.title}</span>
          </Link>
        ) : (
          <button
            onClick={e => { if (hasChildren) { e.preventDefault(); toggleMenu(item.id) } }}
            className={cn(
              'group flex w-full items-center gap-x-3 rounded-md p-3 text-base font-medium transition-colors text-left',
              active || childActive ? 'bg-blue-50 text-blue-600' : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600',
              level > 0 && 'pl-10 text-sm',
              level > 1 && 'pl-16',
            )}
          >
            <Icon className={cn('h-6 w-6 shrink-0', active || childActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600', level > 0 && 'h-5 w-5')} />
            <span className="flex-1 truncate">{item.title}</span>
            {hasChildren && (
              <ChevronDown className={cn('h-5 w-5 shrink-0 transition-transform duration-200', isExpanded ? 'rotate-0' : '-rotate-90', active || childActive ? 'text-blue-600' : 'text-slate-400')} />
            )}
          </button>
        )}
        {hasChildren && isExpanded && (
          <ul className="mt-1 space-y-1 w-full">
            {item.children!.filter(c => c.isVisible).sort((a, b) => a.order - b.order).map(c => (
              <MenuItemComponent key={c.id} item={c} level={level + 1} />
            ))}
          </ul>
        )}
      </li>
    )
  }

  const renderItems = (items: MenuItem[]) =>
    items
      .filter(i => !i.parentId && i.isVisible)
      .sort((a, b) => a.order - b.order)
      .map(i => <MenuItemComponent key={i.id} item={i} />)

  if (!isOpen) return null

  return (
    <>
      <div className="fixed inset-0 z-50 lg:hidden">
        <div className="fixed inset-0 bg-black bg-opacity-25" onClick={onClose} />

        <div className="fixed inset-y-0 left-0 w-full max-w-xs bg-white shadow-xl flex flex-col">
          <div className="flex-shrink-0">
            <div className="flex items-center justify-between px-6 py-2 border-b border-slate-200">
              <Link href="/dashboard" onClick={onClose}><Icons.logo /></Link>
              <Button variant="ghost" size="icon" onClick={onClose}><X className="h-6 w-6" /></Button>
            </div>
            <div className="px-4 py-4"><OrgSelector /></div>
          </div>

          <nav
            className="flex-1 px-4 pt-2 pb-4 overflow-y-auto overflow-x-hidden"
            style={{ scrollbarWidth: 'thin', scrollbarColor: '#cbd5e1 transparent' }}
          >
            {authLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => <div key={i} className="h-10 bg-slate-200 rounded animate-pulse" />)}
              </div>
            ) : (
              <ul className="flex flex-col gap-y-1 w-full">
                {managementContext?.access.canAccessManagement && (
                  <li className="w-full">
                    <Link
                      href="/dashboard/management"
                      onClick={onClose}
                      className={cn(
                        'group flex w-full items-center gap-x-3 rounded-md p-3 text-base font-medium transition-colors',
                        isActive('/dashboard/management')
                          ? 'bg-blue-50 text-blue-600'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600'
                      )}
                    >
                      <Shield className="h-6 w-6 shrink-0 text-slate-400 group-hover:text-blue-600" />
                      <span className="flex-1 truncate">Management</span>
                    </Link>
                  </li>
                )}


                {/* 1. Global menus */}
                {globalMenus.length > 0 && (
                  <li className="w-full">
                    <ul className="space-y-1 w-full">{renderItems(globalMenus)}</ul>
                  </li>
                )}

                {/* 2. Org-specific menus */}
                {orgMenus.length > 0 && (
                  <li className="w-full">
                    {/* <h4 className="px-2 text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
                      {activeOrg?.name ?? 'Organization'}
                    </h4> */}
                    <ul className="space-y-1 w-full">{renderItems(orgMenus)}</ul>
                  </li>
                )}

                {/* 3. System / platform menus */}
                {systemMenus.length > 0 && (
                  <li className="w-full">
                    {/* <h4 className="px-2 text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
                      Platform
                    </h4> */}
                    <ul className="space-y-1 w-full">{renderItems(systemMenus)}</ul>
                  </li>
                )}

                <li className="w-full">
                  <AgentMenuItems />
                </li>

                {globalMenus.length === 0 && orgMenus.length === 0 && systemMenus.length === 0 && (
                  <li className="px-2 py-4 text-sm text-slate-400">No menus available</li>
                )}
              </ul>
            )}
          </nav>

          <div className="flex-shrink-0 px-4 pb-1 border-t border-slate-200 pt-1">
            <ul className="space-y-1 w-full">
              <li>
                <button
                  onClick={e => { e.preventDefault(); setIsFeedbackModalOpen(true) }}
                  className="group flex w-full gap-x-3 rounded-md p-3 text-base font-medium transition-colors text-slate-700 hover:bg-slate-100 hover:text-blue-600"
                >
                  <MessageSquare className="h-6 w-6 shrink-0 text-slate-400 group-hover:text-blue-600" />
                  <span className="truncate">Give Feedback</span>
                </button>
              </li>
            </ul>
          </div>

          <style jsx>{`
            nav::-webkit-scrollbar { width: 6px; }
            nav::-webkit-scrollbar-track { background: transparent; }
            nav::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
            nav::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
          `}</style>
        </div>
      </div>

      <FeedbackFormModal isOpen={isFeedbackModalOpen} onClose={() => setIsFeedbackModalOpen(false)} />
    </>
  )
}