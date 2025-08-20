// components/dashboard/mobile-sidebar.tsx
'use client'

import { X, 
  LayoutDashboard, 
  ClipboardList, 
  BookText, 
  FileQuestion,
  BarChart3,
  Users,
  Settings,
  HelpCircle
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Icons } from '@/components/icons'

interface MobileSidebarProps {
  isOpen: boolean
  onClose: () => void
}

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Exams', href: '/dashboard/exams', icon: ClipboardList },
  { name: 'Question Bank', href: '/dashboard/questions', icon: FileQuestion },
  { name: 'Content Library', href: '/dashboard/content', icon: BookText },
  { name: 'Analytics', href: '/dashboard/analytics', icon: BarChart3 },
  { name: 'Students', href: '/dashboard/students', icon: Users },
]

export function MobileSidebar({ isOpen, onClose }: MobileSidebarProps) {
  const pathname = usePathname()

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black bg-opacity-25" onClick={onClose} />
      
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-full max-w-xs bg-white shadow-xl">
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <Link href="/dashboard" className="flex items-center space-x-2" onClick={onClose}>
              <Icons.logo />
            </Link>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-6 w-6" />
            </Button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-6 py-4 overflow-y-auto">
            <ul className="space-y-2">
              {navigation.map((item) => {
                const isActive = pathname === item.href
                return (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      className={cn(
                        'group flex items-center rounded-md px-3 py-2 text-base font-medium transition-colors',
                        isActive
                          ? 'bg-blue-50 text-blue-600'
                          : 'text-slate-700 hover:text-blue-600 hover:bg-slate-100'
                      )}
                      onClick={onClose}
                    >
                      <item.icon
                        className={cn(
                          'mr-4 h-6 w-6 flex-shrink-0',
                          isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600'
                        )}
                      />
                      {item.name}
                    </Link>
                  </li>
                )
              })}
            </ul>

            {/* Bottom section */}
            <div className="mt-8 pt-8 border-t border-slate-200">
              <ul className="space-y-2">
                <li>
                  <Link
                    href="/dashboard/settings"
                    className="group flex items-center rounded-md px-3 py-2 text-base font-medium text-slate-700 hover:text-blue-600 hover:bg-slate-100"
                    onClick={onClose}
                  >
                    <Settings className="mr-4 h-6 w-6 text-slate-400 group-hover:text-blue-600" />
                    Settings
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard/help"
                    className="group flex items-center rounded-md px-3 py-2 text-base font-medium text-slate-700 hover:text-blue-600 hover:bg-slate-100"
                    onClick={onClose}
                  >
                    <HelpCircle className="mr-4 h-6 w-6 text-slate-400 group-hover:text-blue-600" />
                    Help & Support
                  </Link>
                </li>
              </ul>
            </div>
          </nav>
        </div>
      </div>
    </div>
  )
}